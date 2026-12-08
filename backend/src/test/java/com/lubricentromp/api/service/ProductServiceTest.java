package com.lubricentromp.api.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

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
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private StockMovementService stockMovementService;

    private ProductService productService;

    @BeforeEach
    void setUp() {
        productService = new ProductService(
                productRepository,
                categoryRepository,
                new ProductMapper(),
                stockMovementService
        );
    }

    @Test
    void createShouldSaveProductWhenDataIsValid() {
        Category category = category(1L, "Filtros", true);
        ProductRequest request = request(1L, " FAP-9013 ", "Filtro de aceite", "FAP", true, 3, "1500.00");
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(productRepository.existsByCodeIgnoreCase("FAP-9013")).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> {
            Product product = invocation.getArgument(0);
            product.setId(100L);
            return product;
        });

        ProductResponse response = productService.create(request);

        assertEquals(100L, response.id());
        assertEquals("FAP-9013", response.code());
        assertEquals("Filtro de aceite", response.name());
        assertEquals("Filtros", response.categoryName());
        assertEquals(0, response.localStock());
        assertEquals(0, response.warehouseStock());
        assertEquals(0, new BigDecimal("1500.00").compareTo(response.listPrice()));
        assertTrue(response.active());
        verify(productRepository).save(any(Product.class));
    }

    @Test
    void createShouldRejectMissingCategory() {
        ProductRequest request = request(99L, "FAP-9013", "Filtro de aceite", null, true, 0, "100.00");
        when(categoryRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> productService.create(request));

        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void createShouldRejectInactiveCategory() {
        Category category = category(1L, "Filtros", false);
        ProductRequest request = request(1L, "FAP-9013", "Filtro de aceite", null, true, 0, "100.00");
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));

        BusinessRuleException exception = assertThrows(
                BusinessRuleException.class,
                () -> productService.create(request)
        );

        assertTrue(exception.getMessage().contains("inactiva"));
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void createShouldRejectDuplicatedCode() {
        Category category = category(1L, "Filtros", true);
        ProductRequest request = request(1L, "FAP-9013", "Filtro de aceite", null, true, 0, "100.00");
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(productRepository.existsByCodeIgnoreCase("FAP-9013")).thenReturn(true);

        BusinessRuleException exception = assertThrows(
                BusinessRuleException.class,
                () -> productService.create(request)
        );

        assertTrue(exception.getMessage().contains("FAP-9013"));
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void createShouldAllowBlankCodeAsNull() {
        Category category = category(1L, "Servicios", true);
        ProductRequest request = request(1L, "   ", "Lavado completo", null, false, 0, "500.00");
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse response = productService.create(request);

        assertNull(response.code());
        verify(productRepository, never()).existsByCodeIgnoreCase(anyString());
    }

    @Test
    void createShouldSaveServicePriceForDrumCategory() {
        Category category = category(1L, "Aceite Tambor", true);
        ProductRequest request = request(1L, null, "Aceite 15W40", "VALVOLINE", true, 1, "8500.00", "7000.00");
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse response = productService.create(request);

        assertEquals(0, new BigDecimal("7000.00").compareTo(response.servicePrice()));
        assertEquals("Aceite Tambor", response.categoryName());
        verify(productRepository).save(any(Product.class));
    }

    @Test
    void createShouldAllowDrumWithoutServicePrice() {
        Category category = category(1L, "Aceite Tambor", true);
        ProductRequest request = request(1L, null, "Aceite 20W50", "PETRONAS", true, 1, "8500.00");
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse response = productService.create(request);

        assertNull(response.servicePrice());
        verify(productRepository).save(any(Product.class));
    }

    @Test
    void createShouldRejectServicePriceForNonDrumCategory() {
        Category category = category(1L, "Filtros", true);
        ProductRequest request = request(1L, null, "Filtro de aceite", null, true, 0, "1500.00", "1000.00");
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));

        BusinessRuleException exception = assertThrows(
                BusinessRuleException.class,
                () -> productService.create(request)
        );

        assertTrue(exception.getMessage().contains("Aceite Tambor"));
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void updateShouldModifyProductWhenDataIsValid() {
        Category oldCategory = category(1L, "Filtros", true);
        Category newCategory = category(2L, "Aceites", true);
        Product product = product(10L, "Filtro viejo", "OLD-1", oldCategory, 1, 2, 1, true);
        ProductRequest request = request(2L, "NEW-1", "Filtro nuevo", "Nueva marca", true, 2, "2500.00");
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(categoryRepository.findById(2L)).thenReturn(Optional.of(newCategory));
        when(productRepository.existsByCodeIgnoreCaseAndIdNot("NEW-1", 10L)).thenReturn(false);
        when(productRepository.save(product)).thenReturn(product);

        ProductResponse response = productService.update(10L, request);

        assertEquals("NEW-1", response.code());
        assertEquals("Filtro nuevo", response.name());
        assertEquals("Aceites", response.categoryName());
        assertEquals(1, response.localStock());
        assertEquals(2, response.warehouseStock());
        assertEquals(0, new BigDecimal("2500.00").compareTo(response.listPrice()));
    }

    @Test
    void updateShouldRejectMissingProduct() {
        ProductRequest request = request(1L, "NEW-1", "Filtro nuevo", null, true, 0, "100.00");
        when(productRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> productService.update(99L, request));

        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void updateShouldRejectDuplicatedCode() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro viejo", "OLD-1", category, 1, 2, 1, true);
        ProductRequest request = request(1L, "DUP-1", "Filtro nuevo", null, true, 1, "100.00");
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(productRepository.existsByCodeIgnoreCaseAndIdNot("DUP-1", 10L)).thenReturn(true);

        assertThrows(BusinessRuleException.class, () -> productService.update(10L, request));

        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void getByIdShouldReturnInactiveProduct() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro viejo", "OLD-1", category, 1, 2, 1, false);
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));

        ProductResponse response = productService.getById(10L);

        assertFalse(response.active());
        assertEquals(10L, response.id());
    }

    @Test
    void getByIdShouldRejectMissingProduct() {
        when(productRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> productService.getById(99L));
    }

    @Test
    void deactivateShouldSetActiveFalse() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro", "F-1", category, 1, 2, 1, true);
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(productRepository.save(product)).thenReturn(product);

        productService.deactivate(10L);

        assertFalse(product.isActive());
        verify(productRepository).save(product);
    }

    @Test
    void activateShouldSetActiveTrue() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro", "F-1", category, 1, 2, 1, false);
        when(productRepository.findById(10L)).thenReturn(Optional.of(product));
        when(productRepository.save(product)).thenReturn(product);

        ProductResponse response = productService.activate(10L);

        assertTrue(response.active());
        assertTrue(product.isActive());
    }

    @Test
    void searchShouldReturnActiveProductsWhenTermIsBlank() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro", "F-1", category, 1, 2, 1, true);
        when(productRepository.findActiveOrdered()).thenReturn(List.of(product));

        List<ProductResponse> responses = productService.search("   ");

        assertEquals(1, responses.size());
        verify(productRepository).findActiveOrdered();
        verify(productRepository, never()).searchActiveByTerm(anyString());
    }

    @Test
    void searchShouldNormalizeTermIgnoringCaseHyphensAndSpaces() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro", "FAP-9013", category, 1, 2, 1, true);
        when(productRepository.searchActiveByTerm("fap9013")).thenReturn(List.of(product));

        List<ProductResponse> responses = productService.search("  FAP-9013  ");

        assertEquals(1, responses.size());
        verify(productRepository).searchActiveByTerm("fap9013");
    }

    @Test
    void searchShouldFilterByBrandAndNameCombined() {
        Category category = category(1L, "Aceite Envasado", true);
        Product matching = product(10L, "FS 5W40 4L", null, category, 1, 0, 1, true);
        matching.setBrand("YPF");
        Product other = product(11L, "TS 10W40 1L", null, category, 1, 0, 1, true);
        other.setBrand("YPF");
        when(productRepository.searchActiveByTerm("ypf")).thenReturn(List.of(matching, other));

        List<ProductResponse> responses = productService.search("ypf 5w40");

        assertEquals(1, responses.size());
        assertEquals(10L, responses.getFirst().id());
        verify(productRepository).searchActiveByTerm("ypf");
    }

    @Test
    void searchShouldNormalizeMultipleTokensWithHyphens() {
        Category category = category(1L, "Filtro de Aire", true);
        Product matching = product(10L, "Filtro de Aire", "FAP-9013", category, 1, 0, 1, true);
        matching.setBrand("WEGA");
        when(productRepository.searchActiveByTerm("wega")).thenReturn(List.of(matching));

        List<ProductResponse> responses = productService.search("wega fap-9013");

        assertEquals(1, responses.size());
        verify(productRepository).searchActiveByTerm("wega");
    }

    @Test
    void searchShouldReturnActiveProductsWhenTermHasOnlyHyphensAndSpaces() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro", "F-1", category, 1, 2, 1, true);
        when(productRepository.findActiveOrdered()).thenReturn(List.of(product));

        List<ProductResponse> responses = productService.search(" - - ");

        assertEquals(1, responses.size());
        verify(productRepository).findActiveOrdered();
        verify(productRepository, never()).searchActiveByTerm(anyString());
    }

    @Test
    void listLowStockShouldDelegateToRepository() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro", "F-1", category, 1, 1, 2, true);
        when(productRepository.findLowStockProducts("Aceite Tambor")).thenReturn(List.of(product));

        List<ProductResponse> responses = productService.listLowStock();

        assertEquals(1, responses.size());
        verify(productRepository).findLowStockProducts("Aceite Tambor");
    }

    @Test
    void transferStockShouldMoveStockFromWarehouseToLocal() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro", "F-1", category, 2, 10, 1, true);
        when(productRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(product));
        when(productRepository.save(product)).thenReturn(product);

        ProductResponse response = productService.transferStock(10L, 3, StockLocation.WAREHOUSE);

        assertEquals(5, response.localStock());
        assertEquals(7, response.warehouseStock());
        assertEquals(5, product.getLocalStock());
        assertEquals(7, product.getWarehouseStock());
        verify(stockMovementService).registerTransfer(
                product,
                3,
                StockLocation.WAREHOUSE,
                StockLocation.LOCAL
        );
    }

    @Test
    void transferStockShouldMoveStockFromLocalToWarehouse() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro", "F-1", category, 6, 1, 1, true);
        when(productRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(product));
        when(productRepository.save(product)).thenReturn(product);

        ProductResponse response = productService.transferStock(10L, 4, StockLocation.LOCAL);

        assertEquals(2, response.localStock());
        assertEquals(5, response.warehouseStock());
        verify(stockMovementService).registerTransfer(
                product,
                4,
                StockLocation.LOCAL,
                StockLocation.WAREHOUSE
        );
    }

    @Test
    void transferStockShouldRejectInsufficientWarehouseStock() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro", "F-1", category, 2, 2, 1, true);
        when(productRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(product));

        BusinessRuleException exception = assertThrows(
                BusinessRuleException.class,
                () -> productService.transferStock(10L, 3, StockLocation.WAREHOUSE)
        );

        assertTrue(exception.getMessage().contains("stock suficiente en depósito"));
        verify(productRepository, never()).save(any(Product.class));
        verifyNoInteractions(stockMovementService);
    }

    @Test
    void transferStockShouldRejectInsufficientLocalStock() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro", "F-1", category, 1, 10, 1, true);
        when(productRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(product));

        BusinessRuleException exception = assertThrows(
                BusinessRuleException.class,
                () -> productService.transferStock(10L, 3, StockLocation.LOCAL)
        );

        assertTrue(exception.getMessage().contains("stock suficiente en mostrador"));
        verify(productRepository, never()).save(any(Product.class));
        verifyNoInteractions(stockMovementService);
    }

    @Test
    void transferStockShouldRejectOpenDrumOrigin() {
        BusinessRuleException exception = assertThrows(
                BusinessRuleException.class,
                () -> productService.transferStock(10L, 1, StockLocation.OPEN_DRUM)
        );

        assertTrue(exception.getMessage().contains("mostrador y depósito"));
        verifyNoInteractions(productRepository, stockMovementService);
    }

    @Test
    void transferStockShouldRejectMissingOrigin() {
        BusinessRuleException exception = assertThrows(
                BusinessRuleException.class,
                () -> productService.transferStock(10L, 1, null)
        );

        assertTrue(exception.getMessage().contains("origen es obligatoria"));
        verifyNoInteractions(productRepository, stockMovementService);
    }

    @Test
    void transferStockShouldRejectInactiveProduct() {
        Category category = category(1L, "Filtros", true);
        Product product = product(10L, "Filtro", "F-1", category, 2, 10, 1, false);
        when(productRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(product));

        BusinessRuleException exception = assertThrows(
                BusinessRuleException.class,
                () -> productService.transferStock(10L, 1, StockLocation.WAREHOUSE)
        );

        assertTrue(exception.getMessage().contains("inactivo"));
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void transferStockShouldRejectProductWithoutStockControl() {
        Category category = category(1L, "Servicios", true);
        Product product = product(10L, "Lavado", null, category, 2, 10, 1, true);
        product.setTracksStock(false);
        when(productRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(product));

        BusinessRuleException exception = assertThrows(
                BusinessRuleException.class,
                () -> productService.transferStock(10L, 1, StockLocation.WAREHOUSE)
        );

        assertTrue(exception.getMessage().contains("no controla stock"));
        verify(productRepository, never()).save(any(Product.class));
    }

    @Test
    void transferStockShouldRejectInvalidQuantity() {
        assertThrows(
                BusinessRuleException.class,
                () -> productService.transferStock(10L, 0, StockLocation.WAREHOUSE)
        );
        assertThrows(
                BusinessRuleException.class,
                () -> productService.transferStock(10L, null, StockLocation.WAREHOUSE)
        );

        verifyNoInteractions(productRepository);
    }

    @Test
    void transferStockShouldRejectMissingProduct() {
        when(productRepository.findByIdForUpdate(99L)).thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> productService.transferStock(99L, 1, StockLocation.WAREHOUSE)
        );
    }

    @Test
    void createShouldAssignShelfOrderForShelfCategory() {
        Category category = category(1L, "Filtro de Aire", true);
        ProductRequest request = request(1L, "JFA-9999", "JFA-9999", null, true, 1, "100.00");
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(productRepository.findMaxSortOrder()).thenReturn(200);
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse response = productService.create(request);

        assertEquals(210, response.sortOrder());
    }

    @Test
    void createShouldLeaveSortOrderNullForOtherCategories() {
        Category category = category(1L, "Aceite Envasado", true);
        ProductRequest request = request(1L, null, "Aceite 5W30", null, true, 1, "100.00");
        when(categoryRepository.findById(1L)).thenReturn(Optional.of(category));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProductResponse response = productService.create(request);

        assertNull(response.sortOrder());
        verify(productRepository, never()).findMaxSortOrder();
    }

    @Test
    void reorderShouldAssignSequentialPositions() {
        Category category = category(1L, "Filtro de Aire", true);
        Product first = product(1L, "JFA-0131", "JFA-0131", category, 1, 0, 1, true);
        Product second = product(2L, "JFA-0134", "JFA-0134", category, 1, 0, 1, true);
        when(productRepository.findAllByIdWithCategory(List.of(2L, 1L)))
                .thenReturn(List.of(first, second));

        productService.reorder(List.of(2L, 1L));

        assertEquals(10, second.getSortOrder());
        assertEquals(20, first.getSortOrder());
        verify(productRepository).saveAll(List.of(first, second));
    }

    @Test
    void reorderShouldRejectProductsOutsideShelfCategories() {
        Category category = category(1L, "Aceite Envasado", true);
        Product product = product(1L, "Aceite 5W30", null, category, 1, 0, 1, true);
        when(productRepository.findAllByIdWithCategory(List.of(1L))).thenReturn(List.of(product));

        BusinessRuleException exception = assertThrows(
                BusinessRuleException.class,
                () -> productService.reorder(List.of(1L))
        );

        assertTrue(exception.getMessage().contains("filtros, lámparas ni kits"));
        verify(productRepository, never()).saveAll(any());
    }

    @Test
    void reorderShouldRejectDuplicatedIds() {
        assertThrows(
                BusinessRuleException.class,
                () -> productService.reorder(List.of(1L, 1L))
        );

        verify(productRepository, never()).findAllByIdWithCategory(any());
    }

    private ProductRequest request(
            Long categoryId,
            String code,
            String name,
            String brand,
            boolean tracksStock,
            int minStock,
            String listPrice
    ) {
        return request(
                categoryId,
                code,
                name,
                brand,
                tracksStock,
                minStock,
                listPrice,
                null
        );
    }

    private ProductRequest request(
            Long categoryId,
            String code,
            String name,
            String brand,
            boolean tracksStock,
            int minStock,
            String listPrice,
            String servicePrice
    ) {
        return new ProductRequest(
                categoryId,
                code,
                name,
                brand,
                tracksStock,
                minStock,
                new BigDecimal(listPrice),
                servicePrice == null ? null : new BigDecimal(servicePrice)
        );
    }

    private Category category(Long id, String name, boolean active) {
        Category category = new Category();
        category.setId(id);
        category.setName(name);
        category.setActive(active);
        return category;
    }

    private Product product(
            Long id,
            String name,
            String code,
            Category category,
            int localStock,
            int warehouseStock,
            int minStock,
            boolean active
    ) {
        Product product = new Product();
        product.setId(id);
        product.setName(name);
        product.setCode(code);
        product.setCategory(category);
        product.setBrand("Marca");
        product.setTracksStock(true);
        product.setLocalStock(localStock);
        product.setWarehouseStock(warehouseStock);
        product.setMinStock(minStock);
        product.setListPrice(new BigDecimal("100.00"));
        product.setActive(active);
        return product;
    }
}
