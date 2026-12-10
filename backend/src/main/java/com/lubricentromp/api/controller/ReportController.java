package com.lubricentromp.api.controller;

import com.lubricentromp.api.dto.DailyClosingReportResponse;
import com.lubricentromp.api.enums.Shift;
import com.lubricentromp.api.service.ExcelExportService;
import com.lubricentromp.api.service.ReportService;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private static final MediaType XLSX_MEDIA_TYPE = MediaType.parseMediaType(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    private final ReportService reportService;
    private final ExcelExportService excelExportService;

    public ReportController(ReportService reportService, ExcelExportService excelExportService) {
        this.reportService = reportService;
        this.excelExportService = excelExportService;
    }

    @GetMapping("/daily-closing")
    public DailyClosingReportResponse getDailyClosingReport(
            @RequestParam("date")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(name = "shift", required = false) Shift shift
    ) {
        return reportService.getDailyClosingReport(date, shift);
    }

    @GetMapping("/inventory-export")
    public ResponseEntity<byte[]> exportInventoryExcel() {
        byte[] content = excelExportService.exportInventoryWorkbook();
        String filename = "STOCK_MP_" + LocalDate.now() + ".xlsx";

        return ResponseEntity.ok()
                .contentType(XLSX_MEDIA_TYPE)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .body(content);
    }
}
