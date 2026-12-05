-- ============================================================================
-- J M J Welding Works — Set Official Workshop Phone Number (V8)
-- ============================================================================

UPDATE workshop_settings
SET phone_number = '9379671231',
    whatsapp_number = CASE
        WHEN whatsapp_number IS NULL OR whatsapp_number = '' OR whatsapp_number LIKE '[%' THEN '9379671231'
        ELSE whatsapp_number
    END,
    updated_at = NOW()
WHERE phone_number IS NULL OR phone_number = '' OR phone_number LIKE '[%';
