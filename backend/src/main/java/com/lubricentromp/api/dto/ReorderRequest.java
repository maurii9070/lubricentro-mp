package com.lubricentromp.api.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record ReorderRequest(
        @NotEmpty(message = "El orden de los productos es obligatorio.")
        List<@NotNull(message = "El orden de los productos no puede contener valores nulos.") Long> orderedIds
) {
}
