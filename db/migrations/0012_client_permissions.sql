
UPDATE roles r
SET permissions = (
  SELECT COALESCE(jsonb_agg(DISTINCT value ORDER BY value), '[]'::jsonb)
  FROM jsonb_array_elements_text(r.permissions || '["client.assign", "client.scope.all"]'::jsonb) AS value
)
WHERE r.code = 'super_admin';

UPDATE roles r
SET permissions = (
  SELECT COALESCE(jsonb_agg(DISTINCT value ORDER BY value), '[]'::jsonb)
  FROM jsonb_array_elements_text(r.permissions || '["client.scope.all"]'::jsonb) AS value
)
WHERE r.code IN ('director_partner', 'tax_manager', 'auditor');

UPDATE roles r
SET permissions = (
  SELECT COALESCE(jsonb_agg(DISTINCT value ORDER BY value), '[]'::jsonb)
  FROM jsonb_array_elements_text(r.permissions || '["client.assign"]'::jsonb) AS value
)
WHERE r.code = 'tax_manager';
