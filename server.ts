import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import {
  INITIAL_BUCKETS,
  INITIAL_FILES,
  INITIAL_FOLDERS,
  type BucketItem,
  type FileItem,
  type FolderItem,
} from './src/seedData.ts';

interface WorkspaceStore {
  buckets: BucketItem[];
  folders: FolderItem[];
  files: FileItem[];
  deletedBucketNames: string[];
  deletedFolderIds: string[];
  deletedFileIds: string[];
  revision: number;
}

interface StoredEmailAccount {
  uid: string;
  email: string;
  displayName: string;
  saltHex: string;
  hashHex: string;
  createdAt: string;
}

interface AccountsStore {
  accounts: StoredEmailAccount[];
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), '.data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const WORKSPACE_FILE = path.join(DATA_DIR, 'shared-workspace.json');
const ACCOUNTS_FILE = path.join(DATA_DIR, 'accounts.json');
const MAX_TOMBSTONES = 500;

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function createInitialWorkspace(): WorkspaceStore {
  return {
    buckets: [...INITIAL_BUCKETS],
    folders: [...INITIAL_FOLDERS],
    files: [...INITIAL_FILES],
    deletedBucketNames: [],
    deletedFolderIds: [],
    deletedFileIds: [],
    revision: 1,
  };
}

function readWorkspace(): WorkspaceStore {
  ensureDirs();
  try {
    if (fs.existsSync(WORKSPACE_FILE)) {
      const raw = fs.readFileSync(WORKSPACE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<WorkspaceStore>;
      if (Array.isArray(parsed.buckets) && Array.isArray(parsed.folders) && Array.isArray(parsed.files)) {
        return {
          buckets: parsed.buckets,
          folders: parsed.folders,
          files: parsed.files,
          deletedBucketNames: Array.isArray(parsed.deletedBucketNames) ? parsed.deletedBucketNames : [],
          deletedFolderIds: Array.isArray(parsed.deletedFolderIds) ? parsed.deletedFolderIds : [],
          deletedFileIds: Array.isArray(parsed.deletedFileIds) ? parsed.deletedFileIds : [],
          revision: typeof parsed.revision === 'number' ? parsed.revision : 1,
        };
      }
    }
  } catch (err) {
    console.error('Gagal membaca workspace bersama, membuat ulang data awal:', err);
  }
  const initial = createInitialWorkspace();
  writeWorkspace(initial);
  return initial;
}

function writeWorkspace(store: WorkspaceStore) {
  ensureDirs();
  fs.writeFileSync(WORKSPACE_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function pushTombstones(existing: string[], additions: string[]): string[] {
  const merged = Array.from(new Set([...existing, ...additions]));
  return merged.slice(-MAX_TOMBSTONES);
}

function readAccounts(): AccountsStore {
  ensureDirs();
  try {
    if (fs.existsSync(ACCOUNTS_FILE)) {
      const raw = fs.readFileSync(ACCOUNTS_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<AccountsStore>;
      if (Array.isArray(parsed.accounts)) {
        return { accounts: parsed.accounts };
      }
    }
  } catch {
    // Abaikan error parse
  }
  return { accounts: [] };
}

function writeAccounts(store: AccountsStore) {
  ensureDirs();
  fs.writeFileSync(ACCOUNTS_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function derivePasswordHash(password: string, salt: Buffer): string {
  return crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256').toString('hex');
}

function safeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
}

function saveDataUrlToDisk(fileId: string, fileName: string, dataUrl: string): string | null {
  const match = /^data:([^;]+);base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  const mimeType = match[1];
  const base64 = match[2];
  const id = safeId(fileId);
  if (!id) return null;
  ensureDirs();
  const payload = {
    mimeType,
    fileName,
    base64,
  };
  fs.writeFileSync(path.join(UPLOADS_DIR, `${id}.json`), JSON.stringify(payload), 'utf8');
  return `/api/uploads/${id}`;
}

function deleteUploadFromDisk(fileId: string) {
  const id = safeId(fileId);
  if (!id) return;
  const target = path.join(UPLOADS_DIR, `${id}.json`);
  if (fs.existsSync(target)) {
    try {
      fs.unlinkSync(target);
    } catch {
      // Abaikan
    }
  }
}

const sseClients = new Set<Response>();

function broadcastWorkspace(store: WorkspaceStore) {
  const payload = `event: sync\ndata: ${JSON.stringify(store)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // SSE stream untuk pembaruan real-time antar semua akun
  app.get('/api/workspace/stream', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const current = readWorkspace();
    res.write(`event: sync\ndata: ${JSON.stringify(current)}\n\n`);
    sseClients.add(res);

    const heartbeat = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(heartbeat);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(heartbeat);
      sseClients.delete(res);
    });
  });

  app.get('/api/workspace', (_req: Request, res: Response) => {
    res.json(readWorkspace());
  });

  app.post('/api/buckets', (req: Request, res: Response) => {
    const rawName = String(req.body?.name || '').trim().toLowerCase();
    const description = String(req.body?.description || 'Penyimpanan dokumen institusi').slice(0, 200);
    if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(rawName)) {
      res.status(400).json({ error: 'Nama bucket tidak valid.' });
      return;
    }

    const store = readWorkspace();
    if (!store.buckets.some((b) => b.name === rawName)) {
      store.buckets.push({
        name: rawName,
        description,
        createdAt: String(req.body?.createdAt || new Date().toISOString()),
      });
    }
    store.deletedBucketNames = store.deletedBucketNames.filter((n) => n !== rawName);
    store.revision += 1;
    writeWorkspace(store);
    broadcastWorkspace(store);
    res.json(store);
  });

  app.delete('/api/buckets/:name', (req: Request, res: Response) => {
    const target = String(req.params.name || '').trim().toLowerCase();
    const store = readWorkspace();
    const removedFolders = store.folders.filter((f) => f.bucketName === target).map((f) => f.id);
    const removedFiles = store.files.filter((f) => f.bucketName === target).map((f) => f.id);
    for (const fid of removedFiles) {
      deleteUploadFromDisk(fid);
    }

    store.buckets = store.buckets.filter((b) => b.name !== target);
    store.folders = store.folders.filter((f) => f.bucketName !== target);
    store.files = store.files.filter((f) => f.bucketName !== target);
    store.deletedBucketNames = pushTombstones(store.deletedBucketNames, [target]);
    store.deletedFolderIds = pushTombstones(store.deletedFolderIds, removedFolders);
    store.deletedFileIds = pushTombstones(store.deletedFileIds, removedFiles);
    store.revision += 1;
    writeWorkspace(store);
    broadcastWorkspace(store);
    res.json(store);
  });

  app.post('/api/folders', (req: Request, res: Response) => {
    const id = safeId(String(req.body?.id || `folder-${Date.now()}`));
    const bucketName = String(req.body?.bucketName || '').trim().toLowerCase();
    const name = String(req.body?.name || '').trim().slice(0, 120);
    const parentPath = String(req.body?.parentPath || '').slice(0, 300);
    const fullPath = String(req.body?.fullPath || '').slice(0, 300);

    if (!id || !bucketName || !name || !fullPath) {
      res.status(400).json({ error: 'Data folder tidak lengkap.' });
      return;
    }

    const store = readWorkspace();
    if (!store.folders.some((f) => f.id === id || (f.bucketName === bucketName && f.fullPath === fullPath))) {
      store.folders.push({ id, bucketName, name, parentPath, fullPath });
    }
    store.deletedFolderIds = store.deletedFolderIds.filter((fid) => fid !== id);
    store.revision += 1;
    writeWorkspace(store);
    broadcastWorkspace(store);
    res.json(store);
  });

  app.delete('/api/folders/:id', (req: Request, res: Response) => {
    const folderId = String(req.params.id || '');
    const store = readWorkspace();
    const targetFolder = store.folders.find((f) => f.id === folderId);
    if (!targetFolder) {
      res.json(store);
      return;
    }

    const removedFolders = store.folders
      .filter((f) => f.bucketName === targetFolder.bucketName && f.fullPath.startsWith(targetFolder.fullPath))
      .map((f) => f.id);
    const removedFiles = store.files
      .filter((f) => f.bucketName === targetFolder.bucketName && f.folderPath.startsWith(targetFolder.fullPath))
      .map((f) => f.id);

    for (const fid of removedFiles) {
      deleteUploadFromDisk(fid);
    }

    store.folders = store.folders.filter(
      (f) => !(f.bucketName === targetFolder.bucketName && f.fullPath.startsWith(targetFolder.fullPath))
    );
    store.files = store.files.filter(
      (f) => !(f.bucketName === targetFolder.bucketName && f.folderPath.startsWith(targetFolder.fullPath))
    );
    store.deletedFolderIds = pushTombstones(store.deletedFolderIds, removedFolders);
    store.deletedFileIds = pushTombstones(store.deletedFileIds, removedFiles);
    store.revision += 1;
    writeWorkspace(store);
    broadcastWorkspace(store);
    res.json(store);
  });

  app.post('/api/files', (req: Request, res: Response) => {
    const id = safeId(String(req.body?.id || `file-${Date.now()}`));
    const bucketName = String(req.body?.bucketName || '').trim().toLowerCase();
    const folderPath = String(req.body?.folderPath || '').slice(0, 300);
    const fileName = String(req.body?.fileName || '').trim().slice(0, 200);
    const fileType = String(req.body?.fileType || 'PDF') as FileItem['fileType'];
    const fileSize = Math.max(0, Number(req.body?.fileSize || 0));
    const createdAt = String(req.body?.createdAt || new Date().toISOString());
    const sampleContent = String(req.body?.sampleContent || '').slice(0, 4000);
    const uploadedBy = String(req.body?.uploadedBy || '').slice(0, 120);
    const rawDataUrl = typeof req.body?.fileDataUrl === 'string' ? req.body.fileDataUrl : '';

    if (!id || !bucketName || !fileName || !['PDF', 'DOCX', 'XLSX', 'JPG'].includes(fileType)) {
      res.status(400).json({ error: 'Data file tidak valid.' });
      return;
    }

    let previewUrl: string | undefined;
    if (rawDataUrl) {
      const savedUrl = saveDataUrlToDisk(id, fileName, rawDataUrl);
      if (savedUrl) {
        previewUrl = savedUrl;
      }
    }

    const storedDataUrl = rawDataUrl && rawDataUrl.length <= 900000 ? rawDataUrl : undefined;

    const newFile: FileItem = {
      id,
      bucketName,
      folderPath,
      fileName,
      fileType,
      fileSize,
      createdAt,
      previewUrl,
      fileDataUrl: storedDataUrl,
      sampleContent,
      uploadedBy: uploadedBy || undefined,
    };

    const store = readWorkspace();
    store.files = [newFile, ...store.files.filter((f) => f.id !== id)];
    store.deletedFileIds = store.deletedFileIds.filter((fid) => fid !== id);
    store.revision += 1;
    writeWorkspace(store);
    broadcastWorkspace(store);
    res.json(store);
  });

  app.get('/api/uploads/:id', (req: Request, res: Response) => {
    const id = safeId(String(req.params.id || ''));
    const target = path.join(UPLOADS_DIR, `${id}.json`);
    if (!id || !fs.existsSync(target)) {
      res.status(404).send('Berkas tidak ditemukan.');
      return;
    }

    try {
      const parsed = JSON.parse(fs.readFileSync(target, 'utf8')) as {
        mimeType: string;
        fileName: string;
        base64: string;
      };
      const buffer = Buffer.from(parsed.base64, 'base64');
      res.setHeader('Content-Type', parsed.mimeType || 'application/octet-stream');
      res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(parsed.fileName || id)}"`);
      res.send(buffer);
    } catch {
      res.status(500).send('Gagal memuat berkas.');
    }
  });

  app.delete('/api/files/:id', (req: Request, res: Response) => {
    const fileId = safeId(String(req.params.id || ''));
    deleteUploadFromDisk(fileId);
    const store = readWorkspace();
    store.files = store.files.filter((f) => f.id !== fileId);
    store.deletedFileIds = pushTombstones(store.deletedFileIds, [fileId]);
    store.revision += 1;
    writeWorkspace(store);
    broadcastWorkspace(store);
    res.json(store);
  });

  app.post('/api/workspace/seed', (_req: Request, res: Response) => {
    const store = readWorkspace();
    for (const b of INITIAL_BUCKETS) {
      if (!store.buckets.some((x) => x.name === b.name)) {
        store.buckets.push(b);
      }
    }
    for (const fo of INITIAL_FOLDERS) {
      if (!store.folders.some((x) => x.id === fo.id)) {
        store.folders.push(fo);
      }
    }
    for (const fl of INITIAL_FILES) {
      if (!store.files.some((x) => x.id === fl.id)) {
        store.files.push(fl);
      }
    }
    store.deletedBucketNames = store.deletedBucketNames.filter(
      (n) => !INITIAL_BUCKETS.some((b) => b.name === n)
    );
    store.deletedFolderIds = store.deletedFolderIds.filter(
      (id) => !INITIAL_FOLDERS.some((fo) => fo.id === id)
    );
    store.deletedFileIds = store.deletedFileIds.filter(
      (id) => !INITIAL_FILES.some((fl) => fl.id === id)
    );
    store.revision += 1;
    writeWorkspace(store);
    broadcastWorkspace(store);
    res.json(store);
  });

  app.post('/api/workspace/merge-cloud', (req: Request, res: Response) => {
    const cloudBuckets = Array.isArray(req.body?.buckets) ? (req.body.buckets as BucketItem[]) : [];
    const cloudFolders = Array.isArray(req.body?.folders) ? (req.body.folders as FolderItem[]) : [];
    const cloudFiles = Array.isArray(req.body?.files) ? (req.body.files as FileItem[]) : [];

    const store = readWorkspace();
    const deletedBucketsSet = new Set(store.deletedBucketNames);
    const deletedFoldersSet = new Set(store.deletedFolderIds);
    const deletedFilesSet = new Set(store.deletedFileIds);
    let changed = false;

    for (const b of cloudBuckets) {
      if (!b?.name || deletedBucketsSet.has(b.name)) continue;
      if (!store.buckets.some((x) => x.name === b.name)) {
        store.buckets.push(b);
        changed = true;
      }
    }

    for (const fo of cloudFolders) {
      if (!fo?.id || deletedFoldersSet.has(fo.id)) continue;
      if (!store.folders.some((x) => x.id === fo.id)) {
        store.folders.push(fo);
        changed = true;
      }
    }

    for (const fl of cloudFiles) {
      if (!fl?.id || deletedFilesSet.has(fl.id)) continue;
      const existing = store.files.find((x) => x.id === fl.id);
      if (!existing) {
        let previewUrl = fl.previewUrl;
        if (!previewUrl && fl.fileDataUrl) {
          const saved = saveDataUrlToDisk(fl.id, fl.fileName, fl.fileDataUrl);
          if (saved) previewUrl = saved;
        }
        store.files.unshift({ ...fl, previewUrl });
        changed = true;
      }
    }

    if (changed) {
      store.files.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      store.revision += 1;
      writeWorkspace(store);
      broadcastWorkspace(store);
    }

    res.json(store);
  });

  // Auth Email & Kata Sandi bersama di server (lintas browser & perangkat)
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const displayNameRaw = String(req.body?.displayName || '').trim();

    if (!email || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Email atau kata sandi tidak valid (minimal 6 karakter).' });
      return;
    }

    const accountsStore = readAccounts();
    if (accountsStore.accounts.some((a) => a.email === email)) {
      res.status(409).json({
        code: 'auth/email-already-in-use',
        error: 'Email ini sudah terdaftar. Silakan pindah ke tab Masuk.',
      });
      return;
    }

    const salt = crypto.randomBytes(16);
    const hashHex = derivePasswordHash(password, salt);
    const uid = `email-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const displayName = (displayNameRaw || email.split('@')[0] || 'Pengguna').slice(0, 120);

    accountsStore.accounts.push({
      uid,
      email,
      displayName,
      saltHex: salt.toString('hex'),
      hashHex,
      createdAt: new Date().toISOString(),
    });
    writeAccounts(accountsStore);
    res.json({ uid, email, displayName });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const accountsStore = readAccounts();
    const found = accountsStore.accounts.find((a) => a.email === email);

    if (!found) {
      res.status(404).json({
        code: 'auth/user-not-found',
        error:
          'Email ini belum terdaftar untuk login kata sandi. Jika sebelumnya masuk dengan Google, gunakan tombol Google di bawah atau daftarkan kata sandi lewat Daftar Akun.',
      });
      return;
    }

    const candidateHex = derivePasswordHash(password, Buffer.from(found.saltHex, 'hex'));
    const valid =
      candidateHex.length === found.hashHex.length &&
      crypto.timingSafeEqual(Buffer.from(candidateHex, 'hex'), Buffer.from(found.hashHex, 'hex'));

    if (!valid) {
      res.status(401).json({
        code: 'auth/wrong-password',
        error: 'Kata sandi salah untuk email ini. Silakan periksa kembali kata sandi Anda.',
      });
      return;
    }

    res.json({
      uid: found.uid,
      email: found.email,
      displayName: found.displayName,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server Bucket Storage berjalan di http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Gagal menjalankan server:', err);
  process.exit(1);
});
