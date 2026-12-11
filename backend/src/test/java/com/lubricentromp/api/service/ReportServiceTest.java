package com.lubricentromp.api.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.lubricentromp.api.dto.DailyClosingOperationResponse;
import com.lubricentromp.api.dto.DailyClosingReportResponse;
import com.lubricentromp.api.dto.DrumConsumptionResponse;
import com.lubricentromp.api.dto.DrumPriceTypeConsumptionResponse;
import com.lubricentromp.api.dto.PaymentMethodTotalResponse;
import com.lubricentromp.api.entity.Category;
import com.lubricentromp.api.entity.Product;
import com.lubricentromp.api.entity.Sale;
import com.lubricentromp.api.entity.SaleDetail;
import com.lubricentromp.api.entity.SalePayment;
import com.lubricentromp.api.entity.Vehicle;
import com.lubricentromp.api.entity.VehicleService;
import com.lubricentromp.api.enums.OperationType;
import com.lubricentromp.api.enums.PaymentMethod;
import com.lubricentromp.api.enums.PriceType;
import com.lubricentromp.api.enums.SaleStatus;
import com.lubricentromp.api.enums.SaleUnit;
import com.lubricentromp.api.enums.Shift;
import com.lubricentromp.api.enums.StockLocation;
import com.lubricentromp.api.exception.BusinessRuleException;
import com.lubricentromp.api.repository.SaleDetailRepository;
import com.lubricentromp.api.repository.SalePaymentRepository;
import com.lubricentromp.api.repository.SaleRepository;
import com.lubricentromp.api.repository.StockMovementRepository;
import com.lubricentromp.api.repository.VehicleServiceRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ReportServiceTest {

    private static final LocalDate REPORT_DATE = LocalDate.of(2026, 11, 24);
    private static final LocalDateTime FROM = REPORT_DATE.atStartOfDay();
    private static final LocalDateTime TO = FROM.plusDays(1);

    @Mock
    private SaleRepository saleRepository;

    @Mock
    private SalePaymentRepository salePaymentRepository;

    @Mock
    private SaleDetailRepository saleDetailRepository;

    @Mock
    private StockMovementRepository stockMovementRepository;

    @Mock
    private VehicleServiceRepository vehicleServiceRepository;

    private ReportService reportService;

    @BeforeEach
    void setUp() {
        reportService = new ReportService(
                saleRepository,
                salePaymentRepository,
                saleDetailRepository,
                stockMovementRepository,
                vehicleServiceRepository
        );
    }

    @Test
    void dailyClosingShouldAggregateShiftOperations() {
        Sale quickSale = sale(1L, OperationType.QUICK_SALE, Shift.MORNING, "3000.00");
        Sale serviceSale = sale(2L, OperationType.SERVICE, Shift.MORNING, "29500.00");
        Vehicle vehicle = vehicle(5L, "AB123CD", "Peugeot 408");
        VehicleService vehicleService = vehicleService(serviceSale, vehicle, 50000);

        when(saleRepository.findCompletedBetweenAndShift(SaleStatus.COMPLETED, Shift.MORNING, FROM, TO))
                .thenReturn(List.of(quickSale, serviceSale));
        when(salePaymentRepository.sumAmountsByPaymentMethodAndShift(
                SaleStatus.COMPLETED,
                Shift.MORNING,
                FROM,
                TO
        )).thenReturn(List.of(
                new PaymentMethodTotalResponse(PaymentMethod.CASH, new BigDecimal("20000.00")),
                new PaymentMethodTotalResponse(PaymentMethod.TRANSFER, new BigDecimal("12500.00"))
        ));
        when(salePaymentRepository.findBySaleIdInOrderBySaleIdAsc(List.of(1L, 2L)))
                .thenReturn(List.of(
                        payment(quickSale, PaymentMethod.CASH, "3000.00"),
                        payment(serviceSale, PaymentMethod.CASH, "17000.00"),
                        payment(serviceSale, PaymentMethod.TRANSFER, "12500.00")
                ));
        when(vehicleServiceRepository.findBySaleIdInWithVehicle(List.of(1L, 2L)))
                .thenReturn(List.of(vehicleService));

        Product drumOil = product(10L, "ACEITE 15W40 TAMBOR", "ELF", "Aceite Tambor");
        Product packagedOil = product(11L, "7000 10W40 X4L", "TOTAL", "Aceite Envasado");
        Product oilFilter = product(20L, "FILTRO DE ACEITE WEGA", "WEGA", "Filtro de Aceite");
        Product airFilter = product(21L, "FILTRO DE AIRE WEGA", "WEGA", "Filtro de Aire");
        when(saleDetailRepository.findBySaleIdInWithProductAndCategory(List.of(1L, 2L)))
                .thenReturn(List.of(
                        detail(quickSale, oilFilter, "FILTRO DE ACEITE WEGA", "1.00", "3000.00", null),
                        detail(
                                serviceSale,
                                drumOil,
                                "ACEITE 15W40 TAMBOR",
                                "2.00",
                                "6000.00",
                                PriceType.SERVICE
                        ),
                        detail(
                                serviceSale,
                                packagedOil,
                                "7000 10W40 X4L",
                                "1.00",
                                "6000.00",
                                PriceType.PARTICULAR
                        ),
                        detail(serviceSale, airFilter, "FILTRO DE AIRE WEGA", "1.00", "2500.00", null),
                        detail(serviceSale, null, "MANO DE OBRA", "1.00", "5000.00", null)
                ));
        when(stockMovementRepository.sumConsumedLitersBetween(
                eq(StockLocation.OPEN_DRUM),
                anyList(),
                eq(FROM),
                eq(TO)
        )).thenReturn(List.of(new DrumConsumptionResponse(10L, "Aceite 15W40", "ELF", new BigDecimal("4.50"))));
        when(saleDetailRepository.sumDrumSalesByPriceTypeAndShiftBetween(
                SaleStatus.COMPLETED,
                Shift.MORNING,
                FROM,
                TO,
                "Aceite Tambor"
        )).thenReturn(List.of(
                new DrumPriceTypeConsumptionResponse(
                        10L,
                        "Aceite 15W40",
                        "ELF",
                        PriceType.PARTICULAR,
                        new BigDecimal("2.00"),
                        new BigDecimal("17000.00")
                ),
                new DrumPriceTypeConsumptionResponse(
                        10L,
                        "Aceite 15W40",
                        "ELF",
                        PriceType.SERVICE,
                        new BigDecimal("4.50"),
                        new BigDecimal("31500.00")
                )
        ));

        DailyClosingReportResponse report = reportService.getDailyClosingReport(
                REPORT_DATE,
                Shift.MORNING
        );

        assertEquals(REPORT_DATE, report.date());
        assertEquals(Shift.MORNING, report.shift());
        assertEquals("MAÑANA", report.shiftLabel());
        assertEquals(1, report.completedSalesCount());
        assertEquals(1, report.completedServicesCount());
        assertEquals(0, new BigDecimal("32500.00").compareTo(report.totalAmount()));
        assertEquals(0, BigDecimal.ZERO.compareTo(report.surchargeTotal()));
        assertEquals(5, report.paymentsByMethod().size());
        assertEquals(0, new BigDecimal("20000.00").compareTo(totalOf(report, PaymentMethod.CASH)));
        assertEquals(0, new BigDecimal("12500.00").compareTo(totalOf(report, PaymentMethod.TRANSFER)));
        assertEquals(0, BigDecimal.ZERO.compareTo(totalOf(report, PaymentMethod.CREDIT)));

        assertEquals(2, report.operations().size());
        DailyClosingOperationResponse quickOperation = report.operations().get(0);
        assertEquals(1L, quickOperation.saleId());
        assertEquals("Venta rápida", quickOperation.description());
        assertNull(quickOperation.licensePlate());
        assertEquals(1, quickOperation.payments().size());

        DailyClosingOperationResponse serviceOperation = report.operations().get(1);
        assertEquals(2L, serviceOperation.saleId());
        assertEquals("AB123CD", serviceOperation.licensePlate());
        assertEquals(50000, serviceOperation.mileage());
        assertEquals("Service - Peugeot 408 (AB123CD)", serviceOperation.description());
        assertEquals("Peugeot 408", serviceOperation.brandModel());
        assertEquals(2, serviceOperation.payments().size());

        assertEquals(1, quickOperation.items().size());
        assertEquals("FILTRO DE ACEITE WEGA", quickOperation.items().get(0).productName());
        assertEquals("WEGA", quickOperation.items().get(0).productBrand());
        assertEquals("Filtro de Aceite", quickOperation.items().get(0).categoryName());
        assertEquals(SaleUnit.UNIT, quickOperation.items().get(0).unit());
        assertEquals(
                0,
                new BigDecimal("3000.00").compareTo(quickOperation.items().get(0).subtotal())
        );

        assertEquals(4, serviceOperation.items().size());
        assertEquals(SaleUnit.LITER, serviceOperation.items().get(0).unit());
        assertEquals("ELF", serviceOperation.items().get(0).productBrand());
        assertEquals("Aceite Tambor", serviceOperation.items().get(0).categoryName());
        assertEquals(0, new BigDecimal("2.00").compareTo(serviceOperation.items().get(0).quantity()));
        assertEquals(PriceType.SERVICE, serviceOperation.items().get(0).priceType());

        assertEquals(SaleUnit.UNIT, serviceOperation.items().get(1).unit());
        assertEquals("TOTAL", serviceOperation.items().get(1).productBrand());
        assertEquals("Aceite Envasado", serviceOperation.items().get(1).categoryName());

        assertNull(serviceOperation.items().get(3).productBrand());
        assertNull(serviceOperation.items().get(3).categoryName());

        assertEquals(1, report.drumConsumption().size());
        assertEquals("Aceite 15W40", report.drumConsumption().get(0).productName());
        assertEquals("ELF", report.drumConsumption().get(0).productBrand());
        assertEquals(0, new BigDecimal("4.50").compareTo(report.drumConsumption().get(0).consumedLiters()));

        assertEquals(2, report.drumPriceTypeConsumption().size());
        assertEquals("ELF", report.drumPriceTypeConsumption().get(0).productBrand());
        assertEquals(PriceType.PARTICULAR, report.drumPriceTypeConsumption().get(0).priceType());
        assertEquals(0, new BigDecimal("2.00").compareTo(report.drumPriceTypeConsumption().get(0).liters()));
        assertEquals(0, new BigDecimal("17000.00").compareTo(report.drumPriceTypeConsumption().get(0).amount()));
        assertEquals(PriceType.SERVICE, report.drumPriceTypeConsumption().get(1).priceType());
        assertEquals(0, new BigDecimal("4.50").compareTo(report.drumPriceTypeConsumption().get(1).liters()));
        assertEquals(0, new BigDecimal("31500.00").compareTo(report.drumPriceTypeConsumption().get(1).amount()));
    }

    @Test
    void dailyClosingWithoutShiftShouldReportAllShifts() {
        Sale sale = sale(3L, OperationType.QUICK_SALE, Shift.AFTERNOON, "1000.00");
        when(saleRepository.findCompletedBetween(SaleStatus.COMPLETED, FROM, TO))
                .thenReturn(List.of(sale));
        when(salePaymentRepository.sumAmountsByPaymentMethod(SaleStatus.COMPLETED, FROM, TO))
                .thenReturn(List.of(new PaymentMethodTotalResponse(PaymentMethod.QR, new BigDecimal("1000.00"))));
        when(salePaymentRepository.findBySaleIdInOrderBySaleIdAsc(List.of(3L)))
                .thenReturn(List.of(payment(sale, PaymentMethod.QR, "1000.00")));
        when(vehicleServiceRepository.findBySaleIdInWithVehicle(List.of(3L)))
                .thenReturn(List.of());
        when(stockMovementRepository.sumConsumedLitersBetween(
                eq(StockLocation.OPEN_DRUM),
                anyList(),
                eq(FROM),
                eq(TO)
        )).thenReturn(List.of());

        DailyClosingReportResponse report = reportService.getDailyClosingReport(REPORT_DATE, null);

        assertNull(report.shift());
        assertEquals("TODOS", report.shiftLabel());
        assertEquals(1, report.completedSalesCount());
        assertEquals(0, report.completedServicesCount());
        assertEquals(0, new BigDecimal("1000.00").compareTo(totalOf(report, PaymentMethod.QR)));
        assertEquals(1, report.operations().size());
        assertTrue(report.drumConsumption().isEmpty());
    }

    @Test
    void dailyClosingShouldReturnZeroesWhenThereAreNoOperations() {
        when(saleRepository.findCompletedBetween(SaleStatus.COMPLETED, FROM, TO))
                .thenReturn(List.of());
        when(salePaymentRepository.sumAmountsByPaymentMethod(SaleStatus.COMPLETED, FROM, TO))
                .thenReturn(List.of());
        when(stockMovementRepository.sumConsumedLitersBetween(
                eq(StockLocation.OPEN_DRUM),
                anyList(),
                eq(FROM),
                eq(TO)
        )).thenReturn(List.of());

        DailyClosingReportResponse report = reportService.getDailyClosingReport(REPORT_DATE, null);

        assertEquals(0, report.completedSalesCount());
        assertEquals(0, report.completedServicesCount());
        assertEquals(0, BigDecimal.ZERO.compareTo(report.totalAmount()));
        assertEquals(0, BigDecimal.ZERO.compareTo(report.surchargeTotal()));
        assertEquals(5, report.paymentsByMethod().size());
        assertTrue(report.operations().isEmpty());
        report.paymentsByMethod().forEach(total ->
                assertEquals(0, BigDecimal.ZERO.compareTo(total.total()))
        );
    }

    @Test
    void dailyClosingShouldRejectFutureDate() {
        assertThrows(
                BusinessRuleException.class,
                () -> reportService.getDailyClosingReport(LocalDate.now().plusDays(1), null)
        );
        verifyNoInteractions(saleRepository, salePaymentRepository, stockMovementRepository);
    }

    @Test
    void dailyClosingShouldRejectMissingDate() {
        BusinessRuleException exception = assertThrows(
                BusinessRuleException.class,
                () -> reportService.getDailyClosingReport(null, null)
        );

        assertTrue(exception.getMessage().contains("fecha"));
        verifyNoInteractions(saleRepository, salePaymentRepository, stockMovementRepository);
    }

    @Test
    void dailyClosingShouldReportSurchargeAndCreditInstallments() {
        Sale sale = sale(4L, OperationType.QUICK_SALE, Shift.MORNING, "1200.00");
        sale.setCalculatedSubtotal(new BigDecimal("1000.00"));
        sale.setSurchargeAmount(new BigDecimal("200.00"));

        when(saleRepository.findCompletedBetweenAndShift(
                SaleStatus.COMPLETED,
                Shift.MORNING,
                FROM,
                TO
        )).thenReturn(List.of(sale));
        when(salePaymentRepository.sumAmountsByPaymentMethodAndShift(
                SaleStatus.COMPLETED,
                Shift.MORNING,
                FROM,
                TO
        )).thenReturn(List.of(
                new PaymentMethodTotalResponse(PaymentMethod.CREDIT, new BigDecimal("1200.00"))
        ));
        when(salePaymentRepository.findBySaleIdInOrderBySaleIdAsc(List.of(4L)))
                .thenReturn(List.of(payment(sale, PaymentMethod.CREDIT, "1200.00", 3)));
        when(vehicleServiceRepository.findBySaleIdInWithVehicle(List.of(4L)))
                .thenReturn(List.of());
        when(saleDetailRepository.findBySaleIdInWithProductAndCategory(List.of(4L)))
                .thenReturn(List.of());
        when(stockMovementRepository.sumConsumedLitersBetween(
                eq(StockLocation.OPEN_DRUM),
                anyList(),
                eq(FROM),
                eq(TO)
        )).thenReturn(List.of());
        when(saleDetailRepository.sumDrumSalesByPriceTypeAndShiftBetween(
                SaleStatus.COMPLETED,
                Shift.MORNING,
                FROM,
                TO,
                "Aceite Tambor"
        )).thenReturn(List.of());

        DailyClosingReportResponse report = reportService.getDailyClosingReport(
                REPORT_DATE,
                Shift.MORNING
        );

        assertEquals(0, new BigDecimal("200.00").compareTo(report.surchargeTotal()));
        assertEquals(0, new BigDecimal("1200.00").compareTo(report.totalAmount()));
        DailyClosingOperationResponse operation = report.operations().get(0);
        assertEquals(0, new BigDecimal("1200.00").compareTo(operation.totalCharged()));
        assertEquals(1, operation.payments().size());
        assertEquals(PaymentMethod.CREDIT, operation.payments().get(0).paymentMethod());
        assertEquals(0, new BigDecimal("1200.00").compareTo(operation.payments().get(0).amount()));
        assertEquals(3, operation.payments().get(0).installments());
    }

    private BigDecimal totalOf(DailyClosingReportResponse report, PaymentMethod paymentMethod) {
        return report.paymentsByMethod()
                .stream()
                .filter(total -> total.paymentMethod() == paymentMethod)
                .findFirst()
                .orElseThrow()
                .total();
    }

    private Sale sale(Long id, OperationType operationType, Shift shift, String totalCharged) {
        Sale sale = new Sale();
        sale.setId(id);
        sale.setOperationDate(FROM.plusHours(9));
        sale.setShift(shift);
        sale.setOperationType(operationType);
        sale.setStatus(SaleStatus.COMPLETED);
        sale.setCalculatedSubtotal(new BigDecimal(totalCharged));
        sale.setTotalCharged(new BigDecimal(totalCharged));
        return sale;
    }

    private SalePayment payment(Sale sale, PaymentMethod paymentMethod, String amount) {
        return payment(sale, paymentMethod, amount, null);
    }

    private SalePayment payment(
            Sale sale,
            PaymentMethod paymentMethod,
            String amount,
            Integer installments
    ) {
        SalePayment payment = new SalePayment();
        payment.setSale(sale);
        payment.setPaymentMethod(paymentMethod);
        payment.setAmount(new BigDecimal(amount));
        payment.setInstallments(installments);
        return payment;
    }

    private Vehicle vehicle(Long id, String licensePlate, String brandModel) {
        Vehicle vehicle = new Vehicle();
        vehicle.setId(id);
        vehicle.setLicensePlate(licensePlate);
        vehicle.setBrandModel(brandModel);
        return vehicle;
    }

    private VehicleService vehicleService(Sale sale, Vehicle vehicle, Integer mileage) {
        VehicleService vehicleService = new VehicleService();
        vehicleService.setSale(sale);
        vehicleService.setSaleId(sale.getId());
        vehicleService.setVehicle(vehicle);
        vehicleService.setMileage(mileage);
        return vehicleService;
    }

    private Product product(Long id, String name, String brand, String categoryName) {
        Category category = new Category();
        category.setId(id + 100);
        category.setName(categoryName);
        Product product = new Product();
        product.setId(id);
        product.setName(name);
        product.setBrand(brand);
        product.setCategory(category);
        product.setListPrice(new BigDecimal("1000.00"));
        return product;
    }

    private SaleDetail detail(
            Sale sale,
            Product product,
            String description,
            String quantity,
            String unitPrice,
            PriceType priceType
    ) {
        SaleDetail detail = new SaleDetail();
        detail.setSale(sale);
        detail.setProduct(product);
        detail.setDescriptionSnapshot(description);
        detail.setQuantity(new BigDecimal(quantity));
        detail.setUnitPriceSnapshot(new BigDecimal(unitPrice));
        detail.setPriceType(priceType);
        return detail;
    }
}
