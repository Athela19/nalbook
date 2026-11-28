# Database

Migrasi memakai SQL murni dan dijalankan dengan `pg` melalui `scripts/migrate.ts`.

## Perintah

```bash
npm run db:migrate
```

Perintah di atas:

1. Membuat tabel `_migrations` bila belum ada.
2. Menjalankan file `db/migrations/*.sql` secara berurutan.
3. Melewati file yang sudah pernah diterapkan.

Setiap file dijalankan dalam satu transaksi.

## Akun awal

| Field | Nilai |
| --- | --- |
| Email | `admin@nalbook.local` |
| Kata sandi | `Admin#12345!` |
| Role | Super Admin |

Akun ini wajib diganti sebelum production. Fitur ubah kata sandi belum termasuk fase setup ini.

## Environment

`DATABASE_URL` wajib tersedia. Untuk Neon, gunakan connection string dengan `sslmode=require`.

Jangan menyimpan kredensial asli di `.env.example`.
