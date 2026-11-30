package com.lubricentromp.api.dto;

import com.lubricentromp.api.enums.PriceType;
import java.math.BigDecimal;

public record SaleDetailResponse(
        Long id,
        Long productId,
        String description,
        BigDecimal quantity,
        BigDecimal unitPrice,
        BigDecimal subtotal,
        PriceType priceType
) {
}
