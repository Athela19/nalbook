
ALTER TABLE roles
  ADD COLUMN IF NOT EXISTS permissions jsonb NOT NULL DEFAULT '[]'::jsonb;

UPDATE roles r
SET permissions = COALESCE(
  (
    SELECT jsonb_agg(p.code ORDER BY p.code)
    FROM role_permissions rp
    JOIN permissions p ON p.id = rp.permission_id
    WHERE rp.role_id = r.id
  ),
  '[]'::jsonb
);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS role_id uuid;

UPDATE users u
SET role_id = picked.role_id
FROM (
  SELECT DISTINCT ON (ur.user_id)
    ur.user_id,
    ur.role_id
  FROM user_roles ur
  JOIN roles r ON r.id = ur.role_id
  ORDER BY
    ur.user_id,
    CASE r.code
      WHEN 'super_admin' THEN 0
      WHEN 'director_partner' THEN 1
      WHEN 'tax_manager' THEN 2
      ELSE 3
    END,
    r.code
) picked
WHERE u.id = picked.user_id;

ALTER TABLE users
  ADD CONSTRAINT users_role_id_fkey
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS users_role_idx ON users (role_id);
CREATE INDEX IF NOT EXISTS roles_permissions_gin ON roles USING gin (permissions);

ALTER TABLE roles DROP CONSTRAINT IF EXISTS roles_organization_code_unique;
ALTER TABLE roles DROP COLUMN IF EXISTS organization_id;
ALTER TABLE roles ADD CONSTRAINT roles_code_unique UNIQUE (code);

DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS permissions;
DROP TABLE IF EXISTS user_roles;
