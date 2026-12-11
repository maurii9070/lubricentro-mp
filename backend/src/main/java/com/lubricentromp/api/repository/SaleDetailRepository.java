package com.lubricentromp.api.repository;

import com.lubricentromp.api.dto.DrumPriceTypeConsumptionResponse;
import com.lubricentromp.api.entity.SaleDetail;
import com.lubricentromp.api.enums.SaleStatus;
import com.lubricentromp.api.enums.Shift;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SaleDetailRepository extends JpaRepository<SaleDetail, Long> {

    @Query("""
            SELECT d FROM SaleDetail d
            LEFT JOIN FETCH d.product
            WHERE d.sale.id = :saleId
            ORDER BY d.id ASC
            """)
    List<SaleDetail> findBySaleIdOrderByIdAsc(@Param("saleId") Long saleId);

    @Query("""
            SELECT d FROM SaleDetail d
            LEFT JOIN FETCH d.product p
            LEFT JOIN FETCH p.category
            WHERE d.sale.id IN :saleIds
            ORDER BY d.sale.id ASC, d.id ASC
            """)
    List<SaleDetail> findBySaleIdInWithProductAndCategory(@Param("saleIds") Collection<Long> saleIds);

    @Query("""
            SELECT new com.lubricentromp.api.dto.DrumPriceTypeConsumptionResponse(
                d.product.id,
                d.product.name,
                d.product.brand,
                d.priceType,
                SUM(d.quantity),
                SUM(d.quantity * d.unitPriceSnapshot)
            )
            FROM SaleDetail d
            JOIN d.sale s
            WHERE s.status = :status
              AND s.operationDate >= :from
              AND s.operationDate < :to
              AND d.product.category.name = :categoryName
            GROUP BY d.product.id, d.product.name, d.product.brand, d.priceType
            ORDER BY d.product.name ASC, d.priceType ASC
            """)
    List<DrumPriceTypeConsumptionResponse> sumDrumSalesByPriceTypeBetween(
            @Param("status") SaleStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("categoryName") String categoryName
    );

    @Query("""
            SELECT new com.lubricentromp.api.dto.DrumPriceTypeConsumptionResponse(
                d.product.id,
                d.product.name,
                d.product.brand,
                d.priceType,
                SUM(d.quantity),
                SUM(d.quantity * d.unitPriceSnapshot)
            )
            FROM SaleDetail d
            JOIN d.sale s
            WHERE s.status = :status
              AND s.shift = :shift
              AND s.operationDate >= :from
              AND s.operationDate < :to
              AND d.product.category.name = :categoryName
            GROUP BY d.product.id, d.product.name, d.product.brand, d.priceType
            ORDER BY d.product.name ASC, d.priceType ASC
            """)
    List<DrumPriceTypeConsumptionResponse> sumDrumSalesByPriceTypeAndShiftBetween(
            @Param("status") SaleStatus status,
            @Param("shift") Shift shift,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            @Param("categoryName") String categoryName
    );
}
