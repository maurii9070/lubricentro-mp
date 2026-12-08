package com.lubricentromp.api.service;

import com.lubricentromp.api.dto.ProductRequest;
import com.lubricentromp.api.dto.ProductResponse;
import com.lubricentromp.api.entity.Category;
import com.lubricentromp.api.entity.Product;
import com.lubricentromp.api.enums.StockLocation;
import com.lubricentromp.api.exception.BusinessRuleException;
import com.lubricentromp.api.exception.ResourceNotFoundException;
import com.lubricentromp.api.mapper.ProductMapper;
import com.lubricentromp.api.repository.CategoryRepository;
import com.lubricentromp.api.repository.ProductRepository;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ProductService {

    private static final String DRUM_CATEGORY_NAME = "Aceite Tambor";

    private static final Set<String> SHELF_ORDERED_CATEGORY_NAMES = Set.of(
            "Filtro de Aire",
            "Filtro de Aceite",
            "Filtro de Combustible",
            "Filtro de Habitáculo",
            "Lámparas",
            "Kits de Filtros"
    );

    private static final int SORT_ORDER_STEP = 10;

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductMapper productMapper;
    private final StockMovementService stockMovementService;

    public ProductService(
            ProductRepository productRepository,
            CategoryRepository categoryRepository,
            ProductMapper productMapper,
            StockMovementService stockMovementService
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.productMapper = productMapper;
        this.stockMovementService = stockMovementService;
    }

    public List<ProductResponse> listActive() {
        return productRepository.findActiveOrdered()
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }

    public ProductResponse getById(Long id) {
        return productMapper.toResponse(findProduct(id));
    }

    public List<ProductResponse> search(String term) {
        List<String> tokens = tokenizeSearchTerm(term);
        if (tokens.isEmpty()) {
            return productRepository.findActiveOrdered()
                    .stream()
                    .map(productMapper::toResponse)
                    .toList();
        }
        List<Product> products = productRepository.searchActiveByTerm(tokens.getFirst());
        if (tokens.size() > 1) {
            List<String> remainingTokens = tokens.subList(1, tokens.size());
            products = products.stream()
                    .filter(product -> matchesAllTokens(product, remainingTokens))
                    .toList();
        }
        return products.stream().map(productMapper::toResponse).toList();
    }

    public List<ProductResponse> listLowStock() {
        return productRepository.findLowStockProducts(DRUM_CATEGORY_NAME)
                .stream()
                .map(productMapper::toResponse)
                .toList();
    }

    @Transactional
    public ProductResponse create(ProductRequest request) {
        Category category = findActiveCategory(request.categoryId());
        validateServicePrice(category, request.servicePrice());
        String code = ProductMapper.normalizeCode(request.code());
        validateCodeAvailable(code, null);
        Product product = productMapper.toEntity(request, category);
        applyShelfOrder(product, category);
        return productMapper.toResponse(productRepository.save(product));
    }

    @Transactional
    public ProductResponse update(Long id, ProductRequest request) {
        Product product = findProduct(id);
        Category category = findActiveCategory(request.categoryId());
        validateServicePrice(category, request.servicePrice());
        String code = ProductMapper.normalizeCode(request.code());
        validateCodeAvailable(code, id);
        productMapper.updateEntity(product, request, category);
        applyShelfOrder(product, category);
        return productMapper.toResponse(productRepository.save(product));
    }

    @Transactional
    public void reorder(List<Long> orderedIds) {
        if (orderedIds == null || orderedIds.isEmpty()) {
            throw new BusinessRuleException("El orden de los productos es obligatorio.");
        }
        if (new HashSet<>(orderedIds).size() != orderedIds.size()) {
            throw new BusinessRuleException("El orden de los productos contiene elementos repetidos.");
        }

        List<Product> products = productRepository.findAllByIdWithCategory(orderedIds);
        if (products.size() != orderedIds.size()) {
            throw new ResourceNotFoundException("Alguno de los productos enviados no existe.");
        }

        Map<Long, Product> productsById = products.stream()
                .collect(Collectors.toMap(Product::getId, product -> product));

        int position = SORT_ORDER_STEP;
        for (Long id : orderedIds) {
            Product product = productsById.get(id);
            if (!isShelfOrderedCategory(product.getCategory().getName())) {
                throw new BusinessRuleException(
                        "El producto '" + product.getName()
                                + "' no pertenece a filtros, lámparas ni kits."
                );
            }
            product.setSortOrder(position);
            position += SORT_ORDER_STEP;
        }

        productRepository.saveAll(products);
    }

    @Transactional
    public void deactivate(Long id) {
        Product product = findProduct(id);
        product.setActive(false);
        productRepository.save(product);
    }

    @Transactional
    public ProductResponse activate(Long id) {
        Product product = findProduct(id);
        product.setActive(true);
        return productMapper.toResponse(productRepository.save(product));
    }

    @Transactional
    public ProductResponse transferStock(Long id, Integer quantity, StockLocation fromLocation) {
        if (quantity == null || quantity <= 0) {
            throw new BusinessRuleException("La cantidad a trasladar debe ser mayor a cero.");
        }
        if (fromLocation == null) {
            throw new BusinessRuleException("La ubicación de origen es obligatoria.");
        }
        if (fromLocation == StockLocation.OPEN_DRUM) {
            throw new BusinessRuleException("Los traslados solo pueden realizarse entre mostrador y depósito.");
        }
        StockLocation toLocation = fromLocation == StockLocation.LOCAL
                ? StockLocation.WAREHOUSE
                : StockLocation.LOCAL;
        Product product = productRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("No existe el producto con id " + id + "."));
        if (!product.isActive()) {
            throw new BusinessRuleException("El producto '" + product.getName() + "' está inactivo.");
        }
        if (!product.isTracksStock()) {
            throw new BusinessRuleException("El producto '" + product.getName() + "' no controla stock.");
        }
        int sourceStock = stockAt(product, fromLocation);
        if (sourceStock < quantity) {
            throw new BusinessRuleException("No hay stock suficiente en "
                    + locationLabel(fromLocation)
                    + ". Disponible: "
                    + sourceStock
                    + ", solicitado: "
                    + quantity
                    + ".");
        }
        int destinationStock = stockAt(product, toLocation);
        validateStockRange((long) destinationStock + quantity, locationLabel(toLocation), product);
        if (fromLocation == StockLocation.LOCAL) {
            product.setLocalStock(sourceStock - quantity);
            product.setWarehouseStock(destinationStock + quantity);
        } else {
            product.setWarehouseStock(sourceStock - quantity);
            product.setLocalStock(destinationStock + quantity);
        }
        Product savedProduct = productRepository.save(product);
        stockMovementService.registerTransfer(savedProduct, quantity, fromLocation, toLocation);
        return productMapper.toResponse(savedProduct);
    }

    private int stockAt(Product product, StockLocation location) {
        return location == StockLocation.LOCAL ? product.getLocalStock() : product.getWarehouseStock();
    }

    private String locationLabel(StockLocation location) {
        return location == StockLocation.LOCAL ? "mostrador" : "depósito";
    }

    private void validateStockRange(long stock, String locationLabel, Product product) {
        if (stock > Integer.MAX_VALUE) {
            throw new BusinessRuleException("El stock en "
                    + locationLabel
                    + " de '"
                    + product.getName()
                    + "' supera el máximo permitido.");
        }
    }

    private Product findProduct(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("No existe el producto con id " + id + "."));
    }

    private void applyShelfOrder(Product product, Category category) {
        if (!isShelfOrderedCategory(category.getName())) {
            product.setSortOrder(null);
            return;
        }
        if (product.getSortOrder() == null) {
            product.setSortOrder(productRepository.findMaxSortOrder() + SORT_ORDER_STEP);
        }
    }

    private boolean isShelfOrderedCategory(String categoryName) {
        return SHELF_ORDERED_CATEGORY_NAMES.contains(categoryName);
    }

    private Category findActiveCategory(Long categoryId) {
        if (categoryId == null) {
            throw new BusinessRuleException("La categoría es obligatoria.");
        }
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("No existe la categoría con id " + categoryId + "."));
        if (!category.isActive()) {
            throw new BusinessRuleException("La categoría '" + category.getName() + "' está inactiva.");
        }
        return category;
    }

    private void validateServicePrice(Category category, BigDecimal servicePrice) {
        boolean drumCategory = DRUM_CATEGORY_NAME.equalsIgnoreCase(category.getName());
        if (!drumCategory && servicePrice != null) {
            throw new BusinessRuleException(
                    "El precio service solo aplica a la categoría " + DRUM_CATEGORY_NAME + "."
            );
        }
        if (servicePrice != null && servicePrice.signum() < 0) {
            throw new BusinessRuleException("El precio service no puede ser negativo.");
        }
    }

    private void validateCodeAvailable(String code, Long productId) {
        if (code == null) {
            return;
        }
        boolean exists = productId == null
                ? productRepository.existsByCodeIgnoreCase(code)
                : productRepository.existsByCodeIgnoreCaseAndIdNot(code, productId);
        if (exists) {
            throw new BusinessRuleException("Ya existe un producto con el código '" + code + "'.");
        }
    }

    private List<String> tokenizeSearchTerm(String term) {
        if (term == null || term.isBlank()) {
            return List.of();
        }
        return Arrays.stream(term.trim().split("\\s+"))
                .map(this::normalizeSearchToken)
                .filter(token -> !token.isEmpty())
                .toList();
    }

    private boolean matchesAllTokens(Product product, List<String> tokens) {
        String normalizedName = normalizeSearchToken(product.getName());
        String normalizedCode = normalizeSearchToken(product.getCode());
        String normalizedBrand = normalizeSearchToken(product.getBrand());
        return tokens.stream().allMatch(token ->
                normalizedName.contains(token)
                        || normalizedCode.contains(token)
                        || normalizedBrand.contains(token)
        );
    }

    private String normalizeSearchToken(String value) {
        if (value == null) {
            return "";
        }
        return value.trim()
                .replace("-", "")
                .replace(" ", "")
                .toLowerCase(Locale.ROOT);
    }
}
