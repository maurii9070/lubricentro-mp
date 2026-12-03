ALTER TABLE sales
    ADD COLUMN surcharge_amount NUMERIC(10, 2) NOT NULL DEFAULT 0;

ALTER TABLE sales
    ADD CONSTRAINT chk_sales_surcharge_amount CHECK (surcharge_amount >= 0);

ALTER TABLE sale_payments
    ADD COLUMN installments INTEGER;

ALTER TABLE sale_payments
    ADD CONSTRAINT chk_sale_payments_installments
    CHECK (installments IS NULL OR installments IN (1, 3));
