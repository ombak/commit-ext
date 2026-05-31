# ComYet — YouTube Comment Manager

> Your channel, your rules. Automatically detect and remove spam, gambling links, hate speech, and toxic comments — powered by AI.

---

## Tentang Project Ini

ComYet adalah browser extension untuk YouTube content creator yang ingin mengelola komentar channel mereka secara efisien. Alih-alih memeriksa komentar satu per satu secara manual, ComYet menggunakan kecerdasan buatan (AI) untuk mendeteksi, mengkategorikan, dan membantu merespons komentar secara otomatis.

**Masalah yang diselesaikan:**
- Komentar spam, judi online (judol), dan ujaran kebencian yang memenuhi kolom komentar
- Sulitnya membalas komentar dalam jumlah besar
- Tidak adanya cara mudah untuk mengorganisir komentar berdasarkan topik atau jenis

**Teknologi yang digunakan:**
- React 19 + Vite — UI extension
- YouTube Data API v3 — mengambil dan mengelola komentar
- Google OAuth 2.0 — autentikasi akun YouTube
- AI API (Anthropic Claude / Google Gemini / OpenAI GPT) — analisis dan moderasi komentar

---

## Cara Install di Browser

### Google Chrome

1. Download atau clone repository ini
2. Jalankan build:
   ```bash
   npm install
   npm run build
   ```
3. Buka Chrome, ketik `chrome://extensions` di address bar
4. Aktifkan **Developer mode** (toggle di pojok kanan atas)
5. Klik **Load unpacked**
6. Pilih folder `dist/` yang ada di dalam folder project ini
7. Extension ComYet akan muncul di toolbar browser

### Arc Browser

Langkah instalasi sama dengan Chrome:

1. Buka Arc, ketik `chrome://extensions` di address bar
2. Aktifkan **Developer mode**
3. Klik **Load unpacked**
4. Pilih folder `dist/`
5. Klik icon ComYet di toolbar untuk membuka popup

> **Catatan:** Arc menggunakan popup mode. Chrome mendukung keduanya (popup dan side panel via menu View).

### Update Setelah Ada Perubahan Kode

Setiap kali ada perubahan, jalankan ulang build lalu klik tombol **reload** (ikon panah melingkar) pada extension di halaman `chrome://extensions`.

---

## Fitur dan Cara Penggunaan

### 1. Login dengan Google

**Kegunaan:** Menghubungkan extension dengan akun YouTube Anda agar bisa mengakses dan mengelola komentar channel.

**Cara menggunakan:**
1. Klik icon ComYet di toolbar browser
2. Klik tombol **Continue with Google**
3. Pilih akun Google yang terhubung dengan channel YouTube Anda
4. Berikan izin akses YouTube yang diminta

> Login akan tetap aktif selama ±1 jam. Setelah itu, Anda akan diminta login ulang.

---

### 2. Dashboard

**Kegunaan:** Menampilkan ringkasan statistik channel YouTube Anda — jumlah subscriber, total video, dan total views.

**Cara menggunakan:**
- Buka tab **Home** di navbar bawah
- Data channel ditampilkan otomatis setelah login
- Klik icon external link di sebelah nama channel untuk membuka channel di YouTube

---

### 3. Comment Manager

**Kegunaan:** Pusat pengelolaan komentar. Di sini Anda bisa melihat, membalas, menghapus, mengkategorikan, dan menganalisis komentar dari semua video.

**Cara menggunakan:**

**Melihat komentar:**
1. Buka tab **Comments**
2. Pilih video dari daftar yang tersedia
3. Daftar komentar akan dimuat secara otomatis

**Membalas komentar:**
- Ketik balasan di kolom input di bawah setiap komentar
- Klik icon panah untuk mengirim balasan

**Menghapus komentar:**
- Klik icon tempat sampah (🗑) di sebelah komentar

**AI Smart Reply:**
- Klik icon ✨ (sparkle) di sebelah komentar
- AI akan menghasilkan 3 pilihan balasan yang sesuai dengan isi komentar
- Klik salah satu pilihan untuk menggunakannya sebagai balasan

**AI Detect Toxic:**
- Klik menu ⋮ (titik tiga) di bagian atas
- Pilih **Detect Toxic**
- AI akan memindai semua komentar dan menandai yang mengandung: spam, judol (judi online), SARA, atau hate speech
- Komentar yang terdeteksi akan diberi badge berwarna
- Klik **Delete All** untuk menghapus semua komentar toxic sekaligus

**AI Categorize:**
- Klik menu ⋮ → **AI Categorize**
- AI akan otomatis mengkategorikan semua komentar berdasarkan kategori yang sudah Anda buat di tab Categories
- Berguna untuk mengelompokkan komentar berdasarkan topik (pertanyaan, pujian, kritik, dll)

**Filter komentar:**
- Filter berdasarkan **kategori** menggunakan pill filter di bagian atas
- Filter **Toxic** untuk melihat hanya komentar yang terdeteksi berbahaya
- Filter **Keyword** untuk melihat komentar yang mengandung kata kunci tertentu

**Seleksi massal:**
- Klik icon checkbox (☑) di header untuk masuk ke mode seleksi
- Pilih komentar yang ingin dihapus
- Klik **Delete** untuk menghapus semua yang dipilih

---

### 4. Categories

**Kegunaan:** Membuat label/kategori kustom untuk mengorganisir komentar berdasarkan topik atau jenis.

**Cara menggunakan:**
1. Buka tab **Categories**
2. Ketik nama kategori (contoh: "Pertanyaan", "Pujian", "Kritik")
3. Pilih warna untuk kategori tersebut
4. Klik **Add Category**

Kategori yang sudah dibuat dapat digunakan di Comment Manager untuk menandai komentar secara manual atau melalui AI Categorize.

> Untuk menghapus kategori, klik icon tempat sampah di sebelah nama kategori.

---

### 5. Analytics

**Kegunaan:** Menampilkan analisis mendalam dari komentar video — sentimen, waktu aktivitas, dan distribusi kategori.

**Cara menggunakan:**
1. Buka tab **Analytics**
2. Pilih video dari dropdown (hanya video yang sudah pernah dibuka di Comment Manager yang tersedia datanya)
3. Tersedia tiga analisis:

| Analisis | Keterangan |
|----------|------------|
| **Sentiment** | Persentase komentar positif, netral, dan negatif |
| **Hourly Activity** | Grafik bar jam berapa komentar paling banyak masuk |
| **Category Distribution** | Distribusi komentar berdasarkan kategori yang sudah di-assign |

---

### 6. Settings

**Kegunaan:** Mengkonfigurasi seluruh pengaturan extension.

#### AI Configuration
Pilih provider AI dan masukkan API key Anda.

| Provider | Model Tersedia | Link API Key |
|----------|---------------|--------------|
| Anthropic (Claude) | Claude Sonnet 4.6, Opus 4.8, Haiku 4.5 | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| Google Gemini | Gemini 2.0 Flash, 1.5 Flash, 1.5 Pro | [aistudio.google.com](https://aistudio.google.com/app/apikey) |
| OpenAI (GPT) | GPT-4o Mini, GPT-4o | [platform.openai.com](https://platform.openai.com/api-keys) |

**Cara menggunakan:**
1. Pilih provider AI yang diinginkan
2. Pilih model yang sesuai
3. Paste API key dari provider tersebut
4. Klik **Save AI Settings**

#### Keyword Filter
Daftarkan kata-kata yang ingin otomatis diflag di komentar.

**Cara menggunakan:**
1. Ketik kata kunci di kolom input (pisahkan beberapa kata dengan koma)
2. Klik **Add**
3. Komentar yang mengandung kata tersebut akan mendapat badge **Keyword** di Comment Manager

Contoh kata kunci: `judol, slot, gacor, maxwin, scatter`

#### YouTube API Quota
Menampilkan project Google yang sedang aktif. Extension menggunakan dua project secara bergantian untuk menghindari batas kuota harian YouTube API.

#### Sign Out
Keluar dari akun Google dan menghapus sesi login.

---

## Konfigurasi untuk Developer

### Menjalankan di mode development
```bash
npm run dev
```

### Build untuk production
```bash
npm run build
```

### Struktur folder
```
src/
  components/   # Komponen UI yang dapat digunakan ulang (Navbar)
  pages/        # Halaman utama (Dashboard, CommentManager, Categories, Analytics, Settings, Login)
  services/     # Logika API (YouTube, AI, Auth, Quota, Keyword, Category)
  utils/        # Fungsi utilitas
```

### Environment
Tidak diperlukan file `.env` untuk pengguna biasa. API key AI dikonfigurasi langsung melalui halaman Settings di dalam extension.

---

## Lisensi

Project ini dibuat untuk keperluan internal dan pengembangan pribadi.
