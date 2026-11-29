# Direktori Cafe Yogyakarta

Frontend statis (GitHub Pages) yang menampilkan data cafe dari Google Sheets
via Google Apps Script API.

## Cara deploy

1. Ganti `API_URL` di `app.js` dengan URL Web App Apps Script kamu.
2. Push ke GitHub.
3. Settings → Pages → Branch: `main`, folder: `/ (root)` → Save.
4. Buka `https://USERNAME.github.io/REPO/`.

## Fitur
- Hanya menampilkan tempat yang punya nomor HP
- Pencarian live
- Download CSV (sesuai hasil pencarian)
- Input URL Google Maps + Salin + Reset