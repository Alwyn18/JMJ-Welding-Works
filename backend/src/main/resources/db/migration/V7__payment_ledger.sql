-- ============================================================================
-- J M J Welding Works — Payment Ledger & UPI Settings (V7)
-- ============================================================================

ALTER TABLE workshop_settings
    ADD COLUMN IF NOT EXISTS upi_id VARCHAR(120),
    ADD COLUMN IF NOT EXISTS upi_display_name VARCHAR(120);

UPDATE workshop_settings
SET upi_id = COALESCE(upi_id, 'jmjweldingworks@oksbi'),
    upi_display_name = COALESCE(upi_display_name, 'J M J Welding Works')
WHERE upi_id IS NULL OR upi_display_name IS NULL;

CREATE TABLE order_payments (
    id                    BIGSERIAL PRIMARY KEY,
    receipt_number        VARCHAR(40) NOT NULL UNIQUE,
    order_id              BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    customer_id           BIGINT NOT NULL REFERENCES users(id),
    amount                DECIMAL(12,2) NOT NULL,
    payment_mode          VARCHAR(30) NOT NULL DEFAULT 'CASH',
    payment_platform      VARCHAR(40) NOT NULL DEFAULT 'CASH_COUNTER',
    transaction_reference VARCHAR(120),
    status                VARCHAR(40) NOT NULL DEFAULT 'CONFIRMED',
    balance_after         DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    notes                 TEXT,
    recorded_by_user_id   BIGINT REFERENCES users(id),
    verified_by_user_id   BIGINT REFERENCES users(id),
    paid_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    verified_at           TIMESTAMPTZ,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_order_payments_order ON order_payments(order_id, paid_at DESC);
CREATE INDEX idx_order_payments_customer ON order_payments(customer_id, paid_at DESC);
CREATE INDEX idx_order_payments_status ON order_payments(status);

-- Backfill any existing pre-V7 paid orders so their ledger starts consistent
INSERT INTO order_payments (
    receipt_number,
    order_id,
    customer_id,
    amount,
    payment_mode,
    payment_platform,
    transaction_reference,
    status,
    balance_after,
    notes,
    recorded_by_user_id,
    verified_by_user_id,
    paid_at,
    verified_at
)
SELECT
    'JMJ-RCP-' || LPAD(o.id::text, 6, '0'),
    o.id,
    o.customer_id,
    o.paid_amount,
    'CASH',
    'CASH_COUNTER',
    'OPENING-LEDGER-' || o.id,
    'CONFIRMED',
    GREATEST(o.total_amount - o.paid_amount, 0.00),
    'Recorded prior to ledger upgrade',
    COALESCE(o.updated_by, o.created_by),
    COALESCE(o.updated_by, o.created_by),
    o.updated_at,
    o.updated_at
FROM orders o
WHERE o.paid_amount > 0
  AND NOT EXISTS (SELECT 1 FROM order_payments op WHERE op.order_id = o.id);
