
CREATE TABLE IF NOT EXISTS companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE RESTRICT,
  company_code text NOT NULL,
  legal_name text NOT NULL,
  npwp text,
  pkp_status text NOT NULL DEFAULT 'non_pkp',
  address text NOT NULL,
  contact_person text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL,
  tax_office text NOT NULL,
  business_type text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS companies_client_code_idx ON companies (client_id, company_code);

ALTER TABLE companies
  ADD CONSTRAINT companies_status_check CHECK (status IN ('active', 'archived'));

ALTER TABLE companies
  ADD CONSTRAINT companies_pkp_status_check CHECK (pkp_status IN ('pkp', 'non_pkp'));

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_companies_updated_at
BEFORE UPDATE ON companies
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS companies_client_id_idx ON companies (client_id);

CREATE INDEX IF NOT EXISTS companies_npwp_idx ON companies (npwp);
