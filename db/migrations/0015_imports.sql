CREATE TABLE IF NOT EXISTS import_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE RESTRICT,
  import_type text NOT NULL,
  file_name text NOT NULL,
  storage_key text NOT NULL,
  file_hash text NOT NULL,
  status text NOT NULL DEFAULT 'preview',
  total_rows integer NOT NULL DEFAULT 0,
  valid_rows integer NOT NULL DEFAULT 0,
  invalid_rows integer NOT NULL DEFAULT 0,
  error_message text,
  uploaded_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  confirmed_by uuid REFERENCES users(id) ON DELETE SET NULL,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT import_jobs_type_check CHECK (
    import_type IN ('trial_balance', 'profit_loss', 'withholding_slip', 'payment_proof')
  ),
  CONSTRAINT import_jobs_status_check CHECK (
    status IN ('preview', 'confirmed', 'failed')
  ),
  CONSTRAINT import_jobs_counts_check CHECK (
    total_rows >= 0 AND valid_rows >= 0 AND invalid_rows >= 0
  ),
  CONSTRAINT import_jobs_file_unique UNIQUE (organization_id, file_hash)
);

CREATE INDEX IF NOT EXISTS import_jobs_company_idx
  ON import_jobs (company_id, created_at DESC);
CREATE INDEX IF NOT EXISTS import_jobs_status_idx
  ON import_jobs (status);

DROP TRIGGER IF EXISTS import_jobs_set_updated_at ON import_jobs;
CREATE TRIGGER import_jobs_set_updated_at
  BEFORE UPDATE ON import_jobs
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TABLE IF NOT EXISTS import_rows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  import_job_id uuid NOT NULL REFERENCES import_jobs(id) ON DELETE CASCADE,
  row_number integer NOT NULL,
  raw_data jsonb NOT NULL,
  normalized_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  business_key text,
  status text NOT NULL,
  error_message text,
  entity_type text,
  entity_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT import_rows_status_check CHECK (
    status IN ('valid', 'invalid', 'posted', 'skipped')
  ),
  CONSTRAINT import_rows_row_number_check CHECK (row_number > 0)
);

CREATE UNIQUE INDEX IF NOT EXISTS import_rows_job_row_idx
  ON import_rows (import_job_id, row_number);
CREATE UNIQUE INDEX IF NOT EXISTS import_rows_job_business_key_idx
  ON import_rows (import_job_id, business_key)
  WHERE business_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS import_rows_job_status_idx
  ON import_rows (import_job_id, status);
CREATE INDEX IF NOT EXISTS import_rows_business_key_idx
  ON import_rows (business_key)
  WHERE business_key IS NOT NULL;

UPDATE roles r
SET permissions = (
  SELECT COALESCE(jsonb_agg(DISTINCT value ORDER BY value), '[]'::jsonb)
  FROM jsonb_array_elements_text(
    r.permissions || '["import.read", "import.write"]'::jsonb
  ) AS value
)
WHERE r.code IN (
  'super_admin', 'director_partner', 'tax_manager', 'tax_consultant',
  'accounting_staff'
);

UPDATE roles r
SET permissions = (
  SELECT COALESCE(jsonb_agg(DISTINCT value ORDER BY value), '[]'::jsonb)
  FROM jsonb_array_elements_text(r.permissions || '["import.read"]'::jsonb) AS value
)
WHERE r.code IN ('reviewer', 'finance_staff', 'auditor');
