-- ============================================================================
-- J M J Welding Works — Worker Batches (Teams of 4-5 workers) (V4)
-- ============================================================================

CREATE TABLE worker_batches (
    id             BIGSERIAL PRIMARY KEY,
    batch_code     VARCHAR(30) NOT NULL UNIQUE,
    name           VARCHAR(100) NOT NULL UNIQUE,
    speciality     VARCHAR(140),
    lead_worker_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    is_active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE worker_batch_members (
    id        BIGSERIAL PRIMARY KEY,
    batch_id  BIGINT NOT NULL REFERENCES worker_batches(id) ON DELETE CASCADE,
    worker_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (batch_id, worker_id)
);

ALTER TABLE project_tasks
    ADD COLUMN assigned_batch_id BIGINT REFERENCES worker_batches(id) ON DELETE SET NULL;

CREATE INDEX idx_batch_members_worker ON worker_batch_members(worker_id);
CREATE INDEX idx_tasks_batch ON project_tasks(assigned_batch_id);
