package com.lubricentromp.api.service;

import com.lubricentromp.api.entity.OilDrum;
import com.lubricentromp.api.entity.Product;
import com.lubricentromp.api.entity.Sale;
import com.lubricentromp.api.entity.SaleDetail;
import com.lubricentromp.api.entity.Vehicle;
import com.lubricentromp.api.entity.VehicleService;
import com.lubricentromp.api.enums.DrumStatus;
import com.lubricentromp.api.enums.SaleStatus;
import com.lubricentromp.api.repository.OilDrumRepository;
import com.lubricentromp.api.repository.ProductRepository;
import com.lubricentromp.api.repository.SaleDetailRepository;
import com.lubricentromp.api.repository.VehicleServiceRepository;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.DataFormat;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.VerticalAlignment;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExcelExportService {

    private static final String SHEET_STOCK_MP = "STOCK MP";
    private static final String SHEET_OILS = "ACEITES";
    private static final String SHEET_CLIENTS = "CLIENTES";

    private static final String CATEGORY_AIR_FILTER = "Filtro de Aire";
    private static final String CATEGORY_CABIN_FILTER = "Filtro de Habitáculo";
    private static final String CATEGORY_FUEL_FILTER = "Filtro de Combustible";
    private static final String CATEGORY_OIL_FILTER = "Filtro de Aceite";
    private static final String CATEGORY_LAMPS = "Lámparas";
    private static final String CATEGORY_FILTER_KITS = "Kits de Filtros";
    private static final String CATEGORY_PACKAGED_OIL = "Aceite Envasado";
    private static final String CATEGORY_DRUM_OIL = "Aceite Tambor";

    private static final List<SectionSpec> STOCK_MP_SECTIONS = List.of(
            new SectionSpec(CATEGORY_AIR_FILTER, "FILTROS DE AIRE"),
            new SectionSpec(CATEGORY_CABIN_FILTER, "FILTROS HABITACULO"),
            new SectionSpec(CATEGORY_FUEL_FILTER, "FILTRO COMBUSTIBLE"),
            new SectionSpec(CATEGORY_OIL_FILTER, "FILTRO ACEITE"),
            new SectionSpec(CATEGORY_LAMPS, "LAMPARAS"),
            new SectionSpec(CATEGORY_FILTER_KITS, "KITS FILTROS")
    );

    private static final Set<String> STOCK_MP_CATEGORY_NAMES = Set.of(
            CATEGORY_AIR_FILTER,
            CATEGORY_CABIN_FILTER,
            CATEGORY_FUEL_FILTER,
            CATEGORY_OIL_FILTER,
            CATEGORY_LAMPS,
            CATEGORY_FILTER_KITS
    );

    private static final Set<String> FILTER_CATEGORY_NAMES = Set.of(
            CATEGORY_AIR_FILTER,
            CATEGORY_CABIN_FILTER,
            CATEGORY_FUEL_FILTER,
            CATEGORY_OIL_FILTER,
            CATEGORY_FILTER_KITS
    );

    private static final Set<String> OIL_CATEGORY_NAMES = Set.of(
            CATEGORY_PACKAGED_OIL,
            CATEGORY_DRUM_OIL
    );

    private static final List<String> PREFERRED_BRAND_ORDER = List.of(
            "PETRONAS",
            "VALVOLINE",
            "YPF",
            "WALKER",
            "WURTH",
            "TOTAL",
            "GULF",
            "SHELL",
            "ELF",
            "MOTORCRAFT",
            "CASTROL",
            "BARDHAL"
    );

    private static final String NO_BRAND_LABEL = "SIN MARCA";
    private static final int DEFAULT_NEXT_SERVICE_KM_OFFSET = 10_000;
    private static final Pattern NEXT_SERVICE_PATTERN = Pattern.compile(
            "(?i)pr[oó]ximo\\s+service:\\s*([0-9][0-9.,]*)\\s*km?"
    );
    private static final Pattern NEXT_SERVICE_PREFIX_PATTERN = Pattern.compile(
            "(?i)^pr[oó]ximo\\s+service:\\s*[0-9][0-9.,]*\\s*km?\\s*(?:\\|\\s*)?"
    );

    private final ProductRepository productRepository;
    private final OilDrumRepository oilDrumRepository;
    private final VehicleServiceRepository vehicleServiceRepository;
    private final SaleDetailRepository saleDetailRepository;

    public ExcelExportService(
            ProductRepository productRepository,
            OilDrumRepository oilDrumRepository,
            VehicleServiceRepository vehicleServiceRepository,
            SaleDetailRepository saleDetailRepository
    ) {
        this.productRepository = productRepository;
        this.oilDrumRepository = oilDrumRepository;
        this.vehicleServiceRepository = vehicleServiceRepository;
        this.saleDetailRepository = saleDetailRepository;
    }

    @Transactional(readOnly = true)
    public byte[] exportInventoryWorkbook() {
        List<Product> activeProducts = productRepository.findActiveOrdered();
        Map<Long, BigDecimal> openDrumLitersByProduct = loadOpenDrumLitersByProduct();
        List<VehicleService> completedServices =
                vehicleServiceRepository.findAllBySaleStatusWithSaleAndVehicle(SaleStatus.COMPLETED);
        Map<Long, List<SaleDetail>> detailsBySaleId = loadDetailsBySaleId(completedServices);

        try (XSSFWorkbook workbook = new XSSFWorkbook();
             ByteArrayOutputStream output = new ByteArrayOutputStream()) {

            WorkbookStyles styles = new WorkbookStyles(workbook);

            buildStockMpSheet(workbook, styles, activeProducts);
            buildOilsSheet(workbook, styles, activeProducts, openDrumLitersByProduct);
            buildClientsSheet(workbook, styles, completedServices, detailsBySaleId);

            workbook.write(output);
            return output.toByteArray();
        } catch (IOException ex) {
            throw new UncheckedIOException("No se pudo generar el archivo Excel de inventario.", ex);
        }
    }

    private Map<Long, BigDecimal> loadOpenDrumLitersByProduct() {
        List<OilDrum> openDrums = oilDrumRepository.findByStatusOrderByOpenedAtAsc(DrumStatus.OPEN);
        Map<Long, BigDecimal> litersByProduct = new HashMap<>();
        for (OilDrum drum : openDrums) {
            Long productId = drum.getProduct().getId();
            BigDecimal remaining = drum.getRemainingLiters() != null ? drum.getRemainingLiters() : BigDecimal.ZERO;
            litersByProduct.merge(productId, remaining, BigDecimal::add);
        }
        return litersByProduct;
    }

    private Map<Long, List<SaleDetail>> loadDetailsBySaleId(List<VehicleService> services) {
        if (services.isEmpty()) {
            return Collections.emptyMap();
        }
        List<Long> saleIds = services.stream().map(VehicleService::getSaleId).toList();
        List<SaleDetail> details = saleDetailRepository.findBySaleIdInWithProductAndCategory(saleIds);
        Map<Long, List<SaleDetail>> bySale = new HashMap<>();
        for (SaleDetail detail : details) {
            bySale.computeIfAbsent(detail.getSale().getId(), ignored -> new ArrayList<>()).add(detail);
        }
        return bySale;
    }

    private void buildStockMpSheet(XSSFWorkbook workbook, WorkbookStyles styles, List<Product> activeProducts) {
        Sheet sheet = workbook.createSheet(SHEET_STOCK_MP);
        String[] headers = {"PRODUCTO", "MOSTRADOR", "DEPOSITO", "TOTAL", "PUBLICO"};
        createHeaderRow(sheet, styles, headers);

        Map<String, List<Product>> byCategory = new LinkedHashMap<>();
        for (SectionSpec section : STOCK_MP_SECTIONS) {
            byCategory.put(section.categoryName(), new ArrayList<>());
        }
        for (Product product : activeProducts) {
            String categoryName = product.getCategory().getName();
            List<Product> bucket = byCategory.get(categoryName);
            if (bucket != null) {
                bucket.add(product);
            }
        }

        int rowIdx = 1;
        for (SectionSpec section : STOCK_MP_SECTIONS) {
            List<Product> sectionProducts = byCategory.get(section.categoryName());
            if (sectionProducts.isEmpty()) {
                continue;
            }
            createSectionBannerRow(sheet, styles, rowIdx++, section.bannerTitle(), headers.length);

            for (Product product : sectionProducts) {
                Row row = sheet.createRow(rowIdx++);
                String label = formatStockMpProductLabel(product, section.categoryName());
                int excelRowNumber = rowIdx;

                createTextCell(row, 0, label, styles.text);
                createIntCell(row, 1, product.getLocalStock(), styles.integer);
                createIntCell(row, 2, product.getWarehouseStock(), styles.integer);

                Cell totalCell = row.createCell(3);
                totalCell.setCellFormula("SUM(B" + excelRowNumber + ":C" + excelRowNumber + ")");
                totalCell.setCellStyle(styles.integerBold);

                createDecimalCell(row, 4, product.getListPrice(), styles.currency);
            }
        }

        sheet.createFreezePane(0, 1);
        setColumnWidths(sheet, new int[] {56, 14, 14, 12, 16});
    }

    private String formatStockMpProductLabel(Product product, String categoryName) {
        String code = product.getCode() != null ? product.getCode().trim() : "";
        String name = product.getName() != null ? product.getName().trim() : "";

        if (CATEGORY_LAMPS.equals(categoryName)) {
            if (!code.isEmpty() && !name.isEmpty() && !name.equalsIgnoreCase(code)) {
                return code + " " + name;
            }
            return !name.isEmpty() ? name : code;
        }
        if (CATEGORY_FILTER_KITS.equals(categoryName)) {
            return !name.isEmpty() ? name : code;
        }
        return !code.isEmpty() ? code : name;
    }

    private void buildOilsSheet(
            XSSFWorkbook workbook,
            WorkbookStyles styles,
            List<Product> activeProducts,
            Map<Long, BigDecimal> openDrumLitersByProduct
    ) {
        Sheet sheet = workbook.createSheet(SHEET_OILS);
        String[] headers = {"PRODUCTO", "CATEGORIA", "MOSTRADOR", "DEPOSITO", "PRECIO", "TAMBOR ABIERTO (L)"};
        createHeaderRow(sheet, styles, headers);

        Map<String, List<Product>> byBrand = new HashMap<>();
        for (Product product : activeProducts) {
            if (!product.isTracksStock()) {
                continue;
            }
            String categoryName = product.getCategory().getName();
            if (STOCK_MP_CATEGORY_NAMES.contains(categoryName)) {
                continue;
            }
            String normalizedBrand = normalizeBrand(product.getBrand());
            byBrand.computeIfAbsent(normalizedBrand, ignored -> new ArrayList<>()).add(product);
        }

        List<String> sortedBrands = sortBrands(byBrand.keySet());
        int rowIdx = 1;
        for (String brand : sortedBrands) {
            List<Product> brandProducts = byBrand.get(brand);
            if (brandProducts == null || brandProducts.isEmpty()) {
                continue;
            }
            String bannerTitle = NO_BRAND_LABEL.equals(brand) ? "STOCK SIN MARCA" : "STOCK " + brand;
            createSectionBannerRow(sheet, styles, rowIdx++, bannerTitle, headers.length);

            brandProducts.sort(Comparator.comparing(
                    p -> p.getName() != null ? p.getName().toUpperCase(Locale.ROOT) : ""
            ));

            for (Product product : brandProducts) {
                Row row = sheet.createRow(rowIdx++);
                createTextCell(row, 0, product.getName(), styles.text);
                createTextCell(row, 1, product.getCategory().getName(), styles.text);
                createIntCell(row, 2, product.getLocalStock(), styles.integer);
                createIntCell(row, 3, product.getWarehouseStock(), styles.integer);
                createDecimalCell(row, 4, product.getListPrice(), styles.currency);

                BigDecimal openLiters = openDrumLitersByProduct.get(product.getId());
                if (openLiters != null) {
                    createDecimalCell(row, 5, openLiters, styles.liters);
                } else {
                    createTextCell(row, 5, "", styles.textCenter);
                }
            }
        }

        sheet.createFreezePane(0, 1);
        setColumnWidths(sheet, new int[] {38, 20, 14, 14, 16, 20});
    }

    private String normalizeBrand(String brand) {
        if (brand == null || brand.trim().isEmpty()) {
            return NO_BRAND_LABEL;
        }
        return brand.trim().toUpperCase(Locale.ROOT);
    }

    private List<String> sortBrands(Set<String> brands) {
        List<String> result = new ArrayList<>();
        for (String preferred : PREFERRED_BRAND_ORDER) {
            if (brands.contains(preferred)) {
                result.add(preferred);
            }
        }
        List<String> remaining = brands.stream()
                .filter(b -> !PREFERRED_BRAND_ORDER.contains(b) && !NO_BRAND_LABEL.equals(b))
                .sorted()
                .toList();
        result.addAll(remaining);
        if (brands.contains(NO_BRAND_LABEL)) {
            result.add(NO_BRAND_LABEL);
        }
        return result;
    }

    private void buildClientsSheet(
            XSSFWorkbook workbook,
            WorkbookStyles styles,
            List<VehicleService> completedServices,
            Map<Long, List<SaleDetail>> detailsBySaleId
    ) {
        Sheet sheet = workbook.createSheet(SHEET_CLIENTS);
        String[] headers = {
                "FECHA",
                "PATENTE",
                "CLIENTE",
                "TELEFONO",
                "VEHICULO",
                "KM ACTUAL",
                "PROX. SERVICE",
                "FILTROS",
                "ACEITE",
                "TOTAL",
                "OBSERVACIONES"
        };
        createHeaderRow(sheet, styles, headers);

        int rowIdx = 1;
        for (VehicleService service : completedServices) {
            boolean alt = (rowIdx % 2 == 0);
            Row row = sheet.createRow(rowIdx++);
            Sale sale = service.getSale();
            Vehicle vehicle = service.getVehicle();
            List<SaleDetail> details = detailsBySaleId.getOrDefault(service.getSaleId(), Collections.emptyList());

            ServiceItemsSummary items = summarizeServiceItems(details);
            Integer nextServiceKm = resolveNextServiceKm(service.getTechnicalNotes(), service.getMileage());
            String observations = resolveObservations(service.getTechnicalNotes(), sale.getNotes());

            createDateCell(row, 0, sale.getOperationDate(), alt ? styles.dateAlt : styles.date);
            createTextCell(row, 1, safeText(vehicle.getLicensePlate()), alt ? styles.textCenterAlt : styles.textCenter);
            createTextCell(row, 2, safeText(vehicle.getOwnerName()), alt ? styles.textAlt : styles.text);
            createTextCell(row, 3, safeText(vehicle.getPhone()), alt ? styles.textAlt : styles.text);
            createTextCell(row, 4, safeText(vehicle.getBrandModel()), alt ? styles.textAlt : styles.text);

            if (service.getMileage() != null) {
                createIntCell(row, 5, service.getMileage(), alt ? styles.integerAlt : styles.integer);
            } else {
                createTextCell(row, 5, "", alt ? styles.textAlt : styles.text);
            }

            if (nextServiceKm != null) {
                createIntCell(row, 6, nextServiceKm, alt ? styles.integerAlt : styles.integer);
            } else {
                createTextCell(row, 6, "", alt ? styles.textAlt : styles.text);
            }

            createTextCell(row, 7, items.filters(), alt ? styles.textWrapAlt : styles.textWrap);
            createTextCell(row, 8, items.oil(), alt ? styles.textWrapAlt : styles.textWrap);

            if (sale.getTotalCharged() != null && sale.getTotalCharged().compareTo(BigDecimal.ZERO) > 0) {
                createDecimalCell(row, 9, sale.getTotalCharged(), alt ? styles.currencyAlt : styles.currency);
            } else {
                createTextCell(row, 9, "", alt ? styles.textAlt : styles.text);
            }

            createTextCell(row, 10, observations, alt ? styles.textWrapAlt : styles.textWrap);
        }

        sheet.createFreezePane(0, 1);
        int lastRow = Math.max(1, rowIdx - 1);
        sheet.setAutoFilter(new CellRangeAddress(0, lastRow, 0, headers.length - 1));
        setColumnWidths(sheet, new int[] {13, 12, 24, 15, 22, 13, 14, 34, 24, 14, 38});
    }

    private ServiceItemsSummary summarizeServiceItems(List<SaleDetail> details) {
        List<String> filters = new ArrayList<>();
        List<String> oils = new ArrayList<>();

        for (SaleDetail detail : details) {
            String description = safeText(detail.getDescriptionSnapshot());
            Product product = detail.getProduct();

            if (product != null && product.getCategory() != null) {
                String categoryName = product.getCategory().getName();
                if (FILTER_CATEGORY_NAMES.contains(categoryName)) {
                    String label = product.getCode() != null && !product.getCode().isBlank()
                            ? product.getCode().trim()
                            : description;
                    filters.add(label);
                } else if (OIL_CATEGORY_NAMES.contains(categoryName)) {
                    oils.add(formatOilDetail(description, categoryName, detail.getQuantity()));
                }
            } else if (!description.isEmpty()) {
                String lower = description.toLowerCase(Locale.ROOT);
                if (lower.startsWith("filtros:")) {
                    String value = description.substring("filtros:".length()).trim();
                    if (!value.isEmpty()) {
                        filters.add(value);
                    }
                } else if (lower.startsWith("aceite:")) {
                    String value = description.substring("aceite:".length()).trim();
                    if (!value.isEmpty()) {
                        oils.add(value);
                    }
                }
            }
        }

        return new ServiceItemsSummary(String.join(" / ", filters), String.join(" / ", oils));
    }

    private String formatOilDetail(String description, String categoryName, BigDecimal quantity) {
        if (quantity == null) {
            return description;
        }
        String qtyText = quantity.stripTrailingZeros().toPlainString();
        if (CATEGORY_DRUM_OIL.equals(categoryName)) {
            return description + " (" + qtyText + " L)";
        }
        if (quantity.compareTo(BigDecimal.ONE) > 0) {
            return description + " x" + qtyText;
        }
        return description;
    }

    private Integer resolveNextServiceKm(String technicalNotes, Integer mileage) {
        if (technicalNotes != null && !technicalNotes.isBlank()) {
            Matcher matcher = NEXT_SERVICE_PATTERN.matcher(technicalNotes);
            if (matcher.find()) {
                String digitsOnly = matcher.group(1).replaceAll("[^0-9]", "");
                if (!digitsOnly.isEmpty()) {
                    try {
                        return Integer.parseInt(digitsOnly);
                    } catch (NumberFormatException ignored) {
                        // Fall back to default calculation if number overflows Integer
                    }
                }
            }
        }
        return mileage != null ? mileage + DEFAULT_NEXT_SERVICE_KM_OFFSET : null;
    }

    private String resolveObservations(String technicalNotes, String saleNotes) {
        if (technicalNotes != null && !technicalNotes.isBlank()) {
            String cleaned = NEXT_SERVICE_PREFIX_PATTERN.matcher(technicalNotes.trim()).replaceFirst("").trim();
            if (!cleaned.isEmpty()) {
                return cleaned;
            }
        }
        return safeText(saleNotes);
    }

    private String safeText(String value) {
        return value != null ? value.trim() : "";
    }

    private void createHeaderRow(Sheet sheet, WorkbookStyles styles, String[] headers) {
        Row headerRow = sheet.createRow(0);
        headerRow.setHeightInPoints(24);
        for (int i = 0; i < headers.length; i++) {
            Cell cell = headerRow.createCell(i);
            cell.setCellValue(headers[i]);
            cell.setCellStyle(styles.header);
        }
    }

    private void createSectionBannerRow(Sheet sheet, WorkbookStyles styles, int rowIdx, String title, int columnCount) {
        Row row = sheet.createRow(rowIdx);
        row.setHeightInPoints(21);
        for (int col = 0; col < columnCount; col++) {
            Cell cell = row.createCell(col);
            if (col == 0) {
                cell.setCellValue(title);
            }
            cell.setCellStyle(styles.sectionBanner);
        }
        if (columnCount > 1) {
            sheet.addMergedRegion(new CellRangeAddress(rowIdx, rowIdx, 0, columnCount - 1));
        }
    }

    private void createTextCell(Row row, int col, String value, CellStyle style) {
        Cell cell = row.createCell(col);
        cell.setCellValue(value != null ? value : "");
        cell.setCellStyle(style);
    }

    private void createIntCell(Row row, int col, int value, CellStyle style) {
        Cell cell = row.createCell(col);
        cell.setCellValue(value);
        cell.setCellStyle(style);
    }

    private void createDecimalCell(Row row, int col, BigDecimal value, CellStyle style) {
        Cell cell = row.createCell(col);
        cell.setCellValue(value != null ? value.doubleValue() : 0.0);
        cell.setCellStyle(style);
    }

    private void createDateCell(Row row, int col, java.time.LocalDateTime dateTime, CellStyle style) {
        Cell cell = row.createCell(col);
        if (dateTime != null) {
            Date date = Date.from(dateTime.atZone(ZoneId.systemDefault()).toInstant());
            cell.setCellValue(date);
        }
        cell.setCellStyle(style);
    }

    private void setColumnWidths(Sheet sheet, int[] charWidths) {
        for (int i = 0; i < charWidths.length; i++) {
            sheet.setColumnWidth(i, charWidths[i] * 256);
        }
    }

    private record SectionSpec(String categoryName, String bannerTitle) {
    }

    private record ServiceItemsSummary(String filters, String oil) {
    }

    private static final class WorkbookStyles {
        private static final byte[] HEADER_BG = new byte[] {(byte) 30, (byte) 41, (byte) 59};
        private static final byte[] BANNER_BG = new byte[] {(byte) 219, (byte) 234, (byte) 254};
        private static final byte[] ALT_ROW_BG = new byte[] {(byte) 248, (byte) 250, (byte) 252};
        private static final byte[] BORDER_GRAY = new byte[] {(byte) 203, (byte) 213, (byte) 225};
        private static final byte[] WHITE = new byte[] {(byte) 255, (byte) 255, (byte) 255};
        private static final byte[] DARK_TEXT = new byte[] {(byte) 15, (byte) 23, (byte) 42};

        final XSSFCellStyle header;
        final XSSFCellStyle sectionBanner;
        final XSSFCellStyle text;
        final XSSFCellStyle textAlt;
        final XSSFCellStyle textCenter;
        final XSSFCellStyle textCenterAlt;
        final XSSFCellStyle textWrap;
        final XSSFCellStyle textWrapAlt;
        final XSSFCellStyle integer;
        final XSSFCellStyle integerAlt;
        final XSSFCellStyle integerBold;
        final XSSFCellStyle currency;
        final XSSFCellStyle currencyAlt;
        final XSSFCellStyle liters;
        final XSSFCellStyle date;
        final XSSFCellStyle dateAlt;

        WorkbookStyles(XSSFWorkbook workbook) {
            DataFormat dataFormat = workbook.createDataFormat();
            short intFmt = dataFormat.getFormat("#,##0");
            short currencyFmt = dataFormat.getFormat("$ #,##0");
            short litersFmt = dataFormat.getFormat("#,##0.##");
            short dateFmt = dataFormat.getFormat("dd/MM/yyyy");

            Font headerFont = workbook.createFont();
            headerFont.setBold(true);
            headerFont.setFontHeightInPoints((short) 11);
            ((org.apache.poi.xssf.usermodel.XSSFFont) headerFont).setColor(new XSSFColor(WHITE, null));

            Font bannerFont = workbook.createFont();
            bannerFont.setBold(true);
            bannerFont.setFontHeightInPoints((short) 10);
            ((org.apache.poi.xssf.usermodel.XSSFFont) bannerFont).setColor(new XSSFColor(DARK_TEXT, null));

            Font regularFont = workbook.createFont();
            regularFont.setFontHeightInPoints((short) 10);

            Font boldFont = workbook.createFont();
            boldFont.setBold(true);
            boldFont.setFontHeightInPoints((short) 10);

            this.header = createBaseStyle(workbook, headerFont, HEADER_BG, HorizontalAlignment.LEFT, false);
            this.sectionBanner = createBaseStyle(workbook, bannerFont, BANNER_BG, HorizontalAlignment.LEFT, false);

            this.text = createBaseStyle(workbook, regularFont, null, HorizontalAlignment.LEFT, false);
            this.textAlt = createBaseStyle(workbook, regularFont, ALT_ROW_BG, HorizontalAlignment.LEFT, false);

            this.textCenter = createBaseStyle(workbook, regularFont, null, HorizontalAlignment.CENTER, false);
            this.textCenterAlt = createBaseStyle(workbook, regularFont, ALT_ROW_BG, HorizontalAlignment.CENTER, false);

            this.textWrap = createBaseStyle(workbook, regularFont, null, HorizontalAlignment.LEFT, true);
            this.textWrapAlt = createBaseStyle(workbook, regularFont, ALT_ROW_BG, HorizontalAlignment.LEFT, true);

            this.integer = createNumericStyle(workbook, regularFont, null, intFmt);
            this.integerAlt = createNumericStyle(workbook, regularFont, ALT_ROW_BG, intFmt);
            this.integerBold = createNumericStyle(workbook, boldFont, null, intFmt);

            this.currency = createNumericStyle(workbook, regularFont, null, currencyFmt);
            this.currencyAlt = createNumericStyle(workbook, regularFont, ALT_ROW_BG, currencyFmt);

            this.liters = createNumericStyle(workbook, regularFont, null, litersFmt);

            this.date = createBaseStyle(workbook, regularFont, null, HorizontalAlignment.CENTER, false);
            this.date.setDataFormat(dateFmt);
            this.dateAlt = createBaseStyle(workbook, regularFont, ALT_ROW_BG, HorizontalAlignment.CENTER, false);
            this.dateAlt.setDataFormat(dateFmt);
        }

        private XSSFCellStyle createBaseStyle(
                XSSFWorkbook workbook,
                Font font,
                byte[] bgRgb,
                HorizontalAlignment alignment,
                boolean wrapText
        ) {
            XSSFCellStyle style = workbook.createCellStyle();
            style.setFont(font);
            style.setAlignment(alignment);
            style.setVerticalAlignment(VerticalAlignment.CENTER);
            style.setWrapText(wrapText);
            if (bgRgb != null) {
                style.setFillForegroundColor(new XSSFColor(bgRgb, null));
                style.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            }
            applyThinBorders(style);
            return style;
        }

        private XSSFCellStyle createNumericStyle(
                XSSFWorkbook workbook,
                Font font,
                byte[] bgRgb,
                short format
        ) {
            XSSFCellStyle style = createBaseStyle(workbook, font, bgRgb, HorizontalAlignment.RIGHT, false);
            style.setDataFormat(format);
            return style;
        }

        private void applyThinBorders(XSSFCellStyle style) {
            XSSFColor borderColor = new XSSFColor(BORDER_GRAY, null);
            style.setBorderTop(BorderStyle.THIN);
            style.setBorderBottom(BorderStyle.THIN);
            style.setBorderLeft(BorderStyle.THIN);
            style.setBorderRight(BorderStyle.THIN);
            style.setTopBorderColor(borderColor);
            style.setBottomBorderColor(borderColor);
            style.setLeftBorderColor(borderColor);
            style.setRightBorderColor(borderColor);
        }
    }
}
