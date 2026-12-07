# Merry Christmas Keepsake & Interactive Tree Studio

Website ucapan Natal mobile-first dengan amplop segel lilin interaktif, kartu surat, galeri foto kenangan, dan studio dekorasi pohon Natal. Dibuat agar mudah dipakai ulang sebagai template oleh siapa saja.

## Cara Pakai Sebagai Template

1. **Edit cepat lewat browser**:
   Klik tombol **Ubah Template** di bagian bawah halaman (atau buka `?edit=1`), ubah nama penerima, nama pengirim, isi surat, dan foto, lalu klik **Salin Link Ucapan** untuk membagikan link khusus (`?gift=...`).

2. **Edit permanen di kode** (`src/config/christmas.config.ts`):
   - Ubah `recipientName`, `senderName`, `letterHeading`, dan `letterParagraphs`.
   - Taruh file foto di folder `public/photos/` lalu isi `src: '/photos/foto-1.jpg'` pada array `photos`.
   - Atur susunan awal `defaultTree` sesuai selera.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

## Build Produksi

```bash
npm run build
```
