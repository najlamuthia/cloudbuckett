import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';
import JSZip from 'jszip';
import PDFDocument from 'pdfkit';
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  ImageRun,
  BorderStyle,
} from 'docx';
import { getProjectFiles } from './project-templates.mjs';
import {
  createDummyPdfBuffer,
  createDummyDocxBuffer,
  createDummyXlsxBuffer,
  createDummyJpgBuffer,
  createArchitecturePngBuffer,
} from './binary-generators.mjs';

const OUTPUT_DIR = path.resolve(process.cwd(), 'public', 'downloads');
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// ============================================================================
// 1. BUAT 15 FILE DUMMY AKADEMIK (3 FILE PER BUCKET: PDF, DOCX, XLSX, JPG)
// ============================================================================
async function buildDummyFiles() {
  const dummy = {};

  // Bucket 1: bucket-akademik
  dummy['dummy-files/bucket-akademik/Biodata_Mahasiswa_Dummy.docx'] = await createDummyDocxBuffer({
    title: 'Data Induk Mahasiswa (Dummy)',
    bucket: 'bucket-akademik',
    folder: 'Data_Mahasiswa',
    paragraphs: [
      'NIM: 221011400001 | Nama: Andi Pratama (Data Dummy) | Prodi: Sistem Informasi S-1 | Semester: 5',
      'NIM: 221011400002 | Nama: Siti Rahmawati (Data Dummy) | Prodi: Sistem Informasi S-1 | Semester: 5',
      'Catatan: Seluruh data pada dokumen ini adalah data simulasi fiktif untuk pengujian Cloud Computing.',
    ],
  });

  dummy['dummy-files/bucket-akademik/Rekap_Nilai_Semester5.xlsx'] = await createDummyXlsxBuffer({
    sheetName: 'Nilai_Mahasiswa',
    rows: [
      ['NIM', 'Nama Mahasiswa (Dummy)', 'Mata Kuliah', 'Nilai Akhir', 'Grade'],
      ['221011400001', 'Andi Pratama', 'Cloud Computing', 88, 'A'],
      ['221011400002', 'Siti Rahmawati', 'Cloud Computing', 84, 'A-'],
      ['221011400003', 'Budi Santoso', 'Cloud Computing', 79, 'B+'],
    ],
  });

  dummy['dummy-files/bucket-akademik/KRS_Semester_5_Dummy.pdf'] = await createDummyPdfBuffer({
    title: 'Kartu Rencana Studi (KRS) — Semester Gasal',
    bucket: 'bucket-akademik',
    folder: 'Kartu_Rencana_Studi',
    lines: [
      'Nama Mahasiswa : Andi Pratama (Data Dummy)',
      'Program Studi  : Sistem Informasi S-1 (Semester 5)',
      'Daftar Mata Kuliah:',
      '1. Cloud Computing (3 SKS)',
      '2. Rekayasa Perangkat Lunak (3 SKS)',
      '3. Manajemen Proyek Sistem Informasi (3 SKS)',
    ],
  });

  // Bucket 2: bucket-dosen
  dummy['dummy-files/bucket-dosen/Profil_Dosen_Pengampu.docx'] = await createDummyDocxBuffer({
    title: 'Profil Dosen Pengampu (Dummy)',
    bucket: 'bucket-dosen',
    folder: 'Data_Dosen',
    paragraphs: [
      'Nama: Dosen Contoh Cloud Computing (Dummy)',
      'Fakultas: Ilmu Komputer | Program Studi: Sistem Informasi S-1',
      'Bidang Keahlian: Cloud Infrastructure, Distributed Storage, Security Governance.',
    ],
  });

  dummy['dummy-files/bucket-dosen/RPS_Cloud_Computing.pdf'] = await createDummyPdfBuffer({
    title: 'Rencana Pembelajaran Semester (RPS) — Cloud Computing',
    bucket: 'bucket-dosen',
    folder: 'RPS',
    lines: [
      'Kode Mata Kuliah : SI-501 | Bobot : 3 SKS',
      'Pertemuan 1-4 : Konsep Virtualisasi & Model Layanan Cloud (IaaS, PaaS, SaaS)',
      'Pertemuan 5-8 : Cloud Object Storage & Manajemen Bucket',
      'Pertemuan 9-14 : Keamanan Cloud, RLS, dan Deployment Aplikasi Web Publik',
    ],
  });

  dummy['dummy-files/bucket-dosen/Jadwal_Mengajar_Dosen.xlsx'] = await createDummyXlsxBuffer({
    sheetName: 'Jadwal_Dosen',
    rows: [
      ['Hari', 'Jam', 'Mata Kuliah', 'Ruang', 'Kelas'],
      ['Senin', '08:00 - 10:30', 'Cloud Computing', 'Lab Cloud 01', '05SIFE001'],
      ['Rabu', '13:00 - 15:30', 'Cloud Computing', 'Lab Cloud 02', '05SIFE002'],
    ],
  });

  // Bucket 3: bucket-materi
  dummy['dummy-files/bucket-materi/Modul_01_Pengantar_Cloud.pdf'] = await createDummyPdfBuffer({
    title: 'Modul 01 — Arsitektur Object Storage & Bucket',
    bucket: 'bucket-materi',
    folder: 'Modul_Kuliah',
    lines: [
      'Object Storage menyimpan data dalam bentuk objek di dalam wadah bernama Bucket.',
      'Setiap objek memiliki data biner, metadata, dan pengenal unik (key/path).',
      'Keunggulan Cloud Object Storage: skalabilitas tinggi, akses HTTP/HTTPS, dan daya tahan data.',
    ],
  });

  dummy['dummy-files/bucket-materi/Panduan_Praktikum_Cloud.docx'] = await createDummyDocxBuffer({
    title: 'Panduan Praktikum Cloud Storage (Dummy)',
    bucket: 'bucket-materi',
    folder: 'Studi_Kasus',
    paragraphs: [
      'Langkah 1: Membuat Bucket di Supabase Storage.',
      'Langkah 2: Menyusun struktur folder berdasarkan unit kerja institusi.',
      'Langkah 3: Mengonfigurasi Storage Policies dan menguji unggah/unduh file.',
    ],
  });

  dummy['dummy-files/bucket-materi/Diagram_Topologi_Cloud.jpg'] = createDummyJpgBuffer({ pattern: 'banner' });

  // Bucket 4: bucket-administrasi
  dummy['dummy-files/bucket-administrasi/SK_Kalender_Akademik_2026.pdf'] = await createDummyPdfBuffer({
    title: 'Surat Keputusan Kalender Akademik 2026/2027 (Dummy)',
    bucket: 'bucket-administrasi',
    folder: 'Kalender_Akademik',
    lines: [
      'Nomor Dokumen : 001/SK-DUM/2026 (Dokumen Simulasi)',
      'Perihal : Penetapan Jadwal Perkuliahan & Ujian Akhir Semester Gasal',
      'Periode Ujian Akhir Semester dilaksanakan sesuai jadwal resmi program studi.',
    ],
  });

  dummy['dummy-files/bucket-administrasi/Formulir_Surat_Aktif_Kuliah.docx'] = await createDummyDocxBuffer({
    title: 'Formulir Permohonan Surat Keterangan Aktif Kuliah (Dummy)',
    bucket: 'bucket-administrasi',
    folder: 'Formulir_Layanan',
    paragraphs: [
      'Nama Pemohon : [Isi Nama Mahasiswa]',
      'NIM : [Isi NIM]',
      'Keperluan : Administrasi Beasiswa / Pengajuan Praktikum.',
    ],
  });

  dummy['dummy-files/bucket-administrasi/Rekap_Anggaran_Lab_Prodi.xlsx'] = await createDummyXlsxBuffer({
    sheetName: 'Anggaran_Dummy',
    rows: [
      ['No', 'Komponen Kebutuhan Cloud', 'Estimasi Biaya/Bulan', 'Keterangan'],
      [1, 'Supabase Storage (Free Tier)', 'Rp 0', 'Kapasitas awal 1 GB'],
      [2, 'Vercel Hobby Hosting', 'Rp 0', 'Deployment otomatis GitHub'],
    ],
  });

  // Bucket 5: bucket-arsip
  dummy['dummy-files/bucket-arsip/Berita_Acara_Wisuda_2026.pdf'] = await createDummyPdfBuffer({
    title: 'Berita Acara Arsip Yudisium & Wisuda (Dummy)',
    bucket: 'bucket-arsip',
    folder: 'Arsip_Wisuda',
    lines: [
      'Arsip resmi simulasi kelulusan Program Studi Sistem Informasi.',
      'Dokumen disimpan secara terpusat di bucket-arsip agar mudah ditelusuri kembali.',
    ],
  });

  dummy['dummy-files/bucket-arsip/Arsip_Data_Alumni_2025.xlsx'] = await createDummyXlsxBuffer({
    sheetName: 'Arsip_Alumni',
    rows: [
      ['Tahun Lulus', 'NIM (Dummy)', 'Nama Alumni (Dummy)', 'Judul Tugas Akhir (Dummy)'],
      [2025, '211011400101', 'Rizky Hidayat', 'Implementasi Cloud Storage pada Arsip Kampus'],
      [2025, '211011400102', 'Dewi Lestari', 'Evaluasi Keamanan Bucket Storage Berbasis Web'],
    ],
  });

  dummy['dummy-files/bucket-arsip/Scan_Kartu_Arsip_Kampus.jpg'] = createDummyJpgBuffer({ pattern: 'card' });

  return dummy;
}

// ============================================================================
// 2. VERIFIKASI SINTAKS JAVASCRIPT & KEAMANAN SEBELUM PENGEMASAN ZIP
// ============================================================================
function verifyProjectFiles(allFiles) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bucket-verify-'));
  const jsFiles = [];

  for (const [relPath, content] of Object.entries(allFiles)) {
    const target = path.join(tmpDir, relPath);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);

    if (relPath.endsWith('.js')) {
      jsFiles.push(target);
      const text = content.toString('utf8');
      // Pastikan tidak ada token JWT / service_role asli yang tersimpan
      if (/eyJ[A-Za-z0-9_-]{20,}/.test(text)) {
        throw new Error(`Pelanggaran keamanan: ditemukan string mirip token JWT pada ${relPath}`);
      }
    }
  }

  // Cek sintaks setiap file JS menggunakan node --check
  for (const file of jsFiles) {
    execSync(`node --check "${file}"`, { stdio: 'pipe' });
  }

  fs.rmSync(tmpDir, { recursive: true, force: true });
  return jsFiles.length;
}

// ============================================================================
// 3. GENERATE ZIP SOURCE CODE LENGKAP
// ============================================================================
async function buildZip(allFiles) {
  const zip = new JSZip();
  const root = zip.folder('Bucket-Storage-UAS');

  for (const [relPath, content] of Object.entries(allFiles)) {
    root.file(relPath, content);
  }

  const zipBuffer = await zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 9 },
  });

  const zipPath = path.join(OUTPUT_DIR, 'Bucket-Storage-UAS.zip');
  fs.writeFileSync(zipPath, zipBuffer);
  return { zipPath, size: zipBuffer.length };
}

// ============================================================================
// 4. GENERATE LAPORAN DOKUMENTASI PDF (LENGKAP 14 BAGIAN + DIAGRAM VEKTOR)
// ============================================================================
function buildPdfReport() {
  return new Promise((resolve, reject) => {
    const pdfPath = path.join(OUTPUT_DIR, 'Laporan_UAS_Bucket_Storage.pdf');
    const doc = new PDFDocument({ size: 'A4', margin: 50, bufferPages: true });
    const stream = fs.createWriteStream(pdfPath);
    doc.pipe(stream);

    const GREEN = '#16A34A';
    const DARK = '#0F172A';
    const MUTED = '#475569';
    const BORDER = '#CBD5E1';

    function ensureSpace(needed = 120) {
      if (doc.y + needed > doc.page.height - 60) {
        doc.addPage();
      }
    }

    function heading(num, title) {
      ensureSpace(70);
      doc.moveDown(0.8);
      doc.fillColor(GREEN).font('Helvetica-Bold').fontSize(13).text(`${num}. ${title}`);
      doc.moveTo(50, doc.y + 2).lineTo(545, doc.y + 2).strokeColor('#E2E8F0').lineWidth(1).stroke();
      doc.moveDown(0.6);
    }

    function body(text) {
      doc.fillColor(DARK).font('Helvetica').fontSize(10.5).text(text, { align: 'justify', lineGap: 3 });
      doc.moveDown(0.5);
    }

    function bullet(text) {
      ensureSpace(26);
      doc.fillColor(DARK).font('Helvetica').fontSize(10.5).text(`•  ${text}`, { indent: 12, lineGap: 2 });
    }

    function screenshotPlaceholder(label) {
      ensureSpace(145);
      doc.moveDown(0.4);
      const y = doc.y;
      doc.roundedRect(50, y, 495, 120, 6).fillAndStroke('#F8FAFC', BORDER);
      doc.fillColor(MUTED).font('Helvetica-Bold').fontSize(10).text(label, 65, y + 42, { width: 465, align: 'center' });
      doc.font('Helvetica').fontSize(9).text('[Tempelkan hasil tangkapan layar asli Anda setelah menjalankan pengujian]', 65, y + 62, {
        width: 465,
        align: 'center',
      });
      doc.y = y + 132;
    }

    // --- HALAMAN 1: COVER LAPORAN ---
    doc.rect(0, 0, doc.page.width, 18).fill(GREEN);
    doc.moveDown(3);
    doc.fillColor(DARK).font('Helvetica-Bold').fontSize(16).text('LAPORAN PROYEK UJIAN AKHIR SEMESTER', { align: 'center' });
    doc.fontSize(13).fillColor(MUTED).text('MATA KULIAH CLOUD COMPUTING', { align: 'center' });
    doc.moveDown(2);

    doc.roundedRect(75, doc.y, 445, 76, 8).fillAndStroke('#F0FDF4', '#BBF7D0');
    doc.fillColor('#166534').font('Helvetica-Bold').fontSize(15).text(
      'RANCANG BANGUN APLIKASI WEB BUCKET STORAGE\nUNTUK PENYIMPANAN DOKUMEN INSTITUSI PENDIDIKAN',
      85,
      doc.y + 18,
      { width: 425, align: 'center' }
    );
    doc.moveDown(6);

    doc.fillColor(DARK).font('Helvetica').fontSize(11);
    const metaLines = [
      'Nama Mahasiswa   : [Isi Nama Lengkap Anda]',
      'NIM              : [Isi NIM Anda]',
      'Kelas            : [Isi Kelas Anda, mis. 05SIFE001]',
      'Program Studi    : Sistem Informasi S-1',
      'Fakultas         : Ilmu Komputer',
      'Dosen Pengampu   : Subarkah Abdullah, S.Kom., M.Kom.',
    ];
    for (const line of metaLines) {
      doc.text(line, 110, doc.y, { lineGap: 6 });
    }

    doc.moveDown(6);
    doc.fillColor(DARK).font('Helvetica-Bold').fontSize(12).text('UNIVERSITAS PAMULANG', { align: 'center' });
    doc.font('Helvetica').fontSize(10.5).fillColor(MUTED).text('Tangerang Selatan — Tahun Akademik 2026/2027', { align: 'center' });
    doc.rect(0, doc.page.height - 14, doc.page.width, 14).fill(GREEN);

    // --- HALAMAN 2: BAB 1 - 5 ---
    doc.addPage();
    heading('1', 'Pendahuluan');
    body(
      'Institusi pendidikan mengelola beragam dokumen penting setiap semester, mulai dari data mahasiswa, berkas pengajaran dosen, materi perkuliahan, surat administrasi, hingga arsip akademik. Apabila dokumen tersebut masih disimpan secara terpisah di komputer masing-masing unit kerja, proses pencarian, pencadangan, dan berbagi dokumen menjadi lambat serta rawan kehilangan data. Melalui pendekatan Cloud Computing, pengelolaan dokumen dipusatkan pada sistem Bucket Storage berbasis web yang terstruktur dan dapat diakses secara daring.'
    );

    heading('2', 'Tujuan Pembuatan Aplikasi');
    bullet('Membangun aplikasi web Bucket Storage berbasis cloud yang aktif dan fungsional.');
    bullet('Mengimplementasikan minimal 5 bucket sesuai pengelompokan dokumen institusi.');
    bullet('Menyusun struktur folder sistematis pada setiap bucket agar file mudah dikelola.');
    bullet('Menyediakan fitur unggah file (tombol dan drag-and-drop), pratinjau, unduh, serta pencarian dokumen.');
    bullet('Melakukan deployment aplikasi ke cloud server (Vercel) agar dapat diakses melalui URL publik.');
    doc.moveDown(0.5);

    heading('3', 'Analisis Kebutuhan Sistem');
    body('Berdasarkan soal UAS, kebutuhan fungsional dan non-fungsional sistem dirinci sebagai berikut:');
    bullet('Manajemen Bucket: Membuat bucket, menampilkan daftar & jumlah file, memilih bucket aktif, dan menghapus bucket.');
    bullet('Manajemen Folder: Membuat folder terstruktur di tiap bucket dan navigasi breadcrumb.');
    bullet('Manajemen File: Mengunggah file berformat PDF, DOCX, XLSX, dan JPG minimal 3 file per bucket.');
    bullet('Pencarian Dokumen: Mencari file berdasarkan kata kunci nama file pada bucket aktif maupun lintas semua bucket.');
    bullet('Keamanan: Memisahkan anon/publishable key di frontend dengan service_role key di backend serverless, serta menggunakan data dummy akademik.');
    doc.moveDown(0.5);

    heading('4', 'Teknologi yang Digunakan');
    bullet('Frontend: HTML5, CSS3, dan JavaScript (Vanilla ES6) agar ringan dan mudah dipahami.');
    bullet('Backend / Serverless API: Node.js & Express (lokal) serta Vercel Serverless Functions (produksi).');
    bullet('Cloud Object Storage: Supabase Storage untuk penyimpanan file fisik di cloud.');
    bullet('Cloud Database: Supabase PostgreSQL untuk tabel metadata buckets, folders, dan files.');
    bullet('Hosting & Code Editor: Vercel untuk deployment publik, Visual Studio Code untuk pengembangan.');
    doc.moveDown(0.5);

    // --- DIAGRAM ARSITEKTUR SISTEM ---
    heading('5', 'Diagram Arsitektur Sistem Cloud Computing');
    body('Berikut alur arsitektur komunikasi antara browser pengguna, backend Vercel API, dan layanan Cloud Supabase:');
    ensureSpace(210);
    const diagY = doc.y + 4;
    doc.roundedRect(50, diagY, 495, 185, 6).fillAndStroke('#F8FAFC', BORDER);

    // Box 1: Frontend
    doc.roundedRect(65, diagY + 25, 130, 110, 5).fillAndStroke('#FFFFFF', GREEN);
    doc.rect(65, diagY + 25, 130, 24).fill(GREEN);
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9).text('1. Frontend Web', 70, diagY + 33, { width: 120, align: 'center' });
    doc.fillColor(DARK).font('Helvetica').fontSize(8.5).text('HTML / CSS / JS\n- Dashboard Bucket\n- Drag & Drop Upload\n- Pencarian & Preview\n(Memakai Anon Key)', 72, diagY + 56, { width: 116 });

    // Box 2: Backend Vercel
    doc.roundedRect(232, diagY + 25, 130, 110, 5).fillAndStroke('#FFFFFF', DARK);
    doc.rect(232, diagY + 25, 130, 24).fill(DARK);
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9).text('2. Vercel Backend API', 237, diagY + 33, { width: 120, align: 'center' });
    doc.fillColor(DARK).font('Helvetica').fontSize(8.5).text('Node.js Serverless\n- GET /api/config\n- POST /api/buckets\n- DELETE /api/buckets\n(Service Role Key Aman)', 239, diagY + 56, { width: 116 });

    // Box 3: Supabase Cloud
    doc.roundedRect(400, diagY + 25, 130, 110, 5).fillAndStroke('#FFFFFF', '#15803D');
    doc.rect(400, diagY + 25, 130, 24).fill('#15803D');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9).text('3. Supabase Cloud', 405, diagY + 33, { width: 120, align: 'center' });
    doc.fillColor(DARK).font('Helvetica').fontSize(8.5).text('Supabase Storage:\n5 Bucket & Objek File\n\nSupabase PostgreSQL:\nTabel buckets, folders, files', 407, diagY + 56, { width: 116 });

    // Arrows
    doc.moveTo(195, diagY + 80).lineTo(230, diagY + 80).strokeColor(DARK).lineWidth(1.5).stroke();
    doc.moveTo(362, diagY + 80).lineTo(398, diagY + 80).strokeColor(DARK).lineWidth(1.5).stroke();
    doc.moveTo(130, diagY + 135).lineTo(130, diagY + 158).lineTo(465, diagY + 158).lineTo(465, diagY + 137).strokeColor(GREEN).lineWidth(1.5).stroke();
    doc.fillColor('#166534').font('Helvetica-Bold').fontSize(8.5).text('Upload, Download & Pencarian File via Supabase SDK', 145, diagY + 163, { width: 300, align: 'center' });

    doc.y = diagY + 198;

    // --- BAB 6 - 13 ---
    heading('6', 'Penjelasan Setiap Komponen Aplikasi');
    bullet('index.html & css/style.css: Mengatur antarmuka dashboard dengan tema hijau, putih, dan abu-abu, mencakup sidebar bucket, toolbar, dropzone unggah, tabel file, dan modal pratinjau.');
    bullet('js/config.js & js/supabase-client.js: Memuat kunci publik dari /api/config lalu berkomunikasi dengan Supabase Storage dan PostgreSQL.');
    bullet('js/app.js: Mengatur state aplikasi, navigasi folder, drag-and-drop upload, pencarian kata kunci, dan pratinjau file.');
    bullet('api/buckets.js & server.js: Menangani pembuatan dan penghapusan bucket di Supabase Storage memakai SUPABASE_SERVICE_ROLE_KEY di sisi server.');
    bullet('supabase/schema.sql & storage-policies.sql: Mendefinisikan tabel relasional serta kebijakan Row Level Security (RLS) dan Storage Policies.');
    doc.moveDown(0.4);

    heading('7', 'Implementasi Lima Bucket Wajib');
    body('Lima bucket wajib dibuat sesuai ketentuan soal UAS:');
    bullet('1. bucket-akademik — Penyimpanan data mahasiswa');
    bullet('2. bucket-dosen — Penyimpanan data dosen');
    bullet('3. bucket-materi — Penyimpanan materi perkuliahan');
    bullet('4. bucket-administrasi — Dokumen administrasi');
    bullet('5. bucket-arsip — Penyimpanan arsip akademik');
    screenshotPlaceholder('Gambar 7.1 — Screenshot Daftar 5 Bucket di Aplikasi & Dashboard Supabase Storage');

    heading('8', 'Implementasi Struktur Folder');
    body('Setiap bucket dilengkapi folder terstruktur, antara lain:');
    bullet('bucket-akademik: Data_Mahasiswa, Data_Nilai, Kartu_Rencana_Studi, Transkrip_Nilai');
    bullet('bucket-dosen: Data_Dosen, RPS, Materi_Pengajaran');
    bullet('bucket-materi: Modul_Kuliah, Slide_Presentasi, Studi_Kasus');
    bullet('bucket-administrasi: Surat_Keputusan, Kalender_Akademik, Formulir_Layanan');
    bullet('bucket-arsip: Arsip_Wisuda, Arsip_Skripsi, Laporan_Akreditasi');
    screenshotPlaceholder('Gambar 8.1 — Screenshot Struktur Folder di Dalam Bucket');

    heading('9', 'Implementasi Upload File (Minimal 3 File per Bucket)');
    body('Pengguna dapat mengunggah file berformat PDF, DOCX, XLSX, dan JPG melalui tombol "Unggah file" maupun fitur drag-and-drop pada area dropzone. File biner tersimpan pada Supabase Storage dan metadata tercatat pada tabel public.files. Paket proyek juga menyediakan 15 file dummy siap uji di folder dummy-files/.');
    screenshotPlaceholder('Gambar 9.1 — Screenshot Proses Upload & Daftar File (PDF, DOCX, XLSX, JPG)');

    heading('10', 'Pengujian Fitur Pencarian');
    body('Pengujian fitur pencarian dilakukan dengan mengetikkan kata kunci nama dokumen pada kolom pencarian (cakupan "Semua bucket" maupun "Bucket aktif"). Query menggunakan operator ILIKE pada kolom file_name di PostgreSQL sehingga hasil tampil akurat sesuai kata kunci.');
    screenshotPlaceholder('Gambar 10.1 — Screenshot Hasil Pengujian Pencarian File');

    heading('11', 'Proses Deployment ke Vercel');
    bullet('1. Menyiapkan repository GitHub dan mengunggah source code (tanpa file .env).');
    bullet('2. Menghubungkan repository GitHub ke dashboard Vercel.');
    bullet('3. Mengatur Environment Variables (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY).');
    bullet('4. Menjalankan proses deploy hingga muncul URL publik dan melakukan pengujian akses publik.');
    body('URL Publik Aplikasi: [Isi URL Vercel Anda setelah deploy berhasil, mis. https://bucket-storage-uas.vercel.app]');
    screenshotPlaceholder('Gambar 11.1 — Screenshot Dashboard Vercel & Aplikasi Aktif di URL Publik');

    heading('12', 'Analisis Keamanan Cloud');
    body(
      'Aplikasi memisahkan Supabase Anon Key (publik, diawasi RLS dan Storage Policies) dengan Supabase Service Role Key (rahasia, hanya di backend serverless). Karena aplikasi ini ditujukan sebagai simulasi akses publik sesuai soal UAS, data yang digunakan wajib berupa data dummy akademik agar tidak terjadi kebocoran informasi pribadi.'
    );

    heading('13', 'Kesimpulan');
    body(
      'Aplikasi web Bucket Storage berhasil dirancang dan dibangun dengan integrasi Supabase Storage, Supabase PostgreSQL, dan arsitektur deployment Vercel. Seluruh kebutuhan fungsional — meliputi pengelolaan 5 bucket wajib, struktur folder, unggah file multi-format (PDF, DOCX, XLSX, JPG), fitur pencarian, serta akses publik — dapat berfungsi secara terpusat dan terstruktur.'
    );

    doc.end();
    stream.on('finish', () => {
      const stat = fs.statSync(pdfPath);
      resolve({ pdfPath, size: stat.size });
    });
    stream.on('error', reject);
  });
}

// ============================================================================
// 5. GENERATE LAPORAN DOKUMENTASI DOCX (EDITABLE OLEH MAHASISWA)
// ============================================================================
async function buildDocxReport() {
  const diagPng = createArchitecturePngBuffer();

  const makeHeading = (text) =>
    new Paragraph({
      text,
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 320, after: 140 },
    });

  const makeBody = (text) =>
    new Paragraph({
      children: [new TextRun({ text, size: 22 })],
      spacing: { after: 140 },
    });

  const makeBullet = (text) =>
    new Paragraph({
      text,
      bullet: { level: 0 },
      spacing: { after: 80 },
    });

  const makeScreenshotBox = (caption) =>
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [
        new TableRow({
          children: [
            new TableCell({
              borders: {
                top: { style: BorderStyle.DASHED, size: 6, color: '94A3B8' },
                bottom: { style: BorderStyle.DASHED, size: 6, color: '94A3B8' },
                left: { style: BorderStyle.DASHED, size: 6, color: '94A3B8' },
                right: { style: BorderStyle.DASHED, size: 6, color: '94A3B8' },
              },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 300, after: 120 },
                  children: [new TextRun({ text: caption, bold: true, size: 20, color: '334155' })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 300 },
                  children: [
                    new TextRun({
                      text: '[Tempelkan tangkapan layar asli Anda di kotak ini setelah menjalankan pengujian]',
                      italics: true,
                      size: 18,
                      color: '64748B',
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      ],
    });

  const doc = new Document({
    sections: [
      {
        children: [
          // Cover
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 800, after: 160 },
            children: [new TextRun({ text: 'LAPORAN PROYEK UJIAN AKHIR SEMESTER', bold: true, size: 32 })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
            children: [new TextRun({ text: 'MATA KULIAH CLOUD COMPUTING', bold: true, size: 26, color: '16A34A' })],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 600 },
            children: [
              new TextRun({
                text: 'RANCANG BANGUN APLIKASI WEB BUCKET STORAGE UNTUK PENYIMPANAN DOKUMEN INSTITUSI PENDIDIKAN',
                bold: true,
                size: 26,
              }),
            ],
          }),
          makeBody('Nama Mahasiswa   : [Isi Nama Lengkap Anda]'),
          makeBody('NIM              : [Isi NIM Anda]'),
          makeBody('Kelas            : [Isi Kelas Anda]'),
          makeBody('Program Studi    : Sistem Informasi S-1'),
          makeBody('Fakultas         : Ilmu Komputer'),
          makeBody('Dosen Pengampu   : Subarkah Abdullah, S.Kom., M.Kom.'),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 1200, after: 400 },
            pageBreakBefore: false,
            children: [
              new TextRun({ text: 'UNIVERSITAS PAMULANG\nTangerang Selatan — Tahun Akademik 2026/2027', bold: true, size: 24 }),
            ],
          }),

          // Bab 1
          new Paragraph({ pageBreakBefore: true, text: '1. Pendahuluan', heading: HeadingLevel.HEADING_1 }),
          makeBody(
            'Institusi pendidikan membutuhkan sistem penyimpanan data terpusat berbasis cloud untuk mengelola dokumen mahasiswa, dokumen dosen, materi perkuliahan, surat administrasi, serta arsip akademik. Aplikasi Bucket Storage dirancang untuk menggantikan penyimpanan lokal yang terpisah-pisah sehingga pencarian, pengelolaan folder, dan akses dokumen menjadi lebih efisien.'
          ),

          makeHeading('2. Tujuan Pembuatan Aplikasi'),
          makeBullet('Membangun aplikasi web Bucket Storage berbasis Cloud Computing menggunakan Supabase Storage & Database.'),
          makeBullet('Menyediakan minimal 5 bucket wajib sesuai fungsi dokumen institusi.'),
          makeBullet('Membangun struktur folder yang rapi dan mendukung unggah file PDF, DOCX, XLSX, dan JPG.'),
          makeBullet('Mengimplementasikan fitur pencarian dokumen cepat serta deployment publik melalui Vercel.'),

          makeHeading('3. Analisis Kebutuhan Sistem'),
          makeBullet('Manajemen Bucket: Buat bucket, lihat daftar bucket beserta jumlah file, buka bucket, dan hapus bucket.'),
          makeBullet('Manajemen Folder: Buat folder berstruktur, navigasi breadcrumb, dan hapus folder.'),
          makeBullet('Upload & Akses File: Unggah lewat tombol atau drag-and-drop, pratinjau file, dan unduh file.'),
          makeBullet('Pencarian: Pencarian file berdasarkan nama di bucket aktif maupun di seluruh bucket.'),

          makeHeading('4. Teknologi yang Digunakan'),
          makeBullet('Frontend: HTML5, CSS3, JavaScript'),
          makeBullet('Backend API: Node.js, Express, Vercel Serverless Functions'),
          makeBullet('Cloud Storage & Database: Supabase Storage & Supabase PostgreSQL'),
          makeBullet('Hosting & Editor: Vercel & Visual Studio Code'),

          makeHeading('5. Diagram Arsitektur Sistem Cloud Computing'),
          makeBody('Gambar berikut menjelaskan alur komunikasi antara browser, backend Vercel API, dan Cloud Supabase:'),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 200 },
            children: [
              new ImageRun({
                data: diagPng,
                transformation: { width: 520, height: 196 },
              }),
            ],
          }),

          makeHeading('6. Penjelasan Setiap Komponen Aplikasi'),
          makeBullet('index.html & css/style.css: Dashboard Bucket Storage bertema hijau, putih, dan abu-abu.'),
          makeBullet('js/config.js & js/supabase-client.js: Menghubungkan browser ke Supabase SDK menggunakan Anon Key publik.'),
          makeBullet('js/app.js: Mengatur interaksi dashboard, navigasi folder, upload drag-and-drop, preview, dan pencarian.'),
          makeBullet('api/buckets.js & server.js: API server yang mengamankan SUPABASE_SERVICE_ROLE_KEY untuk membuat dan menghapus bucket.'),

          makeHeading('7. Implementasi Lima Bucket Wajib'),
          makeBullet('bucket-akademik — Penyimpanan data mahasiswa'),
          makeBullet('bucket-dosen — Penyimpanan data dosen'),
          makeBullet('bucket-materi — Penyimpanan materi perkuliahan'),
          makeBullet('bucket-administrasi — Dokumen administrasi'),
          makeBullet('bucket-arsip — Penyimpanan arsip akademik'),
          makeScreenshotBox('Gambar 7.1 — Screenshot 5 Bucket Wajib di Aplikasi & Supabase Storage'),

          makeHeading('8. Implementasi Struktur Folder'),
          makeBody('Setiap bucket memiliki folder terstruktur (Data_Mahasiswa, Data_Nilai, KRS, Transkrip_Nilai, Data_Dosen, RPS, Materi_Pengajaran, dan folder relevan pada 3 bucket lainnya).'),
          makeScreenshotBox('Gambar 8.1 — Screenshot Struktur Folder per Bucket'),

          makeHeading('9. Implementasi Upload File'),
          makeBody('Minimal 3 file dummy per bucket (total 15 file format PDF, DOCX, XLSX, JPG) diunggah ke folder yang sesuai melalui tombol Unggah file maupun drag-and-drop.'),
          makeScreenshotBox('Gambar 9.1 — Screenshot Daftar File yang Berhasil Diunggah'),

          makeHeading('10. Pengujian Fitur Pencarian'),
          makeBody('Pengujian pencarian dilakukan dengan memasukkan kata kunci nama dokumen (contoh: KRS, RPS, Wisuda) untuk memastikan hasil sesuai kata kunci.'),
          makeScreenshotBox('Gambar 10.1 — Screenshot Hasil Pengujian Pencarian Dokumen'),

          makeHeading('11. Proses Deployment ke Vercel'),
          makeBody('URL Publik Vercel: [Isi URL aplikasi Anda setelah deploy selesai]'),
          makeScreenshotBox('Gambar 11.1 — Screenshot Dashboard Vercel & Pengujian URL Publik'),

          makeHeading('12. Kesimpulan'),
          makeBody(
            'Aplikasi Bucket Storage berbasis Supabase dan Vercel telah dibangun sesuai seluruh persyaratan UAS Cloud Computing. Pemisahan Anon Key pada frontend dan Service Role Key pada backend serverless memastikan pengelolaan bucket berjalan aman serta siap digunakan untuk simulasi penyimpanan dokumen institusi pendidikan.'
          ),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const docxPath = path.join(OUTPUT_DIR, 'Laporan_UAS_Bucket_Storage.docx');
  fs.writeFileSync(docxPath, buffer);
  return { docxPath, size: buffer.length };
}

// ============================================================================
// EKSEKUSI UTAMA
// ============================================================================
async function main() {
  console.log('1. Menyiapkan source code lengkap Bucket-Storage-UAS...');
  const projectFiles = getProjectFiles();

  console.log('2. Membuat 15 file dummy akademik (PDF, DOCX, XLSX, JPG)...');
  const dummyFiles = await buildDummyFiles();

  const allFiles = { ...projectFiles, ...dummyFiles };

  console.log('3. Memverifikasi sintaks JS & aturan keamanan...');
  const verifiedJsCount = verifyProjectFiles(allFiles);
  console.log(`   -> ${verifiedJsCount} file JavaScript lolos node --check, 0 secret key ditemukan.`);

  console.log('4. Mengemas Bucket-Storage-UAS.zip...');
  const zipRes = await buildZip(allFiles);
  console.log(`   -> ${zipRes.zipPath} (${zipRes.size} bytes)`);

  console.log('5. Membuat Laporan_UAS_Bucket_Storage.pdf...');
  const pdfRes = await buildPdfReport();
  console.log(`   -> ${pdfRes.pdfPath} (${pdfRes.size} bytes)`);

  console.log('6. Membuat Laporan_UAS_Bucket_Storage.docx...');
  const docxRes = await buildDocxReport();
  console.log(`   -> ${docxRes.docxPath} (${docxRes.size} bytes)`);
}

main().catch((err) => {
  console.error('Gagal membangun deliverables:', err);
  process.exit(1);
});
