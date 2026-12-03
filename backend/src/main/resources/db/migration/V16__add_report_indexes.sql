-- V16: índices para acelerar los reportes de cierre de caja.
-- El reporte de consumo de tambores filtra por ubicación, tipo de movimiento y fecha,
-- mientras que el índice existente está pensado para el historial por producto.
CREATE INDEX idx_stock_movements_location_type_date
    ON stock_movements (location, movement_type, movement_date);

-- El cierre de caja por turno filtra por estado, turno y rango de fechas.
CREATE INDEX idx_sales_status_shift_operation_date
    ON sales (status, shift, operation_date);
