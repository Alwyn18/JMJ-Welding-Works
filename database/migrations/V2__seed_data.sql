-- ============================================================================
-- J M J Welding Works — Initial Seed Data (V2)
-- ============================================================================

INSERT INTO roles (name, description) VALUES
    ('ROLE_CUSTOMER', 'Browse products, submit custom enquiries, accept quotations, and track orders'),
    ('ROLE_OWNER',    'Full administrative control over workshop operations, enquiries, quotations, orders, and workers'),
    ('ROLE_WORKER',   'View assigned fabrication jobs and submit work progress updates');

INSERT INTO workshop_settings (
    workshop_name,
    owner_name,
    tagline,
    about_text,
    address_line,
    city,
    district,
    state,
    country,
    phone_number,
    whatsapp_number,
    working_hours,
    specialities
) VALUES (
    'J M J Welding Works',
    'Aurther Olivera',
    'Explore. Customize. Fabricate. Deliver.',
    'Custom MS and SS welding, metal fabrication, gates, grills, railings, staircases, rolling shutters, and structural sheds.',
    'Old Industrial Estate, Santhepete',
    'Sira',
    'Tumkur',
    'Karnataka',
    'India',
    '[Workshop Phone]',
    '[WhatsApp Number]',
    '[Working Hours]',
    '["MS Main Gates", "Window & Safety Grills", "SS 304/316 Railings", "Rolling Shutters", "Metal Staircases", "Roofing & Structural Sheds", "Custom Fabrication"]'::jsonb
);

INSERT INTO product_categories (name, name_kn, slug, description, display_order) VALUES
    ('Main Gates',  'ಮುಖ್ಯ ಗೇಟ್‌ಗಳು',       'main-gates',  'Sliding, swing, and custom designer main gates', 1),
    ('Grills',      'ಗ್ರಿಲ್‌ಗಳು',            'grills',      'Window grills, balcony safety grills, and compound grills', 2),
    ('Railings',    'ರೇಲಿಂಗ್‌ಗಳು',          'railings',    'Balcony, staircase, and terrace railings in MS and SS', 3),
    ('Doors',       'ಬಾಗಿಲುಗಳು',            'doors',       'Metal safety doors, frames, and security doors', 4),
    ('Shutters',    'ಶಟರ್‌ಗಳು',             'shutters',    'Manual and motorized rolling shutters for shops and garages', 5),
    ('Staircases',  'ಮೆಟ್ಟಿಲುಗಳು',          'staircases',  'Spiral, straight, and structural metal staircases', 6),
    ('Sheds',       'ಶೆಡ್‌ಗಳು',             'sheds',       'Roofing trusses, parking sheds, and industrial fabrication', 7),
    ('Furniture',   'ಪೀಠೋಪಕರಣಗಳು',         'furniture',   'Custom metal tables, storage racks, stands, and frames', 8),
    ('Custom Work', 'ಕಸ್ಟಮ್ ಕೆಲಸಗಳು',       'custom-work', 'Made-to-order fabrication from your drawings or reference photos', 9);

INSERT INTO materials (code, name, grade, description, typical_applications, corrosion_notes, finishing_options) VALUES
    (
        'MS',
        'Mild Steel (MS)',
        'IS 2062 / Commercial Structural',
        'Strong, versatile, and cost-effective carbon steel ideal for heavy-duty fabrication.',
        'Main gates, window grills, rolling shutters, staircases, roofing sheds, and structural frames.',
        'Requires primer and protective paint or powder coating to prevent rust in outdoor conditions.',
        '["Red Oxide Primer + Enamel Paint", "Epoxy Paint", "Powder Coating"]'::jsonb
    ),
    (
        'SS_304',
        'Stainless Steel (SS 304)',
        'Grade 304',
        'Popular architectural stainless steel offering clean appearance and strong everyday corrosion resistance.',
        'Staircase railings, balcony handrails, designer gates, and indoor/semi-outdoor architectural work.',
        'Highly resistant to rust in normal indoor and dry outdoor environments; periodic cleaning preserves shine.',
        '["Mirror Polish", "Matte / Brushed Finish", "Hairline Finish"]'::jsonb
    ),
    (
        'SS_316',
        'Stainless Steel (SS 316)',
        'Grade 316',
        'Marine-grade stainless steel with added molybdenum for superior resistance to harsh weather and moisture.',
        'Premium exterior railings, exposed terrace handrails, and high-moisture or chemical-exposed installations.',
        'Superior corrosion resistance compared to SS 304 in wet or harsh environments; still benefits from routine wiping.',
        '["Mirror Polish", "Brushed Satin Finish"]'::jsonb
    );
