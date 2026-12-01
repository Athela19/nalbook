# UI Requirements

Setiap UI harus menampilkan tiga status: loading, empty, dan error yang ramah pengguna. Loading menampilkan indikator yang jelas saat proses sedang berjalan. Empty menampilkan pesan yang jelas ketika tidak ada data, dengan opsi untuk menambah data. Error menampilkan pesan yang jelas tentang apa yang terjadi, kode error (jika relevan), dan opsi retry atau hubungi dukungan.

## UI Status Requirements

- **Loading**: Indikator visual (spinner, skeleton, atau progress bar) yang menunjukkan proses sedang berjalan.
- **Empty**: Pesan yang jelas seperti "Belum ada data" atau "Tidak ada item yang cocok" dengan opsi untuk menambah data atau kembali ke halaman sebelumnya.
- **Error**: Pesan yang jelas seperti "Gagal memuat data" atau "Koneksi ke server gagal", dengan kode error (jika ada) dan opsi untuk retry atau hubungi dukungan.

## Contoh Implementasi

```tsx
// Contoh komponen UI
const UserList = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [empty, setEmpty] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const data = await api.getUsers();
        setUsers(data);
        setEmpty(data.length === 0);
      } catch (err) {
        setError(err.message || "Terjadi kesalahan");
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  if (loading) return <Spinner />;
  if (error) return <ErrorMessage message={error} retry={false} />;
  if (empty) return <EmptyMessage onRetry={() => setEmpty(false)} />;
  
  return (
    <ul>
      {users.map(user => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
};
```

## Keterangan

- Loading: gunakan `Spinner`, `Skeleton`, atau `Progress` yang konsisten dengan desain sistem.
- Empty: gunakan teks yang jelas dan ikon yang relevan, hindari "No data" yang ambigu.
- Error: sertakan kode error (jika ada), pesan yang mudah dipahami, dan tombol "Retry" atau "Hubungi Dukungan".

## Halaman tidak ditemukan (404)

Halaman 404 memakai `app/not-found.tsx` dan tampil untuk alamat yang tidak cocok dengan rute mana pun.

- Latar `bg-zinc-50`, konten terpusat langsung di halaman tanpa `Card`, dengan lebar maksimal `max-w-md`.
- Menampilkan logo nalbook, kode `404`, ikon, judul "Halaman tidak ditemukan", dan penjelasan singkat yang memberi tahu langkah berikutnya.
- Aksi utama berupa tautan "Kembali ke beranda" menuju `/` (root akan mengarahkan sesuai status sesi).
- Teks bantuan di bawah halaman mengarahkan user menghubungi admin melalui tautan WhatsApp (`NEXT_PUBLIC_WHATSAPP_NUMBER`) bila masih terkendala. Jika variabel belum diisi, teks tetap tampil tanpa tautan.

## Komponen dasar bersama

Semua halaman memakai komponen yang sama agar tampilan konsisten.

| Komponen | Path | Kegunaan |
| --- | --- | --- |
| `Card` | `components/ui/card.tsx` | Wadah konten dengan border, latar putih, dan bayangan |
| `Input` | `components/form/input.tsx` | Label, input, hint, dan pesan error |
| `Button` | `components/ui/button.tsx` | Aksi utama (`primary`) dan sekunder (`secondary`) |
| `Alert` | `components/ui/alert.tsx` | Pesan error, sukses, informasi, dan toast kanan bawah |
| `AppShell` | `components/layout/appshel.tsx` | Kerangka aplikasi utama (AppShell) area internal |
| `Navbar` | `components/layout/navbar.tsx` | Bilah navigasi atas (header) dengan profil dan aksi keluar |
| `Sidebar` | `components/layout/sidebar.tsx` | Bilah navigasi samping kiri dengan menu modul nalbook |

Aturan: jangan menulis ulang kelas Tailwind untuk card, input, tombol, atau alert di halaman. Tambahkan varian di komponen bila dibutuhkan.

## Notifikasi (toast)

Semua respons aksi UI (error, sukses, dan informasi) tampil sebagai toast di kanan bawah memakai `Alert` dari `components/ui/alert.tsx`.

- Posisi tetap di kanan bawah, lebar maksimal 24rem, dan menumpuk ke atas bila ada beberapa pesan.
- Setiap toast dilengkapi ikon di samping teks, judul heading (Kesalahan, Berhasil, Informasi) sesuai jenis/tone, serta tombol tutup (×) untuk menghapus toast secara manual.
- Durasi 6 detik dan dapat ditutup manual lewat tombol tutup notifikasi.
- Warna: error merah, sukses hijau, informasi biru.
- Form memakai `noValidate` agar pesan validasi tampil konsisten sebagai toast dari server.

## Referensi

- **Loading**: https://www.w3.org/TR/spinners/
- **Empty State**: https://www.uidesign.cc/empty-state-pattern/
- **Error Handling**: https://www.uidesign.cc/error-handling-pattern/