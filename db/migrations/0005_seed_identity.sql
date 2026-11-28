-- 0005_seed_identity.sql
-- Seed idempotent: organisasi, role, permission, dan akun admin awal.

INSERT INTO organizations (id, name, code)
VALUES ('7c0ab849-df3f-4f8f-bf0c-ea3a365209b3', 'nalbook', 'nalbook')
ON CONFLICT DO NOTHING;

INSERT INTO roles (organization_id, code, name)
SELECT o.id, v.code, v.name
FROM organizations o
CROSS JOIN (VALUES
  ('super_admin', 'Super Admin'),
  ('director_partner', 'Director / Partner'),
  ('tax_manager', 'Tax Manager'),
  ('tax_consultant', 'Tax Consultant'),
  ('accounting_staff', 'Accounting Staff'),
  ('reviewer', 'Reviewer'),
  ('finance_staff', 'Finance Staff'),
  ('auditor', 'Auditor')
) AS v(code, name)
WHERE o.code = 'nalbook'
ON CONFLICT DO NOTHING;

INSERT INTO permissions (code, description)
VALUES
  ('auth.me', 'Melihat profil sendiri'),
  ('auth.logout', 'Keluar dari sesi'),
  ('user.manage', 'Mengelola pengguna'),
  ('role.manage', 'Mengelola peran dan izin'),
  ('audit.read', 'Melihat audit log'),
  ('client.read', 'Melihat klien'),
  ('client.write', 'Mengelola klien'),
  ('engagement.read', 'Melihat engagement'),
  ('engagement.write', 'Mengelola engagement'),
  ('accounting.read', 'Melihat pembukuan'),
  ('accounting.write', 'Mengelola pembukuan'),
  ('tax.read', 'Melihat data pajak'),
  ('tax.write', 'Mengelola data pajak'),
  ('tax.approve', 'Menyetujui data pajak'),
  ('report.read', 'Melihat laporan'),
  ('report.approve', 'Menyetujui laporan'),
  ('document.read', 'Melihat dokumen'),
  ('document.write', 'Mengelola dokumen')
ON CONFLICT (code) DO NOTHING;

-- Admin awal. Password: Admin#12345! (wajib diganti sebelum production).
INSERT INTO users (
  id, organization_id, name, email, password_hash, user_type, status,
  mfa_enabled, must_change_password
)
SELECT
  '05ac3d09-244d-4a94-9b74-6036df235bf2',
  o.id,
  'Super Admin',
  'admin@nalbook.local',
  '$argon2id$v=19$m=19456,t=2,p=1$JcuqOljZhJveiRHMQbzTsA$vv8W2gFr9gixnVR4+yBWso0q6FyimBJ+JrzY+jNz83g',
  'internal',
  'active',
  false,
  true
FROM organizations o
WHERE o.code = 'nalbook'
ON CONFLICT DO NOTHING;

INSERT INTO user_roles (user_id, role_id)
SELECT u.id, r.id
FROM users u
JOIN organizations o ON o.id = u.organization_id AND o.code = 'nalbook'
JOIN roles r ON r.organization_id = o.id AND r.code = 'super_admin'
WHERE lower(u.email) = 'admin@nalbook.local'
ON CONFLICT DO NOTHING;

-- Super Admin mendapat seluruh permission.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN organizations o ON o.id = r.organization_id AND o.code = 'nalbook'
CROSS JOIN permissions p
WHERE r.code = 'super_admin'
ON CONFLICT DO NOTHING;

-- Permission dasar untuk role lain.
WITH mapping(role_code, permission_code) AS (VALUES
  ('director_partner', 'auth.me'),
  ('director_partner', 'auth.logout'),
  ('director_partner', 'audit.read'),
  ('director_partner', 'client.read'),
  ('director_partner', 'engagement.read'),
  ('director_partner', 'accounting.read'),
  ('director_partner', 'tax.read'),
  ('director_partner', 'tax.approve'),
  ('director_partner', 'report.read'),
  ('director_partner', 'report.approve'),
  ('director_partner', 'document.read'),
  ('tax_manager', 'auth.me'),
  ('tax_manager', 'auth.logout'),
  ('tax_manager', 'client.read'),
  ('tax_manager', 'client.write'),
  ('tax_manager', 'engagement.read'),
  ('tax_manager', 'engagement.write'),
  ('tax_manager', 'accounting.read'),
  ('tax_manager', 'tax.read'),
  ('tax_manager', 'tax.write'),
  ('tax_manager', 'tax.approve'),
  ('tax_manager', 'report.read'),
  ('tax_manager', 'report.approve'),
  ('tax_manager', 'document.read'),
  ('tax_manager', 'document.write'),
  ('tax_manager', 'audit.read'),
  ('tax_consultant', 'auth.me'),
  ('tax_consultant', 'auth.logout'),
  ('tax_consultant', 'client.read'),
  ('tax_consultant', 'engagement.read'),
  ('tax_consultant', 'accounting.read'),
  ('tax_consultant', 'tax.read'),
  ('tax_consultant', 'tax.write'),
  ('tax_consultant', 'report.read'),
  ('tax_consultant', 'document.read'),
  ('tax_consultant', 'document.write'),
  ('accounting_staff', 'auth.me'),
  ('accounting_staff', 'auth.logout'),
  ('accounting_staff', 'client.read'),
  ('accounting_staff', 'accounting.read'),
  ('accounting_staff', 'accounting.write'),
  ('accounting_staff', 'document.read'),
  ('accounting_staff', 'document.write'),
  ('reviewer', 'auth.me'),
  ('reviewer', 'auth.logout'),
  ('reviewer', 'client.read'),
  ('reviewer', 'accounting.read'),
  ('reviewer', 'tax.read'),
  ('reviewer', 'report.read'),
  ('reviewer', 'document.read'),
  ('finance_staff', 'auth.me'),
  ('finance_staff', 'auth.logout'),
  ('finance_staff', 'client.read'),
  ('finance_staff', 'accounting.read'),
  ('finance_staff', 'tax.read'),
  ('finance_staff', 'report.read'),
  ('auditor', 'auth.me'),
  ('auditor', 'auth.logout'),
  ('auditor', 'audit.read'),
  ('auditor', 'client.read'),
  ('auditor', 'engagement.read'),
  ('auditor', 'accounting.read'),
  ('auditor', 'tax.read'),
  ('auditor', 'report.read'),
  ('auditor', 'document.read')
)
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM mapping m
JOIN roles r ON r.code = m.role_code
JOIN organizations o ON o.id = r.organization_id AND o.code = 'nalbook'
JOIN permissions p ON p.code = m.permission_code
ON CONFLICT DO NOTHING;
