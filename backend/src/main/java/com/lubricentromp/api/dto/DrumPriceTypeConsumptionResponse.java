package com.lubricentromp.api.dto;

import com.lubricentromp.api.enums.PriceType;
import java.math.BigDecimal;

public record DrumPriceTypeConsumptionResponse(
        Long productId,
        String productName,
        String productBrand,
        PriceType priceType,
        BigDecimal liters,
        BigDecimal amount
) {
}
