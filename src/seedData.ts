export interface BucketItem {
  name: string;
  description: string;
  createdAt: string;
}

export interface FolderItem {
  id: string;
  bucketName: string;
  name: string;
  parentPath: string;
  fullPath: string;
}

export interface FileItem {
  id: string;
  bucketName: string;
  folderPath: string;
  fileName: string;
  fileType: 'PDF' | 'DOCX' | 'XLSX' | 'JPG';
  fileSize: number;
  createdAt: string;
  previewUrl?: string;
  fileDataUrl?: string;
  sampleContent?: string;
  uploadedBy?: string;
}

export const INITIAL_BUCKETS: BucketItem[] = [
  {
    name: 'bucket-akademik',
    description: 'Penyimpanan data mahasiswa, registrasi, nilai mata kuliah, dan KRS',
    createdAt: '2026-12-01T08:00:00Z',
  },
  {
    name: 'bucket-dosen',
    description: 'Penyimpanan direktori dosen, RPS semester, dan jadwal bimbingan',
    createdAt: '2026-12-01T08:01:00Z',
  },
  {
    name: 'bucket-materi',
    description: 'Penyimpanan modul praktikum, diagram arsitektur, dan studi kasus',
    createdAt: '2026-12-01T08:02:00Z',
  },
  {
    name: 'bucket-administrasi',
    description: 'Pedoman tata tertib, templat layanan surat, dan inventaris lab',
    createdAt: '2026-12-01T08:03:00Z',
  },
  {
    name: 'bucket-arsip',
    description: 'Arsip judul skripsi, notulen yudisium, dan audit mutu internal',
    createdAt: '2026-12-01T08:04:00Z',
  },
];

export const INITIAL_FOLDERS: FolderItem[] = [
  // bucket-akademik (4 folders)
  { id: 'f1', bucketName: 'bucket-akademik', name: 'Data_Mahasiswa', parentPath: '', fullPath: 'Data_Mahasiswa' },
  { id: 'f2', bucketName: 'bucket-akademik', name: 'Data_Nilai', parentPath: '', fullPath: 'Data_Nilai' },
  { id: 'f3', bucketName: 'bucket-akademik', name: 'Kartu_Rencana_Studi', parentPath: '', fullPath: 'Kartu_Rencana_Studi' },
  { id: 'f4', bucketName: 'bucket-akademik', name: 'Transkrip_Nilai', parentPath: '', fullPath: 'Transkrip_Nilai' },

  // bucket-dosen (3 folders)
  { id: 'f5', bucketName: 'bucket-dosen', name: 'Data_Dosen', parentPath: '', fullPath: 'Data_Dosen' },
  { id: 'f6', bucketName: 'bucket-dosen', name: 'RPS', parentPath: '', fullPath: 'RPS' },
  { id: 'f7', bucketName: 'bucket-dosen', name: 'Materi_Pengajaran', parentPath: '', fullPath: 'Materi_Pengajaran' },

  // bucket-materi (3 folders)
  { id: 'f8', bucketName: 'bucket-materi', name: 'Modul_Kuliah', parentPath: '', fullPath: 'Modul_Kuliah' },
  { id: 'f9', bucketName: 'bucket-materi', name: 'Slide_Presentasi', parentPath: '', fullPath: 'Slide_Presentasi' },
  { id: 'f10', bucketName: 'bucket-materi', name: 'Studi_Kasus', parentPath: '', fullPath: 'Studi_Kasus' },

  // bucket-administrasi (3 folders)
  { id: 'f11', bucketName: 'bucket-administrasi', name: 'Tata_Tertib_Akademik', parentPath: '', fullPath: 'Tata_Tertib_Akademik' },
  { id: 'f12', bucketName: 'bucket-administrasi', name: 'Layanan_Surat', parentPath: '', fullPath: 'Layanan_Surat' },
  { id: 'f13', bucketName: 'bucket-administrasi', name: 'Perencanaan_Lab', parentPath: '', fullPath: 'Perencanaan_Lab' },

  // bucket-arsip (3 folders)
  { id: 'f14', bucketName: 'bucket-arsip', name: 'Dokumen_Skripsi', parentPath: '', fullPath: 'Dokumen_Skripsi' },
  { id: 'f15', bucketName: 'bucket-arsip', name: 'Yudisium_Fakultas', parentPath: '', fullPath: 'Yudisium_Fakultas' },
  { id: 'f16', bucketName: 'bucket-arsip', name: 'Audit_Mutu', parentPath: '', fullPath: 'Audit_Mutu' },
];

export const INITIAL_FILES: FileItem[] = [
  // bucket-akademik (5 files across all 4 folders)
  {
    id: 'file-1',
    bucketName: 'bucket-akademik',
    folderPath: 'Data_Mahasiswa',
    fileName: 'Rekap_Registrasi_Mahasiswa_Baru_2026.xlsx',
    fileType: 'XLSX',
    fileSize: 148200,
    createdAt: '2026-12-08T08:15:00Z',
    sampleContent:
      'Rekap Registrasi Ulang Mahasiswa Prodi Sistem Informasi S-1 (Simulasi)\nTotal Aktif Reguler: 412 Mahasiswa | Kelas Karyawan: 185 Mahasiswa.',
  },
  {
    id: 'file-2',
    bucketName: 'bucket-akademik',
    folderPath: 'Data_Mahasiswa',
    fileName: 'Foto_Kegiatan_Orientasi_SI.jpg',
    fileType: 'JPG',
    fileSize: 324600,
    createdAt: '2026-12-08T08:40:00Z',
    sampleContent:
      'Dokumentasi Pengenalan Kehidupan Kampus Prodi Sistem Informasi Fakultas Ilmu Komputer.',
  },
  {
    id: 'file-3',
    bucketName: 'bucket-akademik',
    folderPath: 'Data_Nilai',
    fileName: 'Daftar_Nilai_Akhir_Basis_Data.xlsx',
    fileType: 'XLSX',
    fileSize: 96400,
    createdAt: '2026-12-08T09:10:00Z',
    sampleContent:
      'Daftar Nilai Mata Kuliah Basis Data Lanjut (Dummy)\nKelas 05SIFE001: Rata-rata Nilai 83.4 (Grade A-).',
  },
  {
    id: 'file-4',
    bucketName: 'bucket-akademik',
    folderPath: 'Kartu_Rencana_Studi',
    fileName: 'KRS_Disetujui_Semester_5_Gasal.pdf',
    fileType: 'PDF',
    fileSize: 189500,
    createdAt: '2026-12-08T09:35:00Z',
    sampleContent:
      'Kartu Rencana Studi Tervalidasi Dosen PA — Total Beban Studi: 21 SKS (Cloud Computing, Analisis Desain Sistem, Manajemen Proyek).',
  },
  {
    id: 'file-5',
    bucketName: 'bucket-akademik',
    folderPath: 'Transkrip_Nilai',
    fileName: 'Ringkasan_IPK_Semester_1_sd_4.pdf',
    fileType: 'PDF',
    fileSize: 164800,
    createdAt: '2026-12-08T10:00:00Z',
    sampleContent:
      'Ringkasan Kemajuan Studi Mahasiswa (Dummy) — SKS Lulus: 87 SKS | IPK Kumulatif: 3.81.',
  },

  // bucket-dosen (4 files across all 3 folders)
  {
    id: 'file-6',
    bucketName: 'bucket-dosen',
    folderPath: 'Data_Dosen',
    fileName: 'Direktori_Dosen_Tetap_Ilkom.docx',
    fileType: 'DOCX',
    fileSize: 64200,
    createdAt: '2026-12-08T11:00:00Z',
    sampleContent:
      'Direktori Pengajar Tetap Fakultas Ilmu Komputer — Konsentrasi Komputasi Awan, Keamanan Jaringan, dan Sistem Informasi.',
  },
  {
    id: 'file-7',
    bucketName: 'bucket-dosen',
    folderPath: 'RPS',
    fileName: 'RPS_Arsitektur_Enterprise_2026.pdf',
    fileType: 'PDF',
    fileSize: 112300,
    createdAt: '2026-12-08T11:20:00Z',
    sampleContent:
      'Rencana Pembelajaran Semester Arsitektur Enterprise (TOGAF, Integrasi Layanan Cloud, dan Tata Kelola TI).',
  },
  {
    id: 'file-8',
    bucketName: 'bucket-dosen',
    folderPath: 'RPS',
    fileName: 'Rubrik_Penilaian_Proyek_Akhir.pdf',
    fileType: 'PDF',
    fileSize: 88900,
    createdAt: '2026-12-08T11:45:00Z',
    sampleContent:
      'Pedoman Rubrik Penilaian Proyek Praktikum: Arsitektur Bucket (15%), Struktur Folder (20%), Upload (15%), Pencarian (20%), Deployment (30%).',
  },
  {
    id: 'file-9',
    bucketName: 'bucket-dosen',
    folderPath: 'Materi_Pengajaran',
    fileName: 'Jadwal_Bimbingan_Akademik_Gasal.xlsx',
    fileType: 'XLSX',
    fileSize: 42150,
    createdAt: '2026-12-08T13:15:00Z',
    sampleContent:
      'Jadwal Konsultasi Pembimbing Akademik: Selasa & Kamis Pukul 10:00 - 14:00 WIB.',
  },

  // bucket-materi (4 files across all 3 folders)
  {
    id: 'file-10',
    bucketName: 'bucket-materi',
    folderPath: 'Modul_Kuliah',
    fileName: 'Modul_Praktikum_Container_Docker.pdf',
    fileType: 'PDF',
    fileSize: 418500,
    createdAt: '2026-12-09T08:10:00Z',
    sampleContent:
      'Modul Praktikum: Pengemasan Aplikasi Web ke dalam Container dan Deployment Berbasis Cloud.',
  },
  {
    id: 'file-11',
    bucketName: 'bucket-materi',
    folderPath: 'Slide_Presentasi',
    fileName: 'Arsitektur_Serverless_Microservices.jpg',
    fileType: 'JPG',
    fileSize: 274900,
    createdAt: '2026-12-09T08:30:00Z',
    sampleContent:
      'Diagram Referensi Arsitektur Serverless & Object Storage untuk Sistem Informasi Perguruan Tinggi.',
  },
  {
    id: 'file-12',
    bucketName: 'bucket-materi',
    folderPath: 'Studi_Kasus',
    fileName: 'Studi_Kasus_Migrasi_Cloud_Kampus.docx',
    fileType: 'DOCX',
    fileSize: 156800,
    createdAt: '2026-12-09T09:05:00Z',
    sampleContent:
      'Analisis Migrasi Arsip Lokal ke Penyimpanan Cloud Terstruktur dengan Kontrol Akses Per Pengguna.',
  },
  {
    id: 'file-13',
    bucketName: 'bucket-materi',
    folderPath: 'Studi_Kasus',
    fileName: 'Simulasi_Biaya_Server_Cloud.xlsx',
    fileType: 'XLSX',
    fileSize: 79400,
    createdAt: '2026-12-09T09:40:00Z',
    sampleContent:
      'Perbandingan Estimasi Biaya Cloud Storage Free Tier vs Paket Institusi untuk Penyimpanan Dokumen Akademik.',
  },

  // bucket-administrasi (3 files across all 3 folders)
  {
    id: 'file-14',
    bucketName: 'bucket-administrasi',
    folderPath: 'Tata_Tertib_Akademik',
    fileName: 'Pedoman_Etika_Akademik_Mahasiswa.pdf',
    fileType: 'PDF',
    fileSize: 54600,
    createdAt: '2026-12-10T08:15:00Z',
    sampleContent:
      'Pedoman Tata Tertib Perkuliahan, Etika Laboratorium Komputer, dan Pelaksanaan Ujian Akhir Semester.',
  },
  {
    id: 'file-15',
    bucketName: 'bucket-administrasi',
    folderPath: 'Layanan_Surat',
    fileName: 'Template_Pengajuan_Izin_Magang.docx',
    fileType: 'DOCX',
    fileSize: 33400,
    createdAt: '2026-12-10T08:45:00Z',
    sampleContent:
      'Templat Surat Permohonan Kerja Praktek / Magang Industri Program Studi Sistem Informasi S-1.',
  },
  {
    id: 'file-16',
    bucketName: 'bucket-administrasi',
    folderPath: 'Perencanaan_Lab',
    fileName: 'Inventaris_Perangkat_Lab_Komputer.xlsx',
    fileType: 'XLSX',
    fileSize: 28900,
    createdAt: '2026-12-10T09:10:00Z',
    sampleContent:
      'Daftar Inventaris Workstation, Router Lab Cloud, dan Perangkat Jaringan Laboratorium Ilmu Komputer.',
  },

  // bucket-arsip (3 files across all 3 folders)
  {
    id: 'file-17',
    bucketName: 'bucket-arsip',
    folderPath: 'Dokumen_Skripsi',
    fileName: 'Daftar_Judul_Skripsi_Disetujui_2026.xlsx',
    fileType: 'XLSX',
    fileSize: 47200,
    createdAt: '2026-12-10T10:05:00Z',
    sampleContent:
      'Rekap Judul Tugas Akhir & Skripsi Mahasiswa Sistem Informasi Bidang Cloud Computing & Keamanan Data.',
  },
  {
    id: 'file-18',
    bucketName: 'bucket-arsip',
    folderPath: 'Yudisium_Fakultas',
    fileName: 'Notulen_Rapat_Yudisium_Gasal.docx',
    fileType: 'DOCX',
    fileSize: 39800,
    createdAt: '2026-12-10T10:25:00Z',
    sampleContent:
      'Notulen Rapat Penetapan Kelulusan Yudisium Fakultas Ilmu Komputer (Dokumen Simulasi Arsip).',
  },
  {
    id: 'file-19',
    bucketName: 'bucket-arsip',
    folderPath: 'Audit_Mutu',
    fileName: 'Laporan_Audit_Mutu_Internal_SI.pdf',
    fileType: 'PDF',
    fileSize: 73500,
    createdAt: '2026-12-10T10:50:00Z',
    sampleContent:
      'Ringkasan Hasil Evaluasi Audit Mutu Internal Program Studi Sistem Informasi Tahun Akademik 2026.',
  },
];
