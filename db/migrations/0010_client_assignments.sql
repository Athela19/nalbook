
CREATE TABLE IF NOT EXISTS client_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  access_scope jsonb DEFAULT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS client_assignments_client_user_idx ON client_assignments (client_id, user_id);

CREATE TRIGGER trigger_client_assignments_updated_at
BEFORE UPDATE ON client_assignments
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS client_assignments_user_idx ON client_assignments (user_id);

CREATE INDEX IF NOT EXISTS client_assignments_client_idx ON client_assignments (client_id);
