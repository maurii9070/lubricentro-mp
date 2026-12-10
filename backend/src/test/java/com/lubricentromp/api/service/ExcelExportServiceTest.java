package com.lubricentromp.api.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.lubricentromp.api.entity.Category;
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
import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ExcelExportServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private OilDrumRepository oilDrumRepository;

    @Mock
    private VehicleServiceRepository vehicleServiceRepository;

    @Mock
    private SaleDetailRepository saleDetailRepository;

    private ExcelExportService excelExportService;

    @BeforeEach
    void setUp() {
        excelExportService = new ExcelExportService(
                productRepository,
                oilDrumRepository,
                vehicleServiceRepository,
                saleDetailRepository
        );
    }

    @Test
    void exportInventoryWorkbook_buildsThreeSheetsWithExpectedSectionsBrandsAndClients() throws Exception {
        Category airFilterCat = category(1L, "Filtro de Aire");
        Category lampCat = category(2L, "Lámparas");
        Category kitCat = category(3L, "Kits de Filtros");
        Category packagedOilCat = category(4L, "Aceite Envasado");
        Category drumOilCat = category(5L, "Aceite Tambor");
        Category serviceCat = category(6L, "Servicios / Lavados");

        Product airFilter = product(10L, airFilterCat, "JFA-0131", "JFA-0131", "WEGA", true, 2, 1, "20978.87");
        Product lamp = product(11L, lampCat, "AS-2002", "LAMPARA 1p", "WEGA", true, 10, 0, "1434.24");
        Product kit = product(12L, kitCat, null, "KIT HILUX 2016 (AKX-1967)", "WEGA", true, 3, 0, "68726.30");
        Product ypfOil = product(20L, packagedOilCat, null, "ELAION EURO 0W20 4L", "YPF", true, 3, 0, "155000.00");
        Product petronasDrum = product(21L, drumOilCat, null, "ACEITE 20W50 X205 L", "PETRONAS", true, 1, 0, "8500.00");
        Product customBrandOil = product(22L, packagedOilCat, null, "SINTETICO 5W30", "LIQUI MOLY", true, 2, 1, "95000.00");
        Product nonStockService = product(30L, serviceCat, null, "LAVADO COMPLETO", null, false, 0, 0, "15000.00");

        OilDrum openDrum = new OilDrum();
        openDrum.setId(1L);
        openDrum.setProduct(petronasDrum);
        openDrum.setRemainingLiters(new BigDecimal("142.50"));
        openDrum.setStatus(DrumStatus.OPEN);

        Vehicle vehicle = new Vehicle();
        vehicle.setId(100L);
        vehicle.setLicensePlate("AD951AE");
        vehicle.setBrandModel("ARGO 1,3");
        vehicle.setOwnerName("FERNANDO");
        vehicle.setPhone("2215464826");

        Sale sale = new Sale();
        sale.setId(500L);
        sale.setOperationDate(LocalDateTime.of(2026, 4, 7, 10, 30));
        sale.setTotalCharged(new BigDecimal("145000.00"));
        sale.setStatus(SaleStatus.COMPLETED);

        VehicleService vehicleService = new VehicleService();
        vehicleService.setSaleId(500L);
        vehicleService.setSale(sale);
        vehicleService.setVehicle(vehicle);
        vehicleService.setMileage(65635);
        vehicleService.setTechnicalNotes("Próximo service: 75635 km | Todo OK");

        SaleDetail filterDetail = new SaleDetail();
        filterDetail.setSale(sale);
        filterDetail.setProduct(airFilter);
        filterDetail.setDescriptionSnapshot("JFA-0131");
        filterDetail.setQuantity(BigDecimal.ONE);

        SaleDetail oilDetail = new SaleDetail();
        oilDetail.setSale(sale);
        oilDetail.setProduct(petronasDrum);
        oilDetail.setDescriptionSnapshot("ACEITE 20W50 X205 L");
        oilDetail.setQuantity(new BigDecimal("4.00"));

        when(productRepository.findActiveOrdered()).thenReturn(
                List.of(airFilter, lamp, kit, ypfOil, petronasDrum, customBrandOil, nonStockService)
        );
        when(oilDrumRepository.findByStatusOrderByOpenedAtAsc(DrumStatus.OPEN)).thenReturn(List.of(openDrum));
        when(vehicleServiceRepository.findAllBySaleStatusWithSaleAndVehicle(SaleStatus.COMPLETED))
                .thenReturn(List.of(vehicleService));
        when(saleDetailRepository.findBySaleIdInWithProductAndCategory(List.of(500L)))
                .thenReturn(List.of(filterDetail, oilDetail));

        byte[] bytes = excelExportService.exportInventoryWorkbook();
        assertThat(bytes).isNotEmpty();

        try (XSSFWorkbook workbook = new XSSFWorkbook(new ByteArrayInputStream(bytes))) {
            assertThat(workbook.getNumberOfSheets()).isEqualTo(3);
            assertThat(workbook.getSheetName(0)).isEqualTo("STOCK MP");
            assertThat(workbook.getSheetName(1)).isEqualTo("ACEITES");
            assertThat(workbook.getSheetName(2)).isEqualTo("CLIENTES");

            // Sheet 1: STOCK MP
            Sheet stockSheet = workbook.getSheet("STOCK MP");
            assertThat(stockSheet.getRow(1).getCell(0).getStringCellValue()).isEqualTo("FILTROS DE AIRE");
            assertThat(stockSheet.getRow(2).getCell(0).getStringCellValue()).isEqualTo("JFA-0131");
            assertThat(stockSheet.getRow(2).getCell(1).getNumericCellValue()).isEqualTo(2.0);
            assertThat(stockSheet.getRow(2).getCell(2).getNumericCellValue()).isEqualTo(1.0);
            assertThat(stockSheet.getRow(2).getCell(3).getCellFormula()).isEqualTo("SUM(B3:C3)");
            assertThat(stockSheet.getRow(3).getCell(0).getStringCellValue()).isEqualTo("LAMPARAS");
            assertThat(stockSheet.getRow(4).getCell(0).getStringCellValue()).isEqualTo("AS-2002 LAMPARA 1p");
            assertThat(stockSheet.getRow(5).getCell(0).getStringCellValue()).isEqualTo("KITS FILTROS");
            assertThat(stockSheet.getRow(6).getCell(0).getStringCellValue()).isEqualTo("KIT HILUX 2016 (AKX-1967)");

            // Sheet 2: ACEITES (PETRONAS before YPF before custom brand LIQUI MOLY; non-stock service excluded)
            Sheet oilsSheet = workbook.getSheet("ACEITES");
            assertThat(oilsSheet.getRow(1).getCell(0).getStringCellValue()).isEqualTo("STOCK PETRONAS");
            assertThat(oilsSheet.getRow(2).getCell(0).getStringCellValue()).isEqualTo("ACEITE 20W50 X205 L");
            assertThat(oilsSheet.getRow(2).getCell(5).getNumericCellValue()).isEqualTo(142.5);
            assertThat(oilsSheet.getRow(3).getCell(0).getStringCellValue()).isEqualTo("STOCK YPF");
            assertThat(oilsSheet.getRow(5).getCell(0).getStringCellValue()).isEqualTo("STOCK LIQUI MOLY");
            assertThat(oilsSheet.getLastRowNum()).isEqualTo(6);

            // Sheet 3: CLIENTES
            Sheet clientsSheet = workbook.getSheet("CLIENTES");
            assertThat(clientsSheet.getRow(1).getCell(1).getStringCellValue()).isEqualTo("AD951AE");
            assertThat(clientsSheet.getRow(1).getCell(2).getStringCellValue()).isEqualTo("FERNANDO");
            assertThat(clientsSheet.getRow(1).getCell(5).getNumericCellValue()).isEqualTo(65635.0);
            assertThat(clientsSheet.getRow(1).getCell(6).getNumericCellValue()).isEqualTo(75635.0);
            assertThat(clientsSheet.getRow(1).getCell(7).getStringCellValue()).isEqualTo("JFA-0131");
            assertThat(clientsSheet.getRow(1).getCell(8).getStringCellValue()).isEqualTo("ACEITE 20W50 X205 L (4 L)");
            assertThat(clientsSheet.getRow(1).getCell(9).getNumericCellValue()).isEqualTo(145000.0);
            assertThat(clientsSheet.getRow(1).getCell(10).getStringCellValue()).isEqualTo("Todo OK");
        }
    }

    private Category category(Long id, String name) {
        Category c = new Category();
        c.setId(id);
        c.setName(name);
        return c;
    }

    private Product product(
            Long id,
            Category category,
            String code,
            String name,
            String brand,
            boolean tracksStock,
            int localStock,
            int warehouseStock,
            String listPrice
    ) {
        Product p = new Product();
        p.setId(id);
        p.setCategory(category);
        p.setCode(code);
        p.setName(name);
        p.setBrand(brand);
        p.setTracksStock(tracksStock);
        p.setLocalStock(localStock);
        p.setWarehouseStock(warehouseStock);
        p.setListPrice(new BigDecimal(listPrice));
        p.setActive(true);
        return p;
    }
}
