-- ============================================================================
-- J M J Welding Works — MVP PostgreSQL Schema (V1)
-- Zero-cost production-ready relational design for Customer, Owner, Worker
-- ============================================================================

-- 1. ROLES & USERS
CREATE TABLE roles (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(30) NOT NULL UNIQUE, -- ROLE_CUSTOMER, ROLE_OWNER, ROLE_WORKER
    description VARCHAR(150)
);

CREATE TABLE users (
    id                 BIGSERIAL PRIMARY KEY,
    full_name          VARCHAR(120) NOT NULL,
    mobile_number      VARCHAR(20) NOT NULL UNIQUE,
    email              VARCHAR(150) UNIQUE,
    password_hash      VARCHAR(255) NOT NULL,
    preferred_language VARCHAR(10) NOT NULL DEFAULT 'en', -- 'en' or 'kn'
    profile_image_url  TEXT,
    is_active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at         TIMESTAMPTZ
);

CREATE TABLE user_roles (
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    PRIMARY KEY (user_id, role_id)
);

-- 2. PROFILES & ADDRESSES
CREATE TABLE customer_profiles (
    id                BIGSERIAL PRIMARY KEY,
    user_id           BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    default_city      VARCHAR(100),
    default_pin_code  VARCHAR(15),
    notes             TEXT,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE worker_profiles (
    id           BIGSERIAL PRIMARY KEY,
    user_id      BIGINT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    job_role     VARCHAR(60) NOT NULL, -- Welder, Fabricator, Grinder, Painter, Installer, Helper, Supervisor
    skills       TEXT,
    joining_date DATE,
    is_available BOOLEAN NOT NULL DEFAULT TRUE,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE addresses (
    id            BIGSERIAL PRIMARY KEY,
    user_id       BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label         VARCHAR(50) NOT NULL DEFAULT 'Home', -- Home, Site, Office
    address_line1 VARCHAR(200) NOT NULL,
    address_line2 VARCHAR(200),
    landmark      VARCHAR(150),
    city          VARCHAR(100) NOT NULL DEFAULT 'Sira',
    district      VARCHAR(100) NOT NULL DEFAULT 'Tumkur',
    state         VARCHAR(100) NOT NULL DEFAULT 'Karnataka',
    pin_code      VARCHAR(15),
    latitude      DECIMAL(10,7),
    longitude     DECIMAL(10,7),
    is_default    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at    TIMESTAMPTZ
);

-- 3. PRODUCT CATALOGUE & MATERIALS
CREATE TABLE product_categories (
    id            BIGSERIAL PRIMARY KEY,
    name          VARCHAR(100) NOT NULL UNIQUE,
    name_kn       VARCHAR(120),
    slug          VARCHAR(120) NOT NULL UNIQUE,
    description   TEXT,
    icon_url      TEXT,
    display_order INT NOT NULL DEFAULT 0,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE materials (
    id                    BIGSERIAL PRIMARY KEY,
    code                  VARCHAR(30) NOT NULL UNIQUE, -- MS, SS_304, SS_316
    name                  VARCHAR(100) NOT NULL,
    grade                 VARCHAR(60),
    description           TEXT,
    typical_applications  TEXT,
    corrosion_notes       TEXT,
    finishing_options     JSONB DEFAULT '[]'::jsonb,
    is_active             BOOLEAN NOT NULL DEFAULT TRUE,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
    id                    BIGSERIAL PRIMARY KEY,
    category_id           BIGINT NOT NULL REFERENCES product_categories(id),
    name                  VARCHAR(150) NOT NULL,
    name_kn               VARCHAR(180),
    slug                  VARCHAR(180) NOT NULL UNIQUE,
    description           TEXT,
    dimension_guidance    VARCHAR(200),
    customization_options JSONB DEFAULT '{}'::jsonb,
    finishing_options     JSONB DEFAULT '[]'::jsonb,
    is_featured           BOOLEAN NOT NULL DEFAULT FALSE,
    is_visible            BOOLEAN NOT NULL DEFAULT TRUE,
    created_by            BIGINT REFERENCES users(id),
    updated_by            BIGINT REFERENCES users(id),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at            TIMESTAMPTZ
);

CREATE TABLE product_images (
    id            BIGSERIAL PRIMARY KEY,
    product_id    BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    image_url     TEXT NOT NULL,
    public_id     VARCHAR(255), -- Cloudinary public_id for cleanup
    caption       VARCHAR(200),
    is_primary    BOOLEAN NOT NULL DEFAULT FALSE,
    display_order INT NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE product_materials (
    product_id  BIGINT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    material_id BIGINT NOT NULL REFERENCES materials(id) ON DELETE CASCADE,
    PRIMARY KEY (product_id, material_id)
);

-- 4. DESIGN INSPIRATION GALLERY & COMPLETED PROJECTS
CREATE TABLE designs (
    id                    BIGSERIAL PRIMARY KEY,
    category_id           BIGINT NOT NULL REFERENCES product_categories(id),
    material_id           BIGINT REFERENCES materials(id),
    title                 VARCHAR(150) NOT NULL,
    description           TEXT,
    design_style          VARCHAR(80), -- Modern, Traditional, Minimalist, Heavy-Duty
    approximate_size      VARCHAR(100),
    location_area         VARCHAR(120), -- Privacy-safe area (e.g., Sira, Tumkur)
    completion_date       DATE,
    is_completed_project  BOOLEAN NOT NULL DEFAULT FALSE,
    customer_consent      BOOLEAN NOT NULL DEFAULT FALSE,
    is_featured           BOOLEAN NOT NULL DEFAULT FALSE,
    is_published          BOOLEAN NOT NULL DEFAULT TRUE,
    created_by            BIGINT REFERENCES users(id),
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at            TIMESTAMPTZ
);

CREATE TABLE design_images (
    id            BIGSERIAL PRIMARY KEY,
    design_id     BIGINT NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
    image_url     TEXT NOT NULL,
    public_id     VARCHAR(255),
    display_order INT NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. CUSTOM FABRICATION ENQUIRIES
CREATE TABLE enquiries (
    id                        BIGSERIAL PRIMARY KEY,
    enquiry_number            VARCHAR(40) NOT NULL UNIQUE, -- e.g. JMJ-ENQ-2026-0001
    customer_id               BIGINT NOT NULL REFERENCES users(id),
    product_id                BIGINT REFERENCES products(id),
    reference_design_id       BIGINT REFERENCES designs(id),
    category_id               BIGINT REFERENCES product_categories(id),
    material_id               BIGINT REFERENCES materials(id),
    title                     VARCHAR(180) NOT NULL,
    dimensions                JSONB DEFAULT '{}'::jsonb, -- {width, height, unit, thickness}
    quantity                  INT NOT NULL DEFAULT 1,
    finishing_preference      VARCHAR(100),
    installation_required     BOOLEAN NOT NULL DEFAULT TRUE,
    site_measurement_required BOOLEAN NOT NULL DEFAULT FALSE,
    site_address_id           BIGINT REFERENCES addresses(id),
    site_address_text         TEXT,
    preferred_contact_time    VARCHAR(80),
    customer_notes            TEXT,
    internal_owner_notes      TEXT,
    status                    VARCHAR(40) NOT NULL DEFAULT 'NEW',
        -- DRAFT, NEW, REVIEWING, SITE_MEASUREMENT_PENDING, MEASUREMENT_COMPLETED,
        -- QUOTATION_SENT, APPROVED, REJECTED, CLOSED
    created_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at                TIMESTAMPTZ
);

CREATE TABLE enquiry_attachments (
    id           BIGSERIAL PRIMARY KEY,
    enquiry_id   BIGINT NOT NULL REFERENCES enquiries(id) ON DELETE CASCADE,
    file_url     TEXT NOT NULL,
    public_id    VARCHAR(255),
    file_type    VARCHAR(30) NOT NULL DEFAULT 'IMAGE', -- IMAGE, DRAWING, VIDEO
    uploaded_by  BIGINT REFERENCES users(id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. QUOTATIONS & IMMUTABLE REVISIONS
CREATE TABLE quotations (
    id                  BIGSERIAL PRIMARY KEY,
    quotation_number    VARCHAR(40) NOT NULL UNIQUE, -- e.g. JMJ-QT-2026-0001
    enquiry_id          BIGINT NOT NULL REFERENCES enquiries(id),
    customer_id         BIGINT NOT NULL REFERENCES users(id),
    version_number      INT NOT NULL DEFAULT 1,
    pricing_basis       VARCHAR(30) DEFAULT 'LUMP_SUM', -- PER_KG, PER_SQFT, LUMP_SUM
    subtotal_amount     DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    discount_amount     DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    tax_amount          DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    total_amount        DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    valid_until         DATE,
    terms_and_conditions TEXT,
    status              VARCHAR(40) NOT NULL DEFAULT 'DRAFT',
        -- DRAFT, SENT, MODIFICATION_REQUESTED, REVISED, ACCEPTED, REJECTED, EXPIRED
    is_locked           BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE once accepted; never overwrite
    accepted_at         TIMESTAMPTZ,
    created_by          BIGINT REFERENCES users(id),
    updated_by          BIGINT REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE quotation_items (
    id            BIGSERIAL PRIMARY KEY,
    quotation_id  BIGINT NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
    item_type     VARCHAR(40) NOT NULL, -- MATERIAL, LABOUR, FINISHING, TRANSPORT, INSTALLATION, CUSTOM
    description   VARCHAR(255) NOT NULL,
    quantity      DECIMAL(10,2) NOT NULL DEFAULT 1.00,
    unit          VARCHAR(30) DEFAULT 'JOB', -- KG, SQFT, FT, PIECE, JOB
    unit_rate     DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    line_total    DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    display_order INT NOT NULL DEFAULT 0
);

CREATE TABLE quotation_revisions (
    id               BIGSERIAL PRIMARY KEY,
    quotation_id     BIGINT NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
    version_number   INT NOT NULL,
    snapshot_payload JSONB NOT NULL, -- Full immutable JSON copy of quotation + items
    change_summary   TEXT,
    created_by       BIGINT REFERENCES users(id),
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (quotation_id, version_number)
);

-- 7. ORDERS, TIMELINE & WORKER EXECUTION
CREATE TABLE orders (
    id                      BIGSERIAL PRIMARY KEY,
    order_number            VARCHAR(40) NOT NULL UNIQUE, -- e.g. JMJ-ORD-2026-0001
    quotation_id            BIGINT NOT NULL UNIQUE REFERENCES quotations(id),
    enquiry_id              BIGINT NOT NULL REFERENCES enquiries(id),
    customer_id             BIGINT NOT NULL REFERENCES users(id),
    approved_specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
    total_amount            DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    paid_amount             DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    status                  VARCHAR(50) NOT NULL DEFAULT 'QUOTATION_ACCEPTED',
        -- QUOTATION_ACCEPTED, ADVANCE_RECEIVED, MATERIAL_PROCUREMENT,
        -- FABRICATION_STARTED, FABRICATION_IN_PROGRESS, FINISHING_AND_PAINTING,
        -- READY_FOR_DELIVERY, INSTALLATION_IN_PROGRESS, COMPLETED, CANCELLED
    estimated_completion    DATE,
    actual_completion       DATE,
    internal_owner_notes    TEXT,
    created_by              BIGINT REFERENCES users(id),
    updated_by              BIGINT REFERENCES users(id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_status_history (
    id              BIGSERIAL PRIMARY KEY,
    order_id        BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    from_status     VARCHAR(50),
    to_status       VARCHAR(50) NOT NULL,
    customer_note   TEXT, -- Visible to customer
    internal_note   TEXT, -- Visible only to owner
    changed_by      BIGINT REFERENCES users(id),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE project_tasks (
    id                  BIGSERIAL PRIMARY KEY,
    order_id            BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    assigned_worker_id  BIGINT REFERENCES users(id),
    title               VARCHAR(160) NOT NULL,
    owner_instructions  TEXT,
    status              VARCHAR(40) NOT NULL DEFAULT 'ASSIGNED',
        -- ASSIGNED, IN_PROGRESS, PENDING_OWNER_APPROVAL, APPROVED, ISSUE_REPORTED
    due_date            DATE,
    started_at          TIMESTAMPTZ,
    completed_at        TIMESTAMPTZ,
    created_by          BIGINT REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE project_updates (
    id                  BIGSERIAL PRIMARY KEY,
    order_id            BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    task_id             BIGINT REFERENCES project_tasks(id) ON DELETE SET NULL,
    updated_by          BIGINT NOT NULL REFERENCES users(id),
    update_type         VARCHAR(40) NOT NULL DEFAULT 'PROGRESS', -- PROGRESS, PHOTO, MATERIAL_SHORTAGE, ISSUE, CLARIFICATION
    message             TEXT,
    photo_url           TEXT,
    public_id           VARCHAR(255),
    visible_to_customer BOOLEAN NOT NULL DEFAULT FALSE, -- Owner approves before exposing to customer
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. NOTIFICATIONS & WORKSHOP SETTINGS
CREATE TABLE notifications (
    id             BIGSERIAL PRIMARY KEY,
    user_id        BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title          VARCHAR(150) NOT NULL,
    body           TEXT NOT NULL,
    reference_type VARCHAR(40), -- ENQUIRY, QUOTATION, ORDER, TASK
    reference_id   BIGINT,
    is_read        BOOLEAN NOT NULL DEFAULT FALSE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE workshop_settings (
    id                  BIGSERIAL PRIMARY KEY,
    workshop_name       VARCHAR(150) NOT NULL,
    owner_name          VARCHAR(120) NOT NULL,
    tagline             VARCHAR(200),
    about_text          TEXT,
    experience_years    INT,
    address_line        TEXT NOT NULL,
    city                VARCHAR(100) NOT NULL,
    district            VARCHAR(100) NOT NULL,
    state               VARCHAR(100) NOT NULL,
    country             VARCHAR(80) NOT NULL DEFAULT 'India',
    phone_number        VARCHAR(30),
    whatsapp_number     VARCHAR(30),
    google_maps_url     TEXT,
    working_hours       VARCHAR(150),
    specialities        JSONB DEFAULT '[]'::jsonb,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES FOR FAST QUERIES
CREATE INDEX idx_users_mobile ON users(mobile_number);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_designs_category ON designs(category_id);
CREATE INDEX idx_enquiries_customer ON enquiries(customer_id);
CREATE INDEX idx_enquiries_status ON enquiries(status);
CREATE INDEX idx_quotations_enquiry ON quotations(enquiry_id);
CREATE INDEX idx_orders_customer ON orders(customer_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_tasks_worker ON project_tasks(assigned_worker_id);
CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read);
