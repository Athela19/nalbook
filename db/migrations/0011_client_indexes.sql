
CREATE INDEX IF NOT EXISTS clients_organization_status_created_idx
  ON clients (organization_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS clients_client_type_idx
  ON clients (client_type);

CREATE INDEX IF NOT EXISTS clients_lower_name_idx
  ON clients (lower(name));

CREATE INDEX IF NOT EXISTS clients_assigned_consultant_idx
  ON clients (assigned_consultant_id);
