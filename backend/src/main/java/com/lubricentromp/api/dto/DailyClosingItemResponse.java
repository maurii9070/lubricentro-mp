package com.lubricentromp.api.dto;

import com.lubricentromp.api.enums.PriceType;
import com.lubricentromp.api.enums.SaleUnit;
import java.math.BigDecimal;

public record DailyClosingItemResponse(
        Long productId,
        String description,
        String productName,
        String productBrand,
        String categoryName,
        BigDecimal quantity,
        SaleUnit unit,
        BigDecimal unitPrice,
        BigDecimal subtotal,
        PriceType priceType
) {
}
