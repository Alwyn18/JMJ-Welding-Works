-- ============================================================================
-- J M J Welding Works — Step 2 Sample Product Catalogue & Design Gallery (V3)
-- ============================================================================

INSERT INTO products (
    category_id, name, name_kn, slug, description, dimension_guidance,
    customization_options, finishing_options, is_featured, is_visible
) VALUES
(
    (SELECT id FROM product_categories WHERE slug = 'main-gates'),
    'Heavy-Duty MS Sliding Main Gate',
    'ಹೆವಿ-ಡ್ಯೂಟಿ ಎಂಎಸ್ ಸ್ಲೈಡಿಂಗ್ ಮುಖ್ಯ ಗೇಟ್',
    'heavy-duty-ms-sliding-main-gate',
    'Custom-fabricated Mild Steel sliding gate with laser/pipe slat patterns, heavy bearing rollers, and lockable latch.',
    'Typical widths: 10 ft – 18 ft | Heights: 5 ft – 7 ft',
    '{"swingOrSlide":["Sliding","Double Swing"],"pipeGauge":["16 Gauge","14 Gauge"],"wicketDoor":true}'::jsonb,
    '["Red Oxide Primer + Enamel Paint","Epoxy Paint","Powder Coating"]'::jsonb,
    TRUE,
    TRUE
),
(
    (SELECT id FROM product_categories WHERE slug = 'grills'),
    'Box-Type Window Safety Grill',
    'ಬಾಕ್ಸ್-ಟೈಪ್ ಕಿಟಕಿ ಸುರಕ್ಷತಾ ಗ್ರಿಲ್',
    'box-type-window-safety-grill',
    'Strong MS square-bar and flat-bar window safety grill engineered for residential security and ventilation.',
    'Custom-built to exact window opening (e.g., 4x4 ft, 5x4 ft, 6x4 ft)',
    '{"barSize":["10mm Square","12mm Square"],"projectionDepth":["4 inch","6 inch","9 inch"]}'::jsonb,
    '["Red Oxide Primer + Enamel Paint","Epoxy Paint"]'::jsonb,
    TRUE,
    TRUE
),
(
    (SELECT id FROM product_categories WHERE slug = 'railings'),
    'SS 304 Glass & Pipe Staircase Railing',
    'ಎಸ್‌ಎಸ್ 304 ಗ್ಲಾಸ್ ಮತ್ತು ಪೈಪ್ ಮೆಟ್ಟಿಲು ರೇಲಿಂಗ್',
    'ss-304-glass-pipe-staircase-railing',
    'Corrosion-resistant Grade 304 stainless steel staircase and balcony railing with optional toughened glass panels.',
    'Standard height: 3 ft – 3.5 ft | Custom running-feet lengths',
    '{"topRail":["2 inch Round","2x1 inch Rectangular"],"glassOption":["Without Glass","10mm Toughened Glass","12mm Toughened Glass"]}'::jsonb,
    '["Mirror Polish","Matte / Brushed Finish","Hairline Finish"]'::jsonb,
    TRUE,
    TRUE
),
(
    (SELECT id FROM product_categories WHERE slug = 'shutters'),
    'Commercial Rolling Shutter (Manual / Motorized)',
    'ವಾಣಿಜ್ಯ ರೋಲಿಂಗ್ ಶಟರ್',
    'commercial-rolling-shutter',
    'Heavy-gauge galvanized / MS interlocking slat rolling shutter for shops, godowns, and garages.',
    'Widths up to 20 ft | Heights up to 14 ft',
    '{"operation":["Manual Pull","Gear Crank","Motorized Remote"],"slatType":["Solid","Perforated","Grill-Type"]}'::jsonb,
    '["Red Oxide Primer + Enamel Paint","Epoxy Paint"]'::jsonb,
    FALSE,
    TRUE
),
(
    (SELECT id FROM product_categories WHERE slug = 'sheds'),
    'MS Truss & Profile Sheet Parking Shed',
    'ಎಂಎಸ್ ಟ್ರಸ್ ಮತ್ತು ಪಾರ್ಕಿಂಗ್ ಶೆಡ್',
    'ms-truss-profile-sheet-parking-shed',
    'Fabricated MS tubular truss frame with color-coated roofing sheets for residential car parking and terrace sheds.',
    'Custom span & pitch calculated per site measurement',
    '{"sheetBrand":["JSW Colouron","Tata Bluescope","Polycarbonate Skylight"],"columnType":["Square Hollow Section","Round Pipe"]}'::jsonb,
    '["Red Oxide Primer + Enamel Paint","Epoxy Paint"]'::jsonb,
    TRUE,
    TRUE
);

INSERT INTO product_materials (product_id, material_id)
SELECT p.id, m.id
FROM products p
JOIN materials m ON (
    (p.slug = 'heavy-duty-ms-sliding-main-gate' AND m.code IN ('MS', 'SS_304')) OR
    (p.slug = 'box-type-window-safety-grill' AND m.code = 'MS') OR
    (p.slug = 'ss-304-glass-pipe-staircase-railing' AND m.code IN ('SS_304', 'SS_316')) OR
    (p.slug = 'commercial-rolling-shutter' AND m.code = 'MS') OR
    (p.slug = 'ms-truss-profile-sheet-parking-shed' AND m.code = 'MS')
);

INSERT INTO designs (
    category_id, material_id, title, description, design_style,
    approximate_size, location_area, completion_date,
    is_completed_project, customer_consent, is_featured, is_published
) VALUES
(
    (SELECT id FROM product_categories WHERE slug = 'main-gates'),
    (SELECT id FROM materials WHERE code = 'MS'),
    'Modern Horizontal Slat Sliding Gate — Sira',
    'Matte charcoal powder-coated MS sliding gate with wooden-finish WPC accent slats and automated track.',
    'Modern',
    '14 ft x 6 ft',
    'Santhepete, Sira',
    '2026-10-15',
    TRUE,
    TRUE,
    TRUE,
    TRUE
),
(
    (SELECT id FROM product_categories WHERE slug = 'railings'),
    (SELECT id FROM materials WHERE code = 'SS_304'),
    'Brushed SS 304 Duplex Staircase Balustrade',
    'Minimalist 4-rod horizontal stainless steel railing with square newel posts and mirror-finish end caps.',
    'Minimalist',
    '42 running ft',
    'Tumkur Road, Sira',
    '2026-11-02',
    TRUE,
    TRUE,
    TRUE,
    TRUE
),
(
    (SELECT id FROM product_categories WHERE slug = 'grills'),
    (SELECT id FROM materials WHERE code = 'MS'),
    'Geometric Diamond Safety Balcony Grill',
    'Heavy-duty MS balcony safety grill with weatherproof epoxy coat and planter support brackets.',
    'Heavy-Duty',
    '12 ft x 4 ft',
    'Sira Town',
    NULL,
    FALSE,
    FALSE,
    FALSE,
    TRUE
);
