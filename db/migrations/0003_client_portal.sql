-- 0003_client_portal.sql
-- Fondasi klien dan akun portal. Perusahaan, cabang, dan engagement menyusul.

CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE RESTRICT,
  client_code text NOT NULL,
  client_type text NOT NULL,
  name text NOT NULL,
  npwp text,
  nik text,
  address text,
  contact_person text,
  phone text,
  email text,
  status text NOT NULL DEFAULT 'active',
  assigned_consultant_id uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT clients_type_check CHECK (client_type IN ('individual', 'corporate')),
  CONSTRAINT clients_status_check CHECK (status IN ('active', 'archived')),
  CONSTRAINT clients_organization_code_unique UNIQUE (organization_id, client_code)
);

CREATE INDEX IF NOT EXISTS clients_organization_idx ON clients (organization_id);
CREATE INDEX IF NOT EXISTS clients_consultant_idx ON clients (assigned_consultant_id);

CREATE TABLE IF NOT EXISTS client_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_level text NOT NULL DEFAULT 'viewer',
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT client_users_level_check CHECK (access_level IN ('viewer', 'uploader')),
  CONSTRAINT client_users_status_check CHECK (status IN ('active', 'inactive')),
  CONSTRAINT client_users_unique UNIQUE (client_id, user_id)
);

CREATE INDEX IF NOT EXISTS client_users_user_idx ON client_users (user_id);

DROP TRIGGER IF EXISTS clients_set_updated_at ON clients;
CREATE TRIGGER clients_set_updated_at
  BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

DROP TRIGGER IF EXISTS client_users_set_updated_at ON client_users;
CREATE TRIGGER client_users_set_updated_at
  BEFORE UPDATE ON client_users
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
