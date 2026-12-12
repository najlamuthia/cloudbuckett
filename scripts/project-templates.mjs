import fs from 'node:fs';
import path from 'node:path';

export function getProjectFiles() {
  const files = {};
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
  const firestoreRules = fs.existsSync(rulesPath) ? fs.readFileSync(rulesPath, 'utf8') : '';
  const blueprintJson = fs.existsSync(blueprintPath) ? fs.readFileSync(blueprintPath, 'utf8') : '{}';

  files['.env.example'] = `# ========================================================
# KONFIGURASI LOKAL SERVER — BUCKET STORAGE (FIREBASE)
# ========================================================
PORT=3000
`;

  files['.gitignore'] = `node_modules/
.env
.env.local
.DS_Store
*.log
dist/
firebase-config.json
`;

  files['package.json'] = JSON.stringify(
    {
      name: 'bucket-storage-uas-firebase',
      version: '1.0.0',
      description: 'Aplikasi Web Bucket Storage Berbasis Firebase (Auth + Cloud Firestore) - UAS Cloud Computing',
      main: 'server.js',
      scripts: {
        start: 'node server.js',
        dev: 'node server.js',
      },
      dependencies: {
        dotenv: '^16.4.7',
        express: '^4.21.2',
      },
    },
    null,
    2
  );

  files['vercel.json'] = JSON.stringify(
    {
      version: 2,
    },
    null,
    2
  );

  files['firebase.json'] = JSON.stringify(
    {
      firestore: {
        rules: 'firestore.rules',
      },
      hosting: {
        public: '.',
        ignore: ['firebase.json', '**/.*', '**/node_modules/**', 'server.js', 'package.json'],
      },
    },
    null,
    2
  );

  files['firebase-config.example.json'] = JSON.stringify(
    {
      projectId: 'your-firebase-project-id',
      appId: '1:000000000000:web:yourappid',
      apiKey: 'YOUR_FIREBASE_WEB_API_KEY',
      authDomain: 'your-firebase-project-id.firebaseapp.com',
      firestoreDatabaseId: '(default)',
      storageBucket: 'your-firebase-project-id.firebasestorage.app',
      messagingSenderId: '000000000000',
    },
    null,
    2
  );

  files['firestore.rules'] = firestoreRules;
  files['firebase-blueprint.json'] = blueprintJson;

  files['assets/logo.svg'] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" fill="none">
  <rect width="44" height="44" rx="14" fill="rgba(255,255,255,0.22)" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>
  <path d="M12.5 28.5H30.5C33.2614 28.5 35.5 26.2614 35.5 23.5C35.5 20.9467 33.5882 18.8404 31.119 18.537C30.3526 15.0837 27.2724 12.5 23.5882 12.5C19.3324 12.5 15.8824 15.95 15.8824 20.2059C15.8824 20.4024 15.8897 20.5973 15.9041 20.7903C12.8682 21.1862 10.5 23.7796 10.5 26.9118C10.5 27.789 11.3954 28.5 12.5 28.5Z" fill="#FDF8F2"/>
</svg>
`;

  files['assets/architecture-diagram.svg'] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 340" fill="none">
  <rect width="920" height="340" rx="12" fill="#FDF8F2" stroke="#EDE1D4" stroke-width="1.5"/>
  <text x="460" y="34" text-anchor="middle" font-family="sans-serif" font-size="16" font-weight="bold" fill="#3D342F">Diagram Arsitektur Sistem Cloud Computing — Bucket Storage (Firebase)</text>
  <rect x="48" y="80" width="240" height="185" rx="16" fill="#FFFFFF" stroke="#E07A5F" stroke-width="2"/>
  <rect x="48" y="80" width="240" height="38" rx="14" fill="#E07A5F"/>
  <text x="168" y="104" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#FFFFFF">1. Browser / Frontend</text>
  <text x="168" y="142" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#3D342F">HTML, CSS, JavaScript</text>
  <text x="168" y="166" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#7D6E66">- Dashboard 3 Kolom</text>
  <text x="168" y="186" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#7D6E66">- Upload Drag &amp; Drop</text>
  <text x="168" y="206" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#7D6E66">- Pencarian &amp; Pratinjau File</text>
  <rect x="340" y="80" width="240" height="185" rx="16" fill="#FFFFFF" stroke="#3D342F" stroke-width="2"/>
  <rect x="340" y="80" width="240" height="38" rx="14" fill="#3D342F"/>
  <text x="460" y="104" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#FFFFFF">2. Firebase Authentication</text>
  <text x="460" y="146" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#3D342F">Google Sign-In (OAuth Popup)</text>
  <text x="460" y="172" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#7D6E66">Verifikasi UID &amp; Email</text>
  <text x="460" y="194" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#7D6E66">Sesi Aman Per Pengguna</text>
  <rect x="632" y="80" width="240" height="185" rx="16" fill="#FFFFFF" stroke="#2E5F47" stroke-width="2"/>
  <rect x="632" y="80" width="240" height="38" rx="14" fill="#2E5F47"/>
  <text x="752" y="104" text-anchor="middle" font-family="sans-serif" font-size="13" font-weight="bold" fill="#FFFFFF">3. Cloud Firestore</text>
  <text x="752" y="144" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#3D342F">users/{uid}/buckets, folders, files</text>
  <text x="752" y="172" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#7D6E66">Dijaga oleh firestore.rules</text>
  <text x="752" y="194" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#7D6E66">Validasi Skema &amp; Owner</text>
</svg>
`;

  files['server.js'] = `// Server Express untuk menjalankan aplikasi Bucket Storage secara lokal (port 3000)
require('dotenv').config();
const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname)));

app.listen(PORT, () => {
  console.log(\`[Bucket Storage Firebase] Aplikasi berjalan di http://localhost:\${PORT}\`);
});
`;

  files['index.html'] = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Bucket Storage — Sistem Penyimpanan Dokumen Cloud Firebase</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Nunito:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="css/style.css" />
</head>
<body>
  <div class="page-frame">
    <div class="app-shell">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-header">
          <div class="brand">
            <img src="assets/logo.svg" alt="Logo Bucket Storage" class="brand-logo" />
            <div>
              <h1 class="brand-title">Bucket Storage</h1>
              <p class="brand-subtitle">Firebase Cloud</p>
            </div>
          </div>
        </div>

        <div class="sidebar-actions">
          <button id="btn-open-create-bucket" class="btn btn-coral-pill btn-full" type="button">
            + Buat bucket
          </button>
        </div>

        <div class="sidebar-section-label">Daftar Bucket</div>
        <nav class="bucket-list" id="bucket-list" aria-label="Daftar Bucket"></nav>

        <div class="sidebar-footer">
          <span>Penyimpanan Institusi</span>
        </div>
      </aside>

      <main class="main-area">
        <div class="config-banner hidden" id="config-banner">
          <div>
            <strong>firebase-config.json belum ditemukan.</strong>
            Salin <code>firebase-config.example.json</code> menjadi <code>firebase-config.json</code> dan isi konfigurasi Web App Firebase Anda. Saat ini berjalan dalam mode pratinjau lokal.
          </div>
        </div>

        <div class="top-search-row">
          <button id="btn-toggle-sidebar" class="btn btn-secondary mobile-only" type="button">Menu</button>
          <div class="search-group">
            <input
              type="search"
              id="search-input"
              class="search-input"
              placeholder="Cari nama file di seluruh bucket..."
              aria-label="Cari nama file"
            />
            <select id="search-scope" class="search-scope" aria-label="Cakupan pencarian">
              <option value="all">Semua bucket</option>
              <option value="current">Bucket aktif</option>
            </select>
          </div>
          <div class="top-auth-controls">
            <button id="btn-google-login" class="btn btn-primary" type="button">Masuk dengan Google</button>
            <div class="auth-user-chip hidden" id="auth-user-chip">
              <span id="auth-user-email" class="auth-user-email"></span>
              <button id="btn-logout" class="btn btn-danger-outline" type="button">Keluar</button>
            </div>
          </div>
        </div>

        <section class="hero-banner">
          <div class="hero-copy">
            <div class="breadcrumb" id="breadcrumb">
              <span class="breadcrumb-current">Pilih atau buat bucket</span>
            </div>
            <p class="hero-subtitle">Penyimpanan Dokumen Cloud Institusi Pendidikan (Firebase)</p>
          </div>
          <svg viewBox="0 0 160 110" class="hero-art" fill="none" aria-hidden="true">
            <circle cx="24" cy="24" r="3" fill="#FCE8B2" />
            <circle cx="138" cy="20" r="4" fill="#FDF8F2" fill-opacity="0.65" />
            <rect x="28" y="42" width="104" height="54" rx="16" fill="#FDF8F2" />
            <path d="M52 44C52 33.5 60.5 25 71 25C77.2 25 82.7 28 86.1 32.6C88.2 31.6 90.6 31 93.1 31C101.3 31 108 37.7 108 46V48H52V44Z" fill="#FCE8B2" />
            <circle cx="68" cy="64" r="2.5" fill="#3D342F" />
            <circle cx="92" cy="64" r="2.5" fill="#3D342F" />
            <path d="M75 69C77.5 72 82.5 72 85 69" stroke="#3D342F" stroke-width="2.2" stroke-linecap="round" />
            <ellipse cx="62" cy="68" rx="3.5" ry="2" fill="#FBE1D4" />
            <ellipse cx="98" cy="68" rx="3.5" ry="2" fill="#FBE1D4" />
            <rect x="38" y="76" width="22" height="12" rx="5" fill="#D8EAE0" />
            <rect x="100" y="76" width="22" height="12" rx="5" fill="#FBE1D4" />
          </svg>
        </section>

        <header class="toolbar">
          <div class="toolbar-right">
            <button id="btn-open-create-folder" class="btn btn-secondary" type="button">Folder baru</button>
            <button id="btn-open-upload" class="btn btn-primary" type="button">Unggah file</button>
            <button id="btn-open-delete-bucket" class="btn btn-danger-outline" type="button">Hapus bucket</button>
          </div>
        </header>

        <div class="search-banner hidden" id="search-banner">
          <span id="search-banner-text">Menampilkan hasil pencarian</span>
          <button id="btn-clear-search" class="btn-link-muted" type="button">Bersihkan pencarian</button>
        </div>

        <section class="content-box">
          <div id="content-body"></div>
        </section>

        <section class="dropzone" id="dropzone" aria-label="Area unggah seret dan lepas">
          <div class="dropzone-icon" aria-hidden="true">&#9729;</div>
          <p class="dropzone-title" id="dropzone-title">Seret file ke sini untuk mengunggah ke bucket aktif</p>
          <p class="dropzone-hint">Format yang didukung: <strong>PDF, DOCX, XLSX, JPG</strong></p>
        </section>
      </main>

      <aside class="right-panel">
        <div class="profile-card-stack">
          <div class="profile-card">
            <div class="profile-avatar" aria-hidden="true">&#127891;</div>
            <div class="profile-meta">
              <p class="profile-title" id="profile-title">Institusi Pendidikan</p>
              <p class="profile-sub" id="profile-sub">Prodi Sistem Informasi S-1</p>
              <p class="profile-status" id="profile-status">Mode Pratinjau Lokal</p>
            </div>
          </div>
          <button id="btn-panel-login" class="btn btn-primary btn-full" type="button">Masuk dengan Google</button>
          <button id="btn-panel-logout" class="btn btn-danger-outline btn-full hidden" type="button">Keluar Akun</button>
        </div>

        <div class="summary-card">
          <p class="summary-label">Status Penyimpanan</p>
          <div class="storage-summary" id="storage-summary">
            Total terpakai: <span class="mono">0 B</span> di <span class="mono">0</span> bucket
          </div>
        </div>

        <div class="quick-actions">
          <p class="quick-title">Aksi Cepat</p>
          <button id="btn-seed-uas" class="btn btn-primary btn-full" type="button">
            Inisialisasi 5 Bucket UAS
          </button>
        </div>
      </aside>
    </div>
  </div>

  <!-- Modal Buat Bucket -->
  <div class="modal-backdrop hidden" id="modal-create-bucket" role="dialog" aria-modal="true">
    <div class="modal-card">
      <div class="modal-header">
        <h2>Buat Bucket Baru</h2>
        <button class="modal-close" data-close-modal="modal-create-bucket" type="button">&times;</button>
      </div>
      <form id="form-create-bucket">
        <div class="form-group">
          <label for="input-bucket-name">Nama Bucket</label>
          <input type="text" id="input-bucket-name" placeholder="contoh: bucket-akademik" pattern="[a-z0-9][a-z0-9-]{1,61}[a-z0-9]" required />
        </div>
        <div class="form-group">
          <label for="input-bucket-desc">Fungsi / Deskripsi Bucket</label>
          <input type="text" id="input-bucket-desc" placeholder="contoh: Penyimpanan data mahasiswa" />
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close-modal="modal-create-bucket">Batal</button>
          <button type="submit" class="btn btn-primary">Buat Bucket</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Modal Folder Baru -->
  <div class="modal-backdrop hidden" id="modal-create-folder" role="dialog" aria-modal="true">
    <div class="modal-card">
      <div class="modal-header">
        <h2>Buat Folder Baru</h2>
        <button class="modal-close" data-close-modal="modal-create-folder" type="button">&times;</button>
      </div>
      <form id="form-create-folder">
        <div class="form-group">
          <label for="input-folder-name">Nama Folder</label>
          <input type="text" id="input-folder-name" placeholder="contoh: Data_Mahasiswa" required />
          <small>Lokasi: <span class="mono" id="folder-target-preview">/</span></small>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close-modal="modal-create-folder">Batal</button>
          <button type="submit" class="btn btn-primary">Simpan Folder</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Modal Unggah File -->
  <div class="modal-backdrop hidden" id="modal-upload" role="dialog" aria-modal="true">
    <div class="modal-card">
      <div class="modal-header">
        <h2>Unggah File ke Cloud</h2>
        <button class="modal-close" data-close-modal="modal-upload" type="button">&times;</button>
      </div>
      <form id="form-upload">
        <div class="form-group">
          <label>Lokasi Tujuan</label>
          <div class="readonly-field mono" id="upload-target-preview">bucket-akademik /</div>
        </div>
        <div class="form-group">
          <label for="input-file-picker">Pilih File (PDF, DOCX, XLSX, JPG)</label>
          <input type="file" id="input-file-picker" accept=".pdf,.docx,.xlsx,.jpg,.jpeg" multiple required />
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close-modal="modal-upload">Batal</button>
          <button type="submit" class="btn btn-primary">Unggah Sekarang</button>
        </div>
      </form>
    </div>
  </div>

  <!-- Modal Pratinjau File -->
  <div class="modal-backdrop hidden" id="modal-preview" role="dialog" aria-modal="true">
    <div class="modal-card modal-card-lg">
      <div class="modal-header">
        <h2 id="preview-title">Pratinjau Dokumen</h2>
        <button class="modal-close" data-close-modal="modal-preview" type="button">&times;</button>
      </div>
      <div id="preview-body" class="preview-body"></div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-close-modal="modal-preview">Tutup</button>
        <a id="preview-download-link" href="#" download class="btn btn-primary">Unduh File</a>
      </div>
    </div>
  </div>

  <!-- Modal Hapus Bucket -->
  <div class="modal-backdrop hidden" id="modal-delete-bucket" role="dialog" aria-modal="true">
    <div class="modal-card">
      <div class="modal-header">
        <h2>Hapus Bucket</h2>
        <button class="modal-close" data-close-modal="modal-delete-bucket" type="button">&times;</button>
      </div>
      <p class="modal-text">Hapus bucket <strong id="delete-bucket-name"></strong> beserta seluruh isinya?</p>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-close-modal="modal-delete-bucket">Batal</button>
        <button type="button" class="btn btn-danger" id="btn-confirm-delete-bucket">Ya, Hapus Bucket</button>
      </div>
    </div>
  </div>

  <div id="toast-container" class="toast-container" aria-live="polite"></div>

  <script src="js/firebase-client.js"></script>
  <script src="js/app.js"></script>
</body>
</html>
`;

  files['css/style.css'] = `:root {
  --bg-backdrop: #F6EDE3;
  --bg-page: #FDF8F2;
  --bg-sidebar: #E07A5F;
  --bg-surface: #FFFFFF;
  --border-color: #EDE1D4;
  --border-strong: #DFB9A8;
  --text-primary: #3D342F;
  --text-secondary: #7D6E66;
  --coral: #E07A5F;
  --coral-hover: #D1664A;
  --peach-bg: #FBE1D4;
  --peach-text: #9E4731;
  --sage-bg: #D8EAE0;
  --sage-text: #2E5F47;
  --mustard-bg: #FCE8B2;
  --mustard-text: #8A6011;
}
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Nunito', sans-serif; background-color: var(--bg-backdrop); color: var(--text-primary); line-height: 1.5; font-size: 14px; }
.mono { font-family: 'JetBrains Mono', monospace; font-variant-numeric: tabular-nums; }
.hidden { display: none !important; }
.page-frame { padding: 18px; min-height: 100vh; display: flex; justify-content: center; align-items: stretch; }
.app-shell { width: 100%; max-width: 1440px; background-color: var(--bg-page); border-radius: 28px; border: 1px solid var(--border-color); box-shadow: 0 14px 44px rgba(61,52,47,0.09); overflow: hidden; display: flex; }
.sidebar { width: 240px; flex-shrink: 0; background-color: var(--bg-sidebar); color: #FFFFFF; display: flex; flex-direction: column; padding: 22px 16px; }
.sidebar-header { margin-bottom: 20px; }
.brand { display: flex; align-items: center; gap: 10px; }
.brand-logo { width: 40px; height: 40px; flex-shrink: 0; }
.brand-title { font-size: 16px; font-weight: 800; color: #FFFFFF; }
.brand-subtitle { font-size: 12px; font-weight: 600; color: rgba(255,255,255,0.82); }
.sidebar-actions { margin-bottom: 20px; }
.sidebar-section-label { font-size: 12px; font-weight: 700; color: rgba(255,255,255,0.82); margin-bottom: 8px; padding-left: 8px; }
.bucket-list { flex: 1; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
.bucket-item { width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 10px 12px; border-radius: 16px; border: none; background: transparent; color: rgba(255,255,255,0.95); font-size: 13px; font-weight: 700; cursor: pointer; text-align: left; }
.bucket-item:hover { background-color: rgba(255,255,255,0.16); }
.bucket-item.active { background-color: #FFFFFF; color: var(--text-primary); }
.bucket-item-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bucket-item-count { font-family: 'JetBrains Mono', monospace; font-size: 12px; padding: 2px 8px; border-radius: 999px; background-color: rgba(255,255,255,0.18); color: #FFFFFF; flex-shrink: 0; }
.bucket-item.active .bucket-item-count { background-color: var(--peach-bg); color: var(--peach-text); }
.sidebar-footer { margin-top: 16px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,0.22); font-size: 12px; color: rgba(255,255,255,0.85); }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 9px 16px; font-size: 13px; font-weight: 700; font-family: inherit; border-radius: 999px; border: 1px solid transparent; cursor: pointer; white-space: nowrap; text-decoration: none; }
.btn:disabled { opacity: 0.55; cursor: not-allowed; }
.btn-full { width: 100%; }
.btn-coral-pill { background-color: #FFFFFF; color: #C85A3F; font-weight: 800; }
.btn-primary { background-color: var(--coral); color: #FFFFFF; }
.btn-primary:hover:not(:disabled) { background-color: var(--coral-hover); }
.btn-secondary { background-color: #FFFFFF; color: var(--text-primary); border-color: var(--border-color); }
.btn-danger, .btn-danger-outline { background-color: var(--peach-bg); color: var(--peach-text); }
.btn-link-muted { background: none; border: none; color: var(--sage-text); font-size: 12px; font-weight: 700; cursor: pointer; text-decoration: underline; }
.main-area { flex: 1; min-width: 0; background-color: var(--bg-page); display: flex; flex-direction: column; padding: 22px 24px; gap: 16px; }
.top-search-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.search-group { flex: 1; min-width: 220px; display: flex; align-items: center; border: 1px solid var(--border-color); border-radius: 999px; overflow: hidden; background-color: #FFFFFF; }
.search-input { flex: 1; border: none; outline: none; padding: 10px 16px; font-size: 13px; font-family: inherit; background: transparent; color: var(--text-primary); }
.search-scope { border: none; border-left: 1px solid var(--border-color); background-color: #FAF4EC; padding: 10px 14px; font-size: 12px; font-weight: 700; font-family: inherit; color: var(--text-primary); outline: none; }
.top-auth-controls { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
.auth-user-chip { display: flex; align-items: center; gap: 8px; }
.auth-user-email { background-color: #FFFFFF; border: 1px solid var(--border-color); border-radius: 999px; padding: 7px 14px; font-size: 12px; font-weight: 700; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hero-banner { border-radius: 24px; background: linear-gradient(120deg, #E07A5F, #E68A6E, #F0A07C); color: #FFFFFF; padding: 20px 24px; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.hero-subtitle { font-size: 13px; font-weight: 600; color: rgba(255,255,255,0.9); margin-top: 4px; }
.hero-art { width: 136px; height: 92px; flex-shrink: 0; }
.breadcrumb { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 20px; font-weight: 800; }
.breadcrumb-btn { background: none; border: none; color: #FFFFFF; font-weight: 800; font-size: 20px; font-family: inherit; cursor: pointer; }
.breadcrumb-sep { color: rgba(255,255,255,0.75); }
.config-banner { background-color: var(--mustard-bg); border: 1px solid #EBD392; color: var(--mustard-text); border-radius: 16px; padding: 12px 16px; font-size: 13px; }
.toolbar { display: flex; justify-content: flex-end; }
.toolbar-right { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.search-banner { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background-color: var(--sage-bg); border-radius: 16px; font-size: 13px; font-weight: 700; color: var(--sage-text); }
.folder-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 12px; padding: 16px; border-bottom: 1px solid var(--border-color); }
.folder-card { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 10px; padding: 16px 12px; background-color: #FFFFFF; border: 1px solid var(--border-color); border-radius: 18px; cursor: pointer; }
.folder-icon-badge { width: 48px; height: 48px; border-radius: 16px; background-color: var(--sage-bg); display: inline-flex; align-items: center; justify-content: center; font-size: 22px; }
.folder-card:nth-child(3n+2) .folder-icon-badge { background-color: var(--peach-bg); }
.folder-card:nth-child(3n+3) .folder-icon-badge { background-color: var(--mustard-bg); }
.folder-name { font-size: 13px; font-weight: 800; color: var(--text-primary); max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.folder-delete-btn { position: absolute; top: 8px; right: 8px; background: none; border: none; color: var(--text-secondary); cursor: pointer; font-size: 16px; padding: 2px 6px; border-radius: 999px; }
.content-box { flex: 1; border: 1px solid var(--border-color); border-radius: 20px; background-color: #FFFFFF; overflow: hidden; }
.empty-state { padding: 40px 20px; text-align: center; color: var(--text-secondary); }
.file-table-wrap { width: 100%; overflow-x: auto; }
.file-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.file-table th { text-align: left; padding: 12px 16px; background-color: #FAF4EC; color: var(--text-secondary); font-weight: 800; font-size: 12px; border-bottom: 1px solid var(--border-color); }
.file-table td { padding: 12px 16px; border-bottom: 1px solid #F3EAE0; vertical-align: middle; }
.file-actions { display: flex; align-items: center; gap: 6px; }
.action-btn { background-color: #FAF4EC; border: none; border-radius: 999px; padding: 5px 12px; font-size: 12px; font-weight: 700; font-family: inherit; cursor: pointer; color: var(--text-primary); text-decoration: none; }
.action-btn.danger:hover { background-color: var(--peach-bg); color: var(--peach-text); }
.dropzone { border: 2px dashed var(--border-strong); border-radius: 20px; background-color: #FFFBF7; padding: 20px 16px; text-align: center; cursor: pointer; }
.dropzone-icon { width: 44px; height: 44px; margin: 0 auto 8px; border-radius: 14px; background-color: var(--peach-bg); color: var(--peach-text); display: flex; align-items: center; justify-content: center; font-size: 20px; }
.dropzone-title { font-size: 13px; font-weight: 800; color: var(--text-primary); }
.dropzone-hint { font-size: 12px; color: var(--text-secondary); margin-top: 2px; }
.right-panel { width: 285px; flex-shrink: 0; background-color: #FFFFFF; border-left: 1px solid var(--border-color); padding: 22px 18px; display: flex; flex-direction: column; gap: 16px; }
.profile-card-stack, .summary-card { background-color: var(--bg-page); border: 1px solid var(--border-color); border-radius: 18px; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
.profile-card { display: flex; align-items: center; gap: 12px; }
.profile-avatar { width: 44px; height: 44px; border-radius: 14px; background-color: var(--peach-bg); display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0; }
.profile-meta { min-width: 0; }
.profile-title { font-size: 14px; font-weight: 800; }
.profile-sub { font-size: 12px; font-weight: 600; color: var(--text-secondary); }
.profile-status { font-size: 12px; font-weight: 700; color: var(--coral); margin-top: 2px; }
.summary-label, .quick-title { font-size: 12px; font-weight: 800; color: var(--text-secondary); }
.storage-summary { font-size: 13px; font-weight: 700; }
.quick-actions { display: flex; flex-direction: column; gap: 10px; }
.modal-backdrop { position: fixed; inset: 0; background-color: rgba(61,52,47,0.45); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 50; }
.modal-card { width: 100%; max-width: 440px; background-color: var(--bg-page); border-radius: 24px; border: 1px solid var(--border-color); padding: 22px; }
.modal-card-lg { max-width: 780px; }
.modal-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.modal-close { background: none; border: none; font-size: 22px; color: var(--text-secondary); cursor: pointer; }
.form-group { display: flex; flex-direction: column; gap: 6px; margin-bottom: 14px; }
.form-group label { font-size: 13px; font-weight: 700; }
.form-group input, .readonly-field { padding: 10px 14px; background-color: #FFFFFF; border: 1px solid var(--border-color); border-radius: 14px; font-size: 13px; font-family: inherit; }
.modal-footer { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
.preview-body { min-height: 220px; max-height: 62vh; overflow: auto; border: 1px solid var(--border-color); border-radius: 16px; padding: 12px; background-color: #FFFFFF; }
.toast-container { position: fixed; bottom: 20px; right: 20px; display: flex; flex-direction: column; gap: 8px; z-index: 60; }
.toast { background-color: var(--text-primary); color: #FFFFFF; padding: 10px 16px; border-radius: 999px; font-size: 13px; font-weight: 700; }
.toast.success { background-color: var(--sage-bg); color: var(--sage-text); }
.toast.error { background-color: var(--peach-bg); color: var(--peach-text); }
.mobile-only { display: none; }
@media (max-width: 1024px) { .app-shell { flex-direction: column; } .right-panel { width: 100%; border-left: none; border-top: 1px solid var(--border-color); } }
@media (max-width: 820px) { .mobile-only { display: inline-flex; } .hero-art { display: none; } .sidebar { position: fixed; left: -260px; top: 0; bottom: 0; z-index: 40; } .sidebar.open { left: 0; } }
`;

  files['js/firebase-client.js'] = `// Lapisan integrasi Firebase Auth (Google Sign-In) & Cloud Firestore
window.FirebaseService = {
  ready: false,
  configured: false,
  app: null,
  auth: null,
  db: null,
  firestoreMod: null,
  authMod: null,

  UAS_DEFAULT_BUCKETS: [
    { name: 'bucket-akademik', description: 'Penyimpanan data mahasiswa, registrasi, nilai mata kuliah, dan KRS', folders: ['Data_Mahasiswa', 'Data_Nilai', 'Kartu_Rencana_Studi', 'Transkrip_Nilai'] },
    { name: 'bucket-dosen', description: 'Penyimpanan direktori dosen, RPS semester, dan jadwal bimbingan', folders: ['Data_Dosen', 'RPS', 'Materi_Pengajaran'] },
    { name: 'bucket-materi', description: 'Penyimpanan modul praktikum, diagram arsitektur, dan studi kasus', folders: ['Modul_Kuliah', 'Slide_Presentasi', 'Studi_Kasus'] },
    { name: 'bucket-administrasi', description: 'Pedoman tata tertib, templat layanan surat, dan inventaris lab', folders: ['Tata_Tertib_Akademik', 'Layanan_Surat', 'Perencanaan_Lab'] },
    { name: 'bucket-arsip', description: 'Arsip judul skripsi, notulen yudisium, dan audit mutu internal', folders: ['Dokumen_Skripsi', 'Yudisium_Fakultas', 'Audit_Mutu'] },
  ],

  async init() {
    let config = null;
    try {
      const res = await fetch('firebase-config.json', { cache: 'no-store' });
      if (res.ok) {
        const parsed = await res.json();
        if (parsed && parsed.apiKey && !String(parsed.apiKey).includes('YOUR_FIREBASE')) {
          config = parsed;
        }
      }
    } catch (_err) {
      config = null;
    }

    if (!config) {
      this.configured = false;
      this.ready = true;
      return false;
    }

    const appMod = await import('https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js');
    const authMod = await import('https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js');
    const fsMod = await import('https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js');

    this.app = appMod.initializeApp(config);
    this.auth = authMod.getAuth(this.app);
    this.db = config.firestoreDatabaseId
      ? fsMod.getFirestore(this.app, config.firestoreDatabaseId)
      : fsMod.getFirestore(this.app);
    this.authMod = authMod;
    this.firestoreMod = fsMod;
    this.configured = true;
    this.ready = true;
    return true;
  },

  onAuthChange(cb) {
    if (!this.configured) return;
    this.authMod.onAuthStateChanged(this.auth, cb);
  },

  async signInWithGoogle() {
    if (!this.configured) throw new Error('firebase-config.json belum dikonfigurasi.');
    const provider = new this.authMod.GoogleAuthProvider();
    return this.authMod.signInWithPopup(this.auth, provider);
  },

  async signOutUser() {
    if (!this.configured) return;
    await this.authMod.signOut(this.auth);
  },

  async loadAll(uid) {
    const fs = this.firestoreMod;
    const [bSnap, foSnap, fiSnap] = await Promise.all([
      fs.getDocs(fs.query(fs.collection(this.db, 'users', uid, 'buckets'), fs.where('ownerId', '==', uid), fs.limit(100))),
      fs.getDocs(fs.query(fs.collection(this.db, 'users', uid, 'folders'), fs.where('ownerId', '==', uid), fs.limit(200))),
      fs.getDocs(fs.query(fs.collection(this.db, 'users', uid, 'files'), fs.where('ownerId', '==', uid), fs.limit(200))),
    ]);

    return {
      buckets: bSnap.docs.map((d) => d.data()),
      folders: foSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      files: fiSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    };
  },

  async seedDefaults(uid) {
    const fs = this.firestoreMod;
    const batch = fs.writeBatch(this.db);
    for (const item of this.UAS_DEFAULT_BUCKETS) {
      batch.set(fs.doc(this.db, 'users', uid, 'buckets', item.name), {
        name: item.name,
        description: item.description,
        ownerId: uid,
        createdAt: fs.serverTimestamp(),
        updatedAt: fs.serverTimestamp(),
      });
      for (const folderName of item.folders) {
        const fid = 'folder-' + item.name + '-' + folderName;
        batch.set(fs.doc(this.db, 'users', uid, 'folders', fid), {
          bucketName: item.name,
          name: folderName,
          parentPath: '',
          fullPath: folderName,
          ownerId: uid,
          createdAt: fs.serverTimestamp(),
        });
      }
    }
    await batch.commit();
  },

  async createBucket(uid, name, description) {
    const fs = this.firestoreMod;
    await fs.setDoc(fs.doc(this.db, 'users', uid, 'buckets', name), {
      name,
      description: description || 'Penyimpanan dokumen institusi',
      ownerId: uid,
      createdAt: fs.serverTimestamp(),
      updatedAt: fs.serverTimestamp(),
    });
  },

  async deleteBucket(uid, name, folders, files) {
    const fs = this.firestoreMod;
    const batch = fs.writeBatch(this.db);
    folders.filter((f) => f.bucketName === name).forEach((f) => batch.delete(fs.doc(this.db, 'users', uid, 'folders', f.id)));
    files.filter((fl) => fl.bucketName === name).forEach((fl) => batch.delete(fs.doc(this.db, 'users', uid, 'files', fl.id)));
    batch.delete(fs.doc(this.db, 'users', uid, 'buckets', name));
    await batch.commit();
  },

  async createFolder(uid, bucketName, folderName, parentPath) {
    const fs = this.firestoreMod;
    const cleanName = folderName.trim().replace(/[\\\\/]+/g, '_');
    const fullPath = parentPath ? \`\${parentPath}/\${cleanName}\` : cleanName;
    const fid = 'folder-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    await fs.setDoc(fs.doc(this.db, 'users', uid, 'folders', fid), {
      bucketName,
      name: cleanName,
      parentPath: parentPath || '',
      fullPath,
      ownerId: uid,
      createdAt: fs.serverTimestamp(),
    });
    return fid;
  },

  async deleteFolder(uid, bucketName, fullPath, folders, files) {
    const fs = this.firestoreMod;
    const batch = fs.writeBatch(this.db);
    folders
      .filter((f) => f.bucketName === bucketName && (f.fullPath === fullPath || f.fullPath.startsWith(fullPath + '/')))
      .forEach((f) => batch.delete(fs.doc(this.db, 'users', uid, 'folders', f.id)));
    files
      .filter((fl) => fl.bucketName === bucketName && (fl.folderPath === fullPath || fl.folderPath.startsWith(fullPath + '/')))
      .forEach((fl) => batch.delete(fs.doc(this.db, 'users', uid, 'files', fl.id)));
    await batch.commit();
  },

  async saveFileMeta(uid, bucketName, folderPath, file) {
    const fs = this.firestoreMod;
    const ext = (file.name.split('.').pop() || '').toUpperCase();
    const fid = 'file-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
    await fs.setDoc(fs.doc(this.db, 'users', uid, 'files', fid), {
      bucketName,
      folderPath: folderPath || '',
      fileName: file.name,
      fileType: ext === 'JPEG' ? 'JPG' : ext,
      fileSize: file.size || 0,
      sampleContent: 'Dokumen ' + file.name,
      ownerId: uid,
      createdAt: fs.serverTimestamp(),
    });
    return fid;
  },

  async deleteFile(uid, fileId) {
    const fs = this.firestoreMod;
    await fs.deleteDoc(fs.doc(this.db, 'users', uid, 'files', fileId));
  },
};
`;

  files['js/app.js'] = `(function () {
  const state = {
    configured: false,
    user: null,
    buckets: [
      { name: 'bucket-akademik', description: 'Penyimpanan data mahasiswa' },
      { name: 'bucket-dosen', description: 'Penyimpanan data dosen' },
      { name: 'bucket-materi', description: 'Penyimpanan materi perkuliahan' },
      { name: 'bucket-administrasi', description: 'Dokumen administrasi' },
      { name: 'bucket-arsip', description: 'Penyimpanan arsip akademik' },
    ],
    folders: [],
    files: [],
    activeBucket: 'bucket-akademik',
    currentFolder: '',
    searchQuery: '',
    searchScope: 'all',
  };

  function showToast(msg, type) {
    const div = document.createElement('div');
    div.className = 'toast ' + (type || '');
    div.textContent = msg;
    document.getElementById('toast-container').appendChild(div);
    setTimeout(() => div.remove(), 3500);
  }

  function escapeHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function formatBytes(n) {
    if (!n) return '0 B';
    const u = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(n) / Math.log(1024));
    return (n / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1) + ' ' + u[i];
  }

  function renderAuthUI() {
    const btnIn = document.getElementById('btn-google-login');
    const chip = document.getElementById('auth-user-chip');
    const emailEl = document.getElementById('auth-user-email');
    const pTitle = document.getElementById('profile-title');
    const pSub = document.getElementById('profile-sub');
    const pStat = document.getElementById('profile-status');
    const pIn = document.getElementById('btn-panel-login');
    const pOut = document.getElementById('btn-panel-logout');

    if (state.user) {
      btnIn.classList.add('hidden');
      chip.classList.remove('hidden');
      emailEl.textContent = state.user.email || '';
      pTitle.textContent = state.user.displayName || 'Pengguna Kampus';
      pSub.textContent = state.user.email || '';
      pStat.textContent = 'Firebase Auth & Firestore Aktif';
      pIn.classList.add('hidden');
      pOut.classList.remove('hidden');
    } else {
      btnIn.classList.remove('hidden');
      chip.classList.add('hidden');
      pTitle.textContent = 'Institusi Pendidikan';
      pSub.textContent = 'Prodi Sistem Informasi S-1';
      pStat.textContent = state.configured ? 'Siap Login Google Firebase' : 'Mode Pratinjau Lokal';
      pIn.classList.remove('hidden');
      pOut.classList.add('hidden');
    }
  }

  function openPreview(file) {
    document.getElementById('preview-title').textContent = file.fileName;
    const body = document.getElementById('preview-body');
    const dl = document.getElementById('preview-download-link');
    const content = file.sampleContent || ('Dokumen ' + file.fileName + ' (' + file.bucketName + ')');

    if (file.previewUrl && file.fileType === 'JPG') {
      body.innerHTML = \`<img src="\${escapeHtml(file.previewUrl)}" alt="\${escapeHtml(file.fileName)}" style="max-width:100%;max-height:52vh;display:block;margin:0 auto;border-radius:12px;" />\`;
      dl.href = file.previewUrl;
    } else if (file.previewUrl && file.fileType === 'PDF') {
      body.innerHTML = \`<iframe src="\${escapeHtml(file.previewUrl)}" title="\${escapeHtml(file.fileName)}" style="width:100%;height:52vh;border:none;border-radius:10px;"></iframe>\`;
      dl.href = file.previewUrl;
    } else {
      body.innerHTML = \`<div style="padding:12px;"><p><strong>Lokasi:</strong> <span class="mono">\${escapeHtml(file.bucketName)}/\${escapeHtml(file.folderPath || '')}</span></p><p style="margin-top:8px;"><strong>Format:</strong> \${escapeHtml(file.fileType)} (\${formatBytes(file.fileSize)})</p><pre style="margin-top:12px;padding:12px;background:#FAF4EC;border-radius:10px;white-space:pre-wrap;font-family:inherit;">\${escapeHtml(content)}</pre></div>\`;
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      dl.href = URL.createObjectURL(blob);
    }
    dl.download = file.fileName;
    document.getElementById('modal-preview').classList.remove('hidden');
  }

  function downloadFile(file) {
    if (file.previewUrl) {
      const a = document.createElement('a');
      a.href = file.previewUrl;
      a.download = file.fileName;
      a.click();
      return;
    }
    const content = file.sampleContent || ('Dokumen ' + file.fileName + ' (' + file.bucketName + ')');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  function renderAll() {
    const list = document.getElementById('bucket-list');
    list.innerHTML = '';
    let totalBytes = 0;
    state.files.forEach((f) => { totalBytes += Number(f.fileSize || 0); });

    state.buckets.forEach((b) => {
      const count = state.files.filter((f) => f.bucketName === b.name).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bucket-item' + (b.name === state.activeBucket ? ' active' : '');
      btn.innerHTML = \`<span class="bucket-item-name">\${escapeHtml(b.name)}</span><span class="bucket-item-count">\${count}</span>\`;
      btn.addEventListener('click', () => {
        state.activeBucket = b.name;
        state.currentFolder = '';
        document.getElementById('sidebar').classList.remove('open');
        renderAll();
      });
      list.appendChild(btn);
    });

    document.getElementById('storage-summary').innerHTML =
      \`Total terpakai: <span class="mono">\${formatBytes(totalBytes)}</span> di <span class="mono">\${state.buckets.length}</span> bucket\`;

    const bc = document.getElementById('breadcrumb');
    if (!state.activeBucket) {
      bc.innerHTML = '<span class="breadcrumb-current">Pilih atau buat bucket</span>';
    } else if (!state.currentFolder) {
      bc.innerHTML = \`<span class="breadcrumb-current">\${escapeHtml(state.activeBucket)}</span>\`;
    } else {
      const parts = state.currentFolder.split('/');
      let htmlBc = \`<button type="button" class="breadcrumb-btn" data-crumb="">\${escapeHtml(state.activeBucket)}</button>\`;
      parts.forEach((part, idx) => {
        const pathVal = parts.slice(0, idx + 1).join('/');
        htmlBc += \`<span class="breadcrumb-sep">/</span><button type="button" class="breadcrumb-btn" data-crumb="\${escapeHtml(pathVal)}">\${escapeHtml(part)}</button>\`;
      });
      bc.innerHTML = htmlBc;
      bc.querySelectorAll('[data-crumb]').forEach((el) => {
        el.addEventListener('click', () => {
          state.currentFolder = el.getAttribute('data-crumb') || '';
          renderAll();
        });
      });
    }

    const locText = state.activeBucket ? (state.activeBucket + (state.currentFolder ? '/' + state.currentFolder : '') + '/') : '-';
    document.getElementById('dropzone-title').textContent = state.activeBucket
      ? ('Seret file ke sini untuk mengunggah ke ' + locText)
      : 'Pilih atau buat bucket terlebih dahulu';
    document.getElementById('folder-target-preview').textContent = '/' + (state.currentFolder || '');
    document.getElementById('upload-target-preview').textContent = locText;

    const q = state.searchQuery.trim().toLowerCase();
    const searchBanner = document.getElementById('search-banner');
    const visibleFolders = q ? [] : state.folders.filter((f) => f.bucketName === state.activeBucket && (f.parentPath || '') === state.currentFolder);
    const visibleFiles = q
      ? state.files.filter((f) => f.fileName.toLowerCase().includes(q) && (state.searchScope === 'all' || f.bucketName === state.activeBucket))
      : state.files.filter((f) => f.bucketName === state.activeBucket && (f.folderPath || '') === state.currentFolder);

    if (q) {
      searchBanner.classList.remove('hidden');
      document.getElementById('search-banner-text').textContent = \`Hasil pencarian "\${state.searchQuery.trim()}" (\${visibleFiles.length} dokumen)\`;
    } else {
      searchBanner.classList.add('hidden');
    }

    const body = document.getElementById('content-body');
    if (visibleFolders.length === 0 && visibleFiles.length === 0) {
      body.innerHTML = \`<div class="empty-state"><h3>\${q ? 'Dokumen tidak ditemukan' : 'Folder ini kosong'}</h3><p>\${q ? 'Coba kata kunci lain.' : 'Unggah file atau buat folder baru.'}</p></div>\`;
      return;
    }

    let html = '';
    if (visibleFolders.length > 0) {
      html += '<div class="folder-grid">';
      visibleFolders.forEach((f) => {
        html += \`<div class="folder-card" data-open-folder="\${escapeHtml(f.fullPath)}"><button type="button" class="folder-delete-btn" data-del-folder="\${escapeHtml(f.id)}" title="Hapus folder">&times;</button><span class="folder-icon-badge">&#128193;</span><span class="folder-name">\${escapeHtml(f.name)}</span></div>\`;
      });
      html += '</div>';
    }
    if (visibleFiles.length > 0) {
      html += '<div class="file-table-wrap"><table class="file-table"><thead><tr><th>Nama File</th><th>Lokasi</th><th>Format</th><th>Ukuran</th><th>Aksi</th></tr></thead><tbody>';
      visibleFiles.forEach((fl) => {
        const loc = fl.folderPath ? \`\${fl.bucketName}/\${fl.folderPath}\` : fl.bucketName;
        html += \`<tr><td><strong>\${escapeHtml(fl.fileName)}</strong></td><td class="mono">\${escapeHtml(loc)}</td><td class="mono">\${escapeHtml(fl.fileType)}</td><td class="mono">\${formatBytes(fl.fileSize)}</td><td><div class="file-actions"><button type="button" class="action-btn" data-preview-file="\${escapeHtml(fl.id)}">Lihat</button><button type="button" class="action-btn" data-download-file="\${escapeHtml(fl.id)}">Unduh</button><button type="button" class="action-btn danger" data-del-file="\${escapeHtml(fl.id)}">Hapus</button></div></td></tr>\`;
      });
      html += '</tbody></table></div>';
    }
    body.innerHTML = html;

    body.querySelectorAll('[data-open-folder]').forEach((el) => {
      el.addEventListener('click', () => {
        state.currentFolder = el.getAttribute('data-open-folder') || '';
        renderAll();
      });
    });

    body.querySelectorAll('[data-del-folder]').forEach((el) => {
      el.addEventListener('click', async (e) => {
        e.stopPropagation();
        const fid = el.getAttribute('data-del-folder');
        const folder = state.folders.find((f) => f.id === fid);
        if (!folder) return;
        if (state.user && state.configured) {
          await window.FirebaseService.deleteFolder(state.user.uid, folder.bucketName, folder.fullPath, state.folders, state.files);
        }
        state.folders = state.folders.filter((f) => !(f.bucketName === folder.bucketName && (f.fullPath === folder.fullPath || f.fullPath.startsWith(folder.fullPath + '/'))));
        state.files = state.files.filter((fl) => !(fl.bucketName === folder.bucketName && (fl.folderPath === folder.fullPath || fl.folderPath.startsWith(folder.fullPath + '/'))));
        renderAll();
        showToast('Folder dihapus.', 'success');
      });
    });

    body.querySelectorAll('[data-preview-file]').forEach((el) => {
      el.addEventListener('click', () => {
        const fl = state.files.find((f) => f.id === el.getAttribute('data-preview-file'));
        if (fl) openPreview(fl);
      });
    });

    body.querySelectorAll('[data-download-file]').forEach((el) => {
      el.addEventListener('click', () => {
        const fl = state.files.find((f) => f.id === el.getAttribute('data-download-file'));
        if (fl) downloadFile(fl);
      });
    });

    body.querySelectorAll('[data-del-file]').forEach((el) => {
      el.addEventListener('click', async () => {
        const fid = el.getAttribute('data-del-file');
        if (state.user && state.configured) await window.FirebaseService.deleteFile(state.user.uid, fid);
        state.files = state.files.filter((f) => f.id !== fid);
        renderAll();
        showToast('File dihapus.', 'success');
      });
    });
  }

  async function processFiles(fileList) {
    if (!state.activeBucket) {
      showToast('Pilih bucket terlebih dahulu.', 'error');
      return;
    }
    const allowed = ['pdf', 'docx', 'xlsx', 'jpg', 'jpeg'];
    let count = 0;
    for (const file of Array.from(fileList || [])) {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (!allowed.includes(ext)) {
        showToast('Format .' + ext + ' tidak didukung (hanya PDF, DOCX, XLSX, JPG).', 'error');
        continue;
      }
      let fid = 'fl-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      if (state.user && state.configured) {
        fid = await window.FirebaseService.saveFileMeta(state.user.uid, state.activeBucket, state.currentFolder, file);
      }
      state.files.unshift({
        id: fid,
        bucketName: state.activeBucket,
        folderPath: state.currentFolder,
        fileName: file.name,
        fileType: ext === 'jpeg' ? 'JPG' : ext.toUpperCase(),
        fileSize: file.size,
        previewUrl: URL.createObjectURL(file),
        sampleContent: 'Dokumen ' + file.name,
      });
      count++;
    }
    if (count > 0) {
      renderAll();
      showToast(count + ' file berhasil diunggah.', 'success');
    }
  }

  async function syncFromCloud() {
    if (!state.user || !state.configured) return;
    const loaded = await window.FirebaseService.loadAll(state.user.uid);
    state.buckets = loaded.buckets;
    state.folders = loaded.folders;
    state.files = loaded.files;
    state.activeBucket = state.buckets[0] ? state.buckets[0].name : '';
    state.currentFolder = '';
    renderAll();
  }

  async function init() {
    state.configured = await window.FirebaseService.init();
    if (!state.configured) {
      document.getElementById('config-banner').classList.remove('hidden');
    } else {
      window.FirebaseService.onAuthChange(async (user) => {
        state.user = user;
        renderAuthUI();
        if (user) await syncFromCloud();
      });
    }
    renderAuthUI();
    renderAll();
  }

  async function doLogin() {
    try {
      await window.FirebaseService.signInWithGoogle();
      showToast('Berhasil masuk dengan Google Firebase.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function doLogout() {
    await window.FirebaseService.signOutUser();
    state.user = null;
    renderAuthUI();
    showToast('Berhasil keluar dari akun Firebase.', 'success');
  }

  document.getElementById('btn-toggle-sidebar').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
  document.getElementById('btn-google-login').addEventListener('click', doLogin);
  document.getElementById('btn-panel-login').addEventListener('click', doLogin);
  document.getElementById('btn-logout').addEventListener('click', doLogout);
  document.getElementById('btn-panel-logout').addEventListener('click', doLogout);

  document.querySelectorAll('[data-close-modal]').forEach((b) => {
    b.addEventListener('click', () => document.getElementById(b.getAttribute('data-close-modal')).classList.add('hidden'));
  });
  document.getElementById('btn-open-create-bucket').addEventListener('click', () => document.getElementById('modal-create-bucket').classList.remove('hidden'));
  document.getElementById('btn-open-create-folder').addEventListener('click', () => document.getElementById('modal-create-folder').classList.remove('hidden'));
  document.getElementById('btn-open-upload').addEventListener('click', () => document.getElementById('modal-upload').classList.remove('hidden'));
  document.getElementById('btn-open-delete-bucket').addEventListener('click', () => {
    if (!state.activeBucket) return;
    document.getElementById('delete-bucket-name').textContent = state.activeBucket;
    document.getElementById('modal-delete-bucket').classList.remove('hidden');
  });

  document.getElementById('btn-confirm-delete-bucket').addEventListener('click', async () => {
    const target = state.activeBucket;
    if (!target) return;
    if (state.user && state.configured) {
      await window.FirebaseService.deleteBucket(state.user.uid, target, state.folders, state.files);
    }
    state.buckets = state.buckets.filter((b) => b.name !== target);
    state.folders = state.folders.filter((f) => f.bucketName !== target);
    state.files = state.files.filter((fl) => fl.bucketName !== target);
    state.activeBucket = state.buckets[0] ? state.buckets[0].name : '';
    state.currentFolder = '';
    document.getElementById('modal-delete-bucket').classList.add('hidden');
    renderAll();
    showToast('Bucket "' + target + '" dihapus.', 'success');
  });

  document.getElementById('form-create-bucket').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('input-bucket-name').value.trim().toLowerCase();
    const desc = document.getElementById('input-bucket-desc').value.trim();
    if (state.buckets.some((b) => b.name === name)) {
      showToast('Bucket sudah ada.', 'error');
      return;
    }
    if (state.user && state.configured) await window.FirebaseService.createBucket(state.user.uid, name, desc);
    state.buckets.push({ name, description: desc });
    state.activeBucket = name;
    state.currentFolder = '';
    document.getElementById('input-bucket-name').value = '';
    document.getElementById('input-bucket-desc').value = '';
    document.getElementById('modal-create-bucket').classList.add('hidden');
    renderAll();
  });

  document.getElementById('form-create-folder').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeBucket) return;
    const name = document.getElementById('input-folder-name').value.trim();
    let fid = 'f-' + Date.now();
    if (state.user && state.configured) {
      fid = await window.FirebaseService.createFolder(state.user.uid, state.activeBucket, name, state.currentFolder);
    }
    state.folders.push({ id: fid, bucketName: state.activeBucket, name, parentPath: state.currentFolder, fullPath: state.currentFolder ? state.currentFolder + '/' + name : name });
    document.getElementById('input-folder-name').value = '';
    document.getElementById('modal-create-folder').classList.add('hidden');
    renderAll();
  });

  document.getElementById('form-upload').addEventListener('submit', async (e) => {
    e.preventDefault();
    const picker = document.getElementById('input-file-picker');
    await processFiles(picker.files);
    picker.value = '';
    document.getElementById('modal-upload').classList.add('hidden');
  });

  const dropzone = document.getElementById('dropzone');
  dropzone.addEventListener('click', () => document.getElementById('modal-upload').classList.remove('hidden'));
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.style.borderColor = '#E07A5F';
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.style.borderColor = '';
  });
  dropzone.addEventListener('drop', async (e) => {
    e.preventDefault();
    dropzone.style.borderColor = '';
    await processFiles(e.dataTransfer.files);
  });

  document.getElementById('btn-seed-uas').addEventListener('click', async () => {
    if (state.user && state.configured) {
      await window.FirebaseService.seedDefaults(state.user.uid);
      await syncFromCloud();
      showToast('5 bucket wajib berhasil disimpan ke Cloud Firestore.', 'success');
    } else {
      showToast('Login Google terlebih dahulu untuk menyimpan ke Cloud Firestore.', 'error');
    }
  });

  document.getElementById('search-input').addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderAll();
  });
  document.getElementById('search-scope').addEventListener('change', (e) => {
    state.searchScope = e.target.value;
    renderAll();
  });
  document.getElementById('btn-clear-search').addEventListener('click', () => {
    state.searchQuery = '';
    document.getElementById('search-input').value = '';
    renderAll();
  });

  document.addEventListener('DOMContentLoaded', init);
})();
`;

  files['README.md'] = `# Bucket Storage — Sistem Penyimpanan Dokumen Cloud (Firebase)

Proyek Ujian Akhir Semester (UAS) Mata Kuliah **Cloud Computing** — Program Studi Sistem Informasi S-1, Universitas Pamulang.

## 1. Fitur Utama
- **Login Google (Firebase Auth):** Masuk satu klik dengan akun Google tanpa perlu mengetik URL atau kunci database di form login.
- **Manajemen Bucket & Folder (Cloud Firestore):** 5 bucket wajib (\`bucket-akademik\`, \`bucket-dosen\`, \`bucket-materi\`, \`bucket-administrasi\`, \`bucket-arsip\`), struktur folder, unggah file (PDF, DOCX, XLSX, JPG), pratinjau, unduh, dan pencarian cepat.
- **Keamanan Firestore:** Dilengkapi \`firestore.rules\` dan \`firebase-blueprint.json\` yang membatasi akses berdasarkan \`request.auth.uid\`.

## 2. Konfigurasi Firebase
1. Buat project di [Firebase Console](https://console.firebase.google.com), aktifkan **Authentication → Google** dan **Cloud Firestore**.
2. Salin \`firebase-config.example.json\` menjadi \`firebase-config.json\` dan isi konfigurasi Web App Firebase Anda.
3. Deploy aturan keamanan dengan \`firebase deploy --only firestore:rules\`.

## 3. Menjalankan Lokal
\`\`\`bash
npm install
npm start
\`\`\`
Buka **http://localhost:3000**.
`;

  files['dokumentasi/panduan-penggunaan.md'] = `# Panduan Penggunaan & Presentasi UAS — Bucket Storage (Firebase)

1. Jalankan aplikasi (\`http://localhost:3000\` atau URL Firebase Hosting / Vercel).
2. Klik **Masuk dengan Google** untuk autentikasi Firebase Auth.
3. Klik **Inisialisasi 5 Bucket UAS** agar 5 bucket wajib dan struktur folder otomatis dibuat di Cloud Firestore.
4. Uji tambah bucket, tambah folder, unggah file (PDF/DOCX/XLSX/JPG), dan pencarian nama file.
`;

  return files;
}
