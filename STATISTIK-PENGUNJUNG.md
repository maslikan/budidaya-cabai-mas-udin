# Statistik persebaran pengunjung

Berkas tambahan untuk website GitHub Pages. Integrasi tidak mengubah fitur panduan, kalender, toko, pencarian, atau cuaca.

## Isi
- `statistik.js`: pencatatan wilayah setelah pengunjung menyetujui pemberitahuan.
- `statistik-config.js`: konfigurasi URL dan anon/public key Supabase.
- `statistik.html`: dashboard admin dengan peta OpenStreetMap.
- `supabase-schema.sql`: tabel dan kebijakan Row Level Security (RLS).

## Aktivasi
1. Buat proyek di https://supabase.com/ lalu buka SQL Editor.
2. Jalankan seluruh isi `supabase-schema.sql`.
3. Di Supabase Project Settings > API, salin Project URL dan anon/public key.
4. Isi `statistik-config.js`. Jangan gunakan service_role key di browser.
5. Buat akun admin melalui Authentication > Users.
6. Beri user admin app_metadata.role = admin melalui Supabase Dashboard/administrasi tepercaya (jangan dari browser publik). Contoh SQL setelah mengganti email:
   `update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data,'{}'::jsonb) || '{"role":"admin"}'::jsonb where email='EMAIL_ADMIN';`
7. Buka `/statistik.html` dan masuk dengan akun tersebut.

## Privasi
- IP mentah tidak dimasukkan ke tabel. Layanan IP geolocation pihak ketiga menerima permintaan untuk memperkirakan kota/daerah.
- Lokasi GPS hanya diminta setelah pengguna menekan tombol opsional dan menyetujui dialog izin browser. Untuk GPS, koordinat disimpan hingga 7 angka desimal dan disertai estimasi akurasi perangkat dalam meter. Koordinat IP tetap dibulatkan ke 2 angka desimal. GPS hanya dikirim setelah pengunjung menekan tombol opsional dan menyetujui izin browser. Koordinat presisi hanya dapat dibaca admin melalui RLS.
- Pengunjung harus menyetujui pemberitahuan statistik sebelum pencatatan IP.
- RLS mengizinkan anon hanya INSERT. Hanya user dengan app_metadata.role=admin dapat SELECT.
- Data yang dicatat adalah page views, bukan unique visitors. Pengunjung dapat memilih tidak ikut.

## Catatan operasional
Sistem memerlukan Supabase aktif dan konfigurasi valid. Tanpa itu, website tetap berjalan normal dan pencatatan statistik dinonaktifkan. Public anon key memang ditampilkan di frontend; keamanan pembacaan data bergantung pada RLS. Tambahkan rate limiting/anti-bot server-side jika statistik menjadi target spam.
