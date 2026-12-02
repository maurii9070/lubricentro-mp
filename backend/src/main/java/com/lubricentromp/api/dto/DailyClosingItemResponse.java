package com.lubricentromp.api.dto;

import com.lubricentromp.api.enums.PriceType;
import com.lubricentromp.api.enums.SaleUnit;
import java.math.BigDecimal;

public record DailyClosingItemResponse(
        Long productId,
        String description,
        String productName,
        BigDecimal quantity,
        SaleUnit unit,
        BigDecimal unitPrice,
        BigDecimal subtotal,
        PriceType priceType
) {
}
