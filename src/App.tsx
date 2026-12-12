import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Cloud,
  CloudUpload,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderHeart,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Menu,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import {
  clearActiveLocalEmailSession,
  getActiveLocalEmailSession,
  LocalEmailSession,
  registerLocalEmailAccount,
  signInLocalEmailAccount,
} from './localAuth';
import { CloudStorage3DScene } from './components/CloudStorage3DScene';
import {
  BucketItem,
  FileItem,
  FolderItem,
  INITIAL_BUCKETS,
  INITIAL_FILES,
  INITIAL_FOLDERS,
} from './seedData';

const STORAGE_KEY = 'bucket_storage_shared_workspace_v1';
const SHARED_WORKSPACE_ID = 'shared-campus';
const CLOUD_QUOTA_BYTES = 100 * 1024 * 1024; // 100 MB

type ActiveNav = 'dashboard' | 'buckets' | 'files' | 'search';

interface PersistedState {
  buckets: BucketItem[];
  folders: FolderItem[];
  files: FileItem[];
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

function getFileIcon(type: FileItem['fileType']) {
  switch (type) {
    case 'PDF':
      return (
        <span className="w-9 h-9 rounded-xl bg-[#FBE1D4] text-[#9E4731] inline-flex items-center justify-center shrink-0">
          <FileText className="w-4 h-4" />
        </span>
      );
    case 'DOCX':
      return (
        <span className="w-9 h-9 rounded-xl bg-[#FCE8B2] text-[#8A6011] inline-flex items-center justify-center shrink-0">
          <FileText className="w-4 h-4" />
        </span>
      );
    case 'XLSX':
      return (
        <span className="w-9 h-9 rounded-xl bg-[#D8EAE0] text-[#2E5F47] inline-flex items-center justify-center shrink-0">
          <FileSpreadsheet className="w-4 h-4" />
        </span>
      );
    case 'JPG':
      return (
        <span className="w-9 h-9 rounded-xl bg-[#FFEDD5] text-[#C2410C] inline-flex items-center justify-center shrink-0">
          <ImageIcon className="w-4 h-4" />
        </span>
      );
  }
}

const FORMAT_BADGE_STYLES: Record<FileItem['fileType'], string> = {
  PDF: 'text-[#9E4731]',
  DOCX: 'text-[#8A6011]',
  XLSX: 'text-[#2E5F47]',
  JPG: 'text-[#C2410C]',
};

const FOLDER_PASTEL_SWATCHES = [
  { bg: 'bg-[#D8EAE0]', icon: 'text-[#2E5F47]' },
  { bg: 'bg-[#FBE1D4]', icon: 'text-[#9E4731]' },
  { bg: 'bg-[#FCE8B2]', icon: 'text-[#8A6011]' },
];

function readSharedLocalState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (Array.isArray(parsed.buckets) && parsed.buckets.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Abaikan error parse dan pakai data awal lengkap
  }
  return {
    buckets: INITIAL_BUCKETS,
    folders: INITIAL_FOLDERS,
    files: INITIAL_FILES,
  };
}

function writeSharedLocalState(next: PersistedState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan jika kuota localStorage penuh
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

interface ServerWorkspacePayload extends PersistedState {
  deletedBucketNames?: string[];
  deletedFolderIds?: string[];
  deletedFileIds?: string[];
  revision?: number;
}

async function callWorkspaceApi<T = ServerWorkspacePayload>(
  url: string,
  method: 'GET' | 'POST' | 'DELETE' = 'GET',
  body?: unknown
): Promise<T | null> {
  try {
    const res = await fetch(url, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export default function App() {
  const [data, setData] = useState<PersistedState>(() => readSharedLocalState());

  const [activeNav, setActiveNav] = useState<ActiveNav>('dashboard');
  const [activeBucket, setActiveBucket] = useState<string>(data.buckets[0]?.name || 'bucket-akademik');
  const [currentFolder, setCurrentFolder] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchScope, setSearchScope] = useState<'all' | 'current'>('all');
  const [distMode, setDistMode] = useState<'count' | 'size'>('count');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Modal states
  const [showCreateBucket, setShowCreateBucket] = useState(false);
  const [newBucketName, setNewBucketName] = useState('');
  const [newBucketDesc, setNewBucketDesc] = useState('');

  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [showDeleteBucket, setShowDeleteBucket] = useState(false);
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);
  const [showDeliverablesModal, setShowDeliverablesModal] = useState(false);

  // Firebase Auth, Local Email Auth & Shared Cloud Firestore states
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [localEmailUser, setLocalEmailUser] = useState<LocalEmailSession | null>(() =>
    getActiveLocalEmailSession()
  );
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginName, setLoginName] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [firestoreHasData, setFirestoreHasData] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [toast, setToast] = useState<{ message: string; kind: 'ok' | 'err' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const firestoreBucketNamesRef = useRef<Set<string>>(new Set());
  const firestoreFolderIdsRef = useRef<Set<string>>(new Set());
  const firestoreFileIdsRef = useRef<Set<string>>(new Set());
  const cloudInitializedRef = useRef<boolean>(false);
  const autoSeededCloudRef = useRef<boolean>(false);
  const syncingServerToCloudRef = useRef<boolean>(false);
  const serverTombstonesRef = useRef<{
    buckets: Set<string>;
    folders: Set<string>;
    files: Set<string>;
  }>({
    buckets: new Set(),
    folders: new Set(),
    files: new Set(),
  });

  const currentUser = useMemo(() => {
    if (firebaseUser) {
      return {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || firebaseUser.email || 'Pengguna',
        provider: 'firebase' as const,
      };
    }
    if (localEmailUser) {
      return {
        uid: localEmailUser.uid,
        email: localEmailUser.email,
        displayName: localEmailUser.displayName,
        provider: 'email' as const,
      };
    }
    return null;
  }, [firebaseUser, localEmailUser]);

  if (fatalError) {
    throw fatalError;
  }

  const notify = useCallback((message: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ message, kind });
    window.setTimeout(() => setToast(null), 3500);
  }, []);

  const raiseFirestoreError = useCallback((err: unknown, op: OperationType, path: string | null) => {
    try {
      handleFirestoreError(err, op, path);
    } catch (wrapped) {
      setFatalError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
    }
  }, []);

  const applySharedState = useCallback((next: PersistedState) => {
    setData(next);
    writeSharedLocalState(next);
    setActiveBucket((prev) =>
      next.buckets.some((b) => b.name === prev) ? prev : next.buckets[0]?.name || ''
    );
  }, []);

  // Selalu simpan salinan ruang kerja bersama di localStorage agar semua akun melihat isi yang sama
  useEffect(() => {
    writeSharedLocalState(data);
  }, [data]);

  const ensureUserProfile = useCallback(
    async (user: FirebaseUser) => {
      const profilePath = `users/${user.uid}`;
      const profileRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(profileRef);
        const safeEmail = (user.email || 'user@kampus.ac.id').slice(0, 254);
        const safeName = (user.displayName || safeEmail.split('@')[0]).slice(0, 120);
        const safePhoto = (user.photoURL || '').slice(0, 500);

        if (!snap.exists()) {
          await setDoc(profileRef, {
            uid: user.uid,
            email: safeEmail,
            displayName: safeName,
            photoURL: safePhoto,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(profileRef, {
            email: safeEmail,
            displayName: safeName,
            photoURL: safePhoto,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        raiseFirestoreError(err, OperationType.WRITE, profilePath);
      }
    },
    [raiseFirestoreError]
  );

  const syncServerDiffsToFirestore = useCallback(
    async (user: FirebaseUser, payload: ServerWorkspacePayload) => {
      if (syncingServerToCloudRef.current) return;
      syncingServerToCloudRef.current = true;
      try {
        const batch = writeBatch(db);
        let ops = 0;

        for (const b of payload.buckets) {
          if (!firestoreBucketNamesRef.current.has(b.name)) {
            batch.set(doc(db, `buckets/${b.name}`), {
              name: b.name,
              description: (b.description || 'Penyimpanan dokumen institusi').slice(0, 200),
              workspaceId: SHARED_WORKSPACE_ID,
              ownerId: user.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            firestoreBucketNamesRef.current.add(b.name);
            ops++;
          }
        }

        for (const fo of payload.folders) {
          const safeId = fo.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
          if (!firestoreFolderIdsRef.current.has(safeId)) {
            batch.set(doc(db, `folders/${safeId}`), {
              bucketName: fo.bucketName,
              name: fo.name.slice(0, 120),
              parentPath: fo.parentPath.slice(0, 300),
              fullPath: fo.fullPath.slice(0, 300),
              workspaceId: SHARED_WORKSPACE_ID,
              ownerId: user.uid,
              createdAt: serverTimestamp(),
            });
            firestoreFolderIdsRef.current.add(safeId);
            ops++;
          }
        }

        for (const fl of payload.files) {
          const safeId = fl.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
          if (!firestoreFileIdsRef.current.has(safeId)) {
            const safeDataUrl =
              typeof fl.fileDataUrl === 'string' && fl.fileDataUrl.length <= 850000 ? fl.fileDataUrl : '';
            batch.set(doc(db, `files/${safeId}`), {
              bucketName: fl.bucketName,
              folderPath: fl.folderPath.slice(0, 300),
              fileName: fl.fileName.slice(0, 200),
              fileType: fl.fileType,
              fileSize: Math.max(0, Number(fl.fileSize || 0)),
              sampleContent: (fl.sampleContent || '').slice(0, 4000),
              fileDataUrl: safeDataUrl,
              uploadedBy: (fl.uploadedBy || '').slice(0, 120),
              workspaceId: SHARED_WORKSPACE_ID,
              ownerId: user.uid,
              createdAt: serverTimestamp(),
            });
            firestoreFileIdsRef.current.add(safeId);
            ops++;
          }
        }

        for (const delBucket of payload.deletedBucketNames || []) {
          if (firestoreBucketNamesRef.current.has(delBucket)) {
            batch.delete(doc(db, `buckets/${delBucket}`));
            firestoreBucketNamesRef.current.delete(delBucket);
            ops++;
          }
        }
        for (const delFolder of payload.deletedFolderIds || []) {
          if (firestoreFolderIdsRef.current.has(delFolder)) {
            batch.delete(doc(db, `folders/${delFolder}`));
            firestoreFolderIdsRef.current.delete(delFolder);
            ops++;
          }
        }
        for (const delFile of payload.deletedFileIds || []) {
          if (firestoreFileIdsRef.current.has(delFile)) {
            batch.delete(doc(db, `files/${delFile}`));
            firestoreFileIdsRef.current.delete(delFile);
            ops++;
          }
        }

        if (ops > 0) {
          await batch.commit();
        }
      } catch (err) {
        console.warn('Sinkronisasi server ke Firestore tertunda:', err);
      } finally {
        syncingServerToCloudRef.current = false;
      }
    },
    []
  );

  const loadSharedFirestoreData = useCallback(async () => {
    setCloudLoading(true);
    try {
      const [bSnap, foSnap, fiSnap, serverData] = await Promise.all([
        getDocs(query(collection(db, 'buckets'), where('workspaceId', '==', SHARED_WORKSPACE_ID), limit(100))),
        getDocs(query(collection(db, 'folders'), where('workspaceId', '==', SHARED_WORKSPACE_ID), limit(200))),
        getDocs(query(collection(db, 'files'), where('workspaceId', '==', SHARED_WORKSPACE_ID), limit(200))),
        callWorkspaceApi<ServerWorkspacePayload>('/api/workspace', 'GET'),
      ]);

      firestoreBucketNamesRef.current = new Set(bSnap.docs.map((d) => d.id));
      firestoreFolderIdsRef.current = new Set(foSnap.docs.map((d) => d.id));
      firestoreFileIdsRef.current = new Set(fiSnap.docs.map((d) => d.id));
      const hasCloudData = !bSnap.empty || !foSnap.empty || !fiSnap.empty;
      setFirestoreHasData(hasCloudData);

      if (!hasCloudData) {
        const baseline = serverData || readSharedLocalState();
        applySharedState({
          buckets: baseline.buckets,
          folders: baseline.folders,
          files: baseline.files,
        });
        return;
      }

      const buckets: BucketItem[] = bSnap.docs
        .map((d) => {
          const raw = d.data();
          return {
            name: String(raw.name || d.id),
            description: String(raw.description || ''),
            createdAt: toIsoString(raw.createdAt),
          };
        })
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

      const folders: FolderItem[] = foSnap.docs.map((d) => {
        const raw = d.data();
        return {
          id: d.id,
          bucketName: String(raw.bucketName || ''),
          name: String(raw.name || ''),
          parentPath: String(raw.parentPath || ''),
          fullPath: String(raw.fullPath || ''),
        };
      });

      const serverFilesById = new Map((serverData?.files || []).map((f) => [f.id, f]));
      const files: FileItem[] = fiSnap.docs
        .map((d) => {
          const raw = d.data();
          const serverMatch = serverFilesById.get(d.id);
          const rawDataUrl = typeof raw.fileDataUrl === 'string' && raw.fileDataUrl ? raw.fileDataUrl : undefined;
          return {
            id: d.id,
            bucketName: String(raw.bucketName || ''),
            folderPath: String(raw.folderPath || ''),
            fileName: String(raw.fileName || ''),
            fileType: (raw.fileType || 'PDF') as FileItem['fileType'],
            fileSize: Number(raw.fileSize || 0),
            createdAt: toIsoString(raw.createdAt),
            previewUrl: serverMatch?.previewUrl || rawDataUrl,
            fileDataUrl: rawDataUrl || serverMatch?.fileDataUrl,
            sampleContent: typeof raw.sampleContent === 'string' ? raw.sampleContent : '',
            uploadedBy: typeof raw.uploadedBy === 'string' && raw.uploadedBy ? raw.uploadedBy : serverMatch?.uploadedBy,
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      const merged = await callWorkspaceApi<ServerWorkspacePayload>('/api/workspace/merge-cloud', 'POST', {
        buckets,
        folders,
        files,
      });

      if (merged) {
        applySharedState({ buckets: merged.buckets, folders: merged.folders, files: merged.files });
      } else {
        applySharedState({ buckets, folders, files });
      }
    } catch (err) {
      raiseFirestoreError(err, OperationType.LIST, 'buckets');
    } finally {
      setCloudLoading(false);
    }
  }, [applySharedState, raiseFirestoreError]);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user) {
        clearActiveLocalEmailSession();
        setLocalEmailUser(null);
        await ensureUserProfile(user);
      } else {
        cloudInitializedRef.current = false;
        autoSeededCloudRef.current = false;
        firestoreBucketNamesRef.current = new Set();
        firestoreFolderIdsRef.current = new Set();
        firestoreFileIdsRef.current = new Set();
        setFirestoreHasData(false);
        const serverWorkspace = await callWorkspaceApi<ServerWorkspacePayload>('/api/workspace', 'GET');
        if (serverWorkspace) {
          applySharedState({
            buckets: serverWorkspace.buckets,
            folders: serverWorkspace.folders,
            files: serverWorkspace.files,
          });
        } else {
          applySharedState(readSharedLocalState());
        }
      }
    });
    return unsubscribe;
  }, [applySharedState, ensureUserProfile]);

  // Real-time SSE listener dari server agar perubahan dari akun Email & Google langsung tampil di semua akun
  useEffect(() => {
    if (!currentUser) return;
    let closed = false;
    let source: EventSource | null = null;

    callWorkspaceApi<ServerWorkspacePayload>('/api/workspace', 'GET').then((serverWorkspace) => {
      if (closed || !serverWorkspace) return;
      serverTombstonesRef.current = {
        buckets: new Set(serverWorkspace.deletedBucketNames || []),
        folders: new Set(serverWorkspace.deletedFolderIds || []),
        files: new Set(serverWorkspace.deletedFileIds || []),
      };
      if (!firebaseUser) {
        applySharedState({
          buckets: serverWorkspace.buckets,
          folders: serverWorkspace.folders,
          files: serverWorkspace.files,
        });
      }
    });

    if (typeof EventSource !== 'undefined') {
      source = new EventSource('/api/workspace/stream');
      source.addEventListener('sync', (evt) => {
        if (closed) return;
        try {
          const payload = JSON.parse((evt as MessageEvent).data) as ServerWorkspacePayload;
          serverTombstonesRef.current = {
            buckets: new Set(payload.deletedBucketNames || []),
            folders: new Set(payload.deletedFolderIds || []),
            files: new Set(payload.deletedFileIds || []),
          };
          applySharedState({
            buckets: payload.buckets,
            folders: payload.folders,
            files: payload.files,
          });
          if (firebaseUser && cloudInitializedRef.current) {
            void syncServerDiffsToFirestore(firebaseUser, payload);
          }
        } catch {
          // Abaikan payload SSE tidak valid
        }
      });
    }

    return () => {
      closed = true;
      source?.close();
    };
  }, [applySharedState, currentUser, firebaseUser, syncServerDiffsToFirestore]);

  // Real-time Cloud Firestore listener (onSnapshot) ketika login dengan akun Google
  useEffect(() => {
    if (!firebaseUser) return;

    let bucketsReady = false;
    let foldersReady = false;
    let filesReady = false;
    let latestBuckets: BucketItem[] = [];
    let latestFolders: FolderItem[] = [];
    let latestFiles: FileItem[] = [];
    let cancelled = false;

    const handleSnapshotUpdate = async () => {
      if (cancelled || !bucketsReady || !foldersReady || !filesReady) return;
      cloudInitializedRef.current = true;
      const isCloudEmpty =
        latestBuckets.length === 0 && latestFolders.length === 0 && latestFiles.length === 0;
      setFirestoreHasData(!isCloudEmpty);

      if (isCloudEmpty) {
        const serverWorkspace = await callWorkspaceApi<ServerWorkspacePayload>('/api/workspace', 'GET');
        const baseline = serverWorkspace || readSharedLocalState();
        applySharedState({
          buckets: baseline.buckets,
          folders: baseline.folders,
          files: baseline.files,
        });
        if (!autoSeededCloudRef.current) {
          autoSeededCloudRef.current = true;
          await syncServerDiffsToFirestore(firebaseUser, baseline);
        }
        return;
      }

      const merged = await callWorkspaceApi<ServerWorkspacePayload>('/api/workspace/merge-cloud', 'POST', {
        buckets: latestBuckets,
        folders: latestFolders,
        files: latestFiles,
      });

      if (cancelled) return;
      if (merged) {
        serverTombstonesRef.current = {
          buckets: new Set(merged.deletedBucketNames || []),
          folders: new Set(merged.deletedFolderIds || []),
          files: new Set(merged.deletedFileIds || []),
        };
        applySharedState({
          buckets: merged.buckets,
          folders: merged.folders,
          files: merged.files,
        });
        await syncServerDiffsToFirestore(firebaseUser, merged);
      } else {
        applySharedState({
          buckets: latestBuckets,
          folders: latestFolders,
          files: latestFiles,
        });
      }
    };

    const unsubBuckets = onSnapshot(
      query(collection(db, 'buckets'), where('workspaceId', '==', SHARED_WORKSPACE_ID), limit(100)),
      (snap) => {
        bucketsReady = true;
        firestoreBucketNamesRef.current = new Set(snap.docs.map((d) => d.id));
        latestBuckets = snap.docs
          .map((d) => {
            const raw = d.data();
            return {
              name: String(raw.name || d.id),
              description: String(raw.description || ''),
              createdAt: toIsoString(raw.createdAt),
            };
          })
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
        void handleSnapshotUpdate();
      },
      (err) => raiseFirestoreError(err, OperationType.LIST, 'buckets')
    );

    const unsubFolders = onSnapshot(
      query(collection(db, 'folders'), where('workspaceId', '==', SHARED_WORKSPACE_ID), limit(200)),
      (snap) => {
        foldersReady = true;
        firestoreFolderIdsRef.current = new Set(snap.docs.map((d) => d.id));
        latestFolders = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            bucketName: String(raw.bucketName || ''),
            name: String(raw.name || ''),
            parentPath: String(raw.parentPath || ''),
            fullPath: String(raw.fullPath || ''),
          };
        });
        void handleSnapshotUpdate();
      },
      (err) => raiseFirestoreError(err, OperationType.LIST, 'folders')
    );

    const unsubFiles = onSnapshot(
      query(collection(db, 'files'), where('workspaceId', '==', SHARED_WORKSPACE_ID), limit(200)),
      (snap) => {
        filesReady = true;
        firestoreFileIdsRef.current = new Set(snap.docs.map((d) => d.id));
        latestFiles = snap.docs
          .map((d) => {
            const raw = d.data();
            const rawDataUrl =
              typeof raw.fileDataUrl === 'string' && raw.fileDataUrl ? raw.fileDataUrl : undefined;
            return {
              id: d.id,
              bucketName: String(raw.bucketName || ''),
              folderPath: String(raw.folderPath || ''),
              fileName: String(raw.fileName || ''),
              fileType: (raw.fileType || 'PDF') as FileItem['fileType'],
              fileSize: Number(raw.fileSize || 0),
              createdAt: toIsoString(raw.createdAt),
              previewUrl: rawDataUrl,
              fileDataUrl: rawDataUrl,
              sampleContent: typeof raw.sampleContent === 'string' ? raw.sampleContent : '',
              uploadedBy: typeof raw.uploadedBy === 'string' && raw.uploadedBy ? raw.uploadedBy : undefined,
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        void handleSnapshotUpdate();
      },
      (err) => raiseFirestoreError(err, OperationType.LIST, 'files')
    );

    return () => {
      cancelled = true;
      unsubBuckets();
      unsubFolders();
      unsubFiles();
    };
  }, [applySharedState, firebaseUser, raiseFirestoreError, syncServerDiffsToFirestore]);

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = loginEmail.trim();
    const password = loginPassword;
    setAuthError(null);
    setAuthErrorCode(null);

    if (!email || !password) {
      setAuthError('Mohon isi email dan kata sandi terlebih dahulu.');
      return;
    }
    if (password.length < 6) {
      setAuthError('Kata sandi minimal terdiri dari 6 karakter.');
      return;
    }

    setAuthLoading(true);
    try {
      if (authMode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        if (loginName.trim()) {
          await updateProfile(cred.user, {
            displayName: loginName.trim().slice(0, 120),
          });
        }
        notify(`Akun berhasil dibuat. Selamat datang, ${loginName.trim() || email}!`);
      } else {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        notify(`Berhasil masuk sebagai ${cred.user.displayName || cred.user.email}.`);
      }
      setLoginPassword('');
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const isInputError =
        code === 'auth/email-already-in-use' ||
        code === 'auth/weak-password' ||
        code === 'auth/invalid-email';
      const shouldFallbackRegister = authMode === 'register' && !isInputError;
      const shouldFallbackLogin = authMode === 'login' && code !== 'auth/invalid-email';

      if (shouldFallbackRegister || shouldFallbackLogin) {
        try {
          const session =
            authMode === 'register'
              ? await registerLocalEmailAccount(email, password, loginName)
              : await signInLocalEmailAccount(email, password);
          setLocalEmailUser(session);
          const serverWorkspace = await callWorkspaceApi<ServerWorkspacePayload>('/api/workspace', 'GET');
          if (serverWorkspace) {
            applySharedState({
              buckets: serverWorkspace.buckets,
              folders: serverWorkspace.folders,
              files: serverWorkspace.files,
            });
          } else {
            applySharedState(readSharedLocalState());
          }
          setLoginPassword('');
          notify(
            authMode === 'register'
              ? `Akun berhasil dibuat. Selamat datang, ${session.displayName}!`
              : `Berhasil masuk sebagai ${session.displayName}.`
          );
        } catch (localErr) {
          const localCode =
            typeof localErr === 'object' && localErr !== null && 'code' in localErr
              ? String((localErr as { code?: unknown }).code || '')
              : '';
          setAuthErrorCode(localCode || null);
          setAuthError(
            localErr instanceof Error ? localErr.message : 'Gagal memproses akun Email & Kata Sandi.'
          );
        }
      } else if (code === 'auth/email-already-in-use') {
        setAuthErrorCode(code);
        setAuthError('Email ini sudah terdaftar. Silakan pindah ke tab Masuk.');
      } else if (code === 'auth/weak-password') {
        setAuthErrorCode(code);
        setAuthError('Kata sandi terlalu lemah. Gunakan minimal 6 karakter.');
      } else if (code === 'auth/invalid-email') {
        setAuthErrorCode(code);
        setAuthError('Format alamat email tidak valid.');
      } else {
        setAuthErrorCode(code || null);
        setAuthError(err instanceof Error ? err.message : 'Gagal memproses login Email & Password.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleQuickRegisterFromLogin = async () => {
    const email = loginEmail.trim();
    const password = loginPassword;
    if (!email || password.length < 6) {
      setAuthMode('register');
      setAuthError(null);
      setAuthErrorCode(null);
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      const session = await registerLocalEmailAccount(email, password, loginName);
      setLocalEmailUser(session);
      const serverWorkspace = await callWorkspaceApi<ServerWorkspacePayload>('/api/workspace', 'GET');
      if (serverWorkspace) {
        applySharedState({
          buckets: serverWorkspace.buckets,
          folders: serverWorkspace.folders,
          files: serverWorkspace.files,
        });
      } else {
        applySharedState(readSharedLocalState());
      }
      setLoginPassword('');
      notify(`Akun ${session.email} berhasil didaftarkan & langsung masuk!`);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      setAuthErrorCode(code || null);
      setAuthError(err instanceof Error ? err.message : 'Gagal mendaftarkan email ini.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setAuthErrorCode(null);
    setAuthLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      clearActiveLocalEmailSession();
      setLocalEmailUser(null);
      notify(`Berhasil masuk sebagai ${result.user.email || result.user.displayName || 'Pengguna'}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
        notify(msg, 'err');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      clearActiveLocalEmailSession();
      setLocalEmailUser(null);
      if (firebaseUser) {
        await signOut(auth);
      }
      setAuthError(null);
      setLoginPassword('');
      notify('Anda telah keluar dari akun.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal keluar akun.', 'err');
    }
  };

  // Live analytics derived from data
  const analytics = useMemo(() => {
    const fileCounts: Record<string, number> = {};
    const byteSums: Record<string, number> = {};
    const folderCounts: Record<string, number> = {};
    const formatCounts: Record<FileItem['fileType'], number> = {
      PDF: 0,
      DOCX: 0,
      XLSX: 0,
      JPG: 0,
    };
    let totalBytes = 0;

    for (const folder of data.folders) {
      folderCounts[folder.bucketName] = (folderCounts[folder.bucketName] || 0) + 1;
    }
    for (const file of data.files) {
      fileCounts[file.bucketName] = (fileCounts[file.bucketName] || 0) + 1;
      byteSums[file.bucketName] = (byteSums[file.bucketName] || 0) + file.fileSize;
      if (file.fileType in formatCounts) {
        formatCounts[file.fileType] += 1;
      }
      totalBytes += file.fileSize;
    }

    const maxFileCount = Math.max(1, ...Object.values(fileCounts));
    const maxByteSum = Math.max(1, ...Object.values(byteSums));
    const recentFiles = [...data.files]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6);

    return {
      fileCounts,
      byteSums,
      folderCounts,
      formatCounts,
      totalBytes,
      maxFileCount,
      maxByteSum,
      recentFiles,
    };
  }, [data.buckets, data.folders, data.files]);

  const visibleFolders = useMemo(() => {
    return data.folders
      .filter((f) => f.bucketName === activeBucket && f.parentPath === currentFolder)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [data.folders, activeBucket, currentFolder]);

  const folderFileCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const fl of data.files) {
      if (fl.bucketName !== activeBucket) continue;
      const key = fl.folderPath;
      map[key] = (map[key] || 0) + 1;
    }
    return map;
  }, [data.files, activeBucket]);

  const visibleFiles = useMemo(() => {
    return data.files.filter((f) => f.bucketName === activeBucket && f.folderPath === currentFolder);
  }, [data.files, activeBucket, currentFolder]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pool = searchScope === 'all' ? data.files : data.files.filter((f) => f.bucketName === activeBucket);
    if (!q) return pool;
    return pool.filter(
      (f) =>
        f.fileName.toLowerCase().includes(q) ||
        f.folderPath.toLowerCase().includes(q) ||
        f.bucketName.toLowerCase().includes(q)
    );
  }, [data.files, activeBucket, searchQuery, searchScope]);

  const activeBucketMeta = data.buckets.find((b) => b.name === activeBucket);

  const openBucketInManager = (bucketName: string, folderPath = '') => {
    setActiveBucket(bucketName);
    setCurrentFolder(folderPath);
    setActiveNav('files');
    setMobileMenuOpen(false);
  };

  const handleCreateBucket = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newBucketName.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(cleaned)) {
      notify('Nama bucket harus 3-63 karakter (huruf kecil, angka, dan tanda hubung).', 'err');
      return;
    }
    if (data.buckets.some((b) => b.name === cleaned)) {
      notify(`Bucket "${cleaned}" sudah ada.`, 'err');
      return;
    }

    const safeDesc = (newBucketDesc.trim() || 'Penyimpanan dokumen institusi').slice(0, 200);
    const nowIso = new Date().toISOString();

    if (firebaseUser) {
      const bucketPath = `buckets/${cleaned}`;
      try {
        await setDoc(doc(db, bucketPath), {
          name: cleaned,
          description: safeDesc,
          workspaceId: SHARED_WORKSPACE_ID,
          ownerId: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        firestoreBucketNamesRef.current.add(cleaned);
        setFirestoreHasData(true);
      } catch (err) {
        raiseFirestoreError(err, OperationType.CREATE, bucketPath);
        return;
      }
    }

    const nextBucket: BucketItem = {
      name: cleaned,
      description: safeDesc,
      createdAt: nowIso,
    };

    const serverRes = await callWorkspaceApi<ServerWorkspacePayload>('/api/buckets', 'POST', nextBucket);
    if (serverRes) {
      applySharedState({ buckets: serverRes.buckets, folders: serverRes.folders, files: serverRes.files });
    } else {
      setData((prev) => ({
        ...prev,
        buckets: [...prev.buckets, nextBucket],
      }));
    }
    setActiveBucket(cleaned);
    setCurrentFolder('');
    setNewBucketName('');
    setNewBucketDesc('');
    setShowCreateBucket(false);
    notify(
      firebaseUser
        ? `Bucket "${cleaned}" tersimpan ke ruang bersama Cloud Firestore.`
        : `Bucket "${cleaned}" berhasil dibuat di ruang bersama.`
    );
  };

  const handleDeleteBucket = async () => {
    if (!activeBucket) return;
    const target = activeBucket;

    if (firebaseUser) {
      const bucketPath = `buckets/${target}`;
      try {
        const batch = writeBatch(db);
        const foldersToDelete = data.folders.filter((f) => f.bucketName === target);
        const filesToDelete = data.files.filter((f) => f.bucketName === target);
        for (const f of foldersToDelete) {
          batch.delete(doc(db, `folders/${f.id}`));
        }
        for (const fl of filesToDelete) {
          batch.delete(doc(db, `files/${fl.id}`));
        }
        if (firestoreBucketNamesRef.current.has(target)) {
          batch.delete(doc(db, bucketPath));
        }
        await batch.commit();
        firestoreBucketNamesRef.current.delete(target);
      } catch (err) {
        raiseFirestoreError(err, OperationType.DELETE, bucketPath);
        return;
      }
    }

    const serverRes = await callWorkspaceApi<ServerWorkspacePayload>(
      `/api/buckets/${encodeURIComponent(target)}`,
      'DELETE'
    );
    if (serverRes) {
      applySharedState({ buckets: serverRes.buckets, folders: serverRes.folders, files: serverRes.files });
    } else {
      const remaining = data.buckets.filter((b) => b.name !== target);
      setData((prev) => ({
        buckets: remaining,
        folders: prev.folders.filter((f) => f.bucketName !== target),
        files: prev.files.filter((f) => f.bucketName !== target),
      }));
      setActiveBucket(remaining[0]?.name || '');
    }
    setCurrentFolder('');
    setShowDeleteBucket(false);
    notify(`Bucket "${target}" berhasil dihapus.`);
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBucket) return;
    const cleaned = newFolderName.trim().replace(/[\\/]+/g, '_').slice(0, 120);
    if (!cleaned) return;
    const fullPath = (currentFolder ? `${currentFolder}/${cleaned}` : cleaned).slice(0, 300);

    if (data.folders.some((f) => f.bucketName === activeBucket && f.fullPath === fullPath)) {
      notify(`Folder "${cleaned}" sudah ada di lokasi ini.`, 'err');
      return;
    }

    const folderId = `folder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    if (firebaseUser) {
      const folderPath = `folders/${folderId}`;
      try {
        const batch = writeBatch(db);
        if (!firestoreBucketNamesRef.current.has(activeBucket)) {
          const meta = data.buckets.find((b) => b.name === activeBucket);
          batch.set(doc(db, `buckets/${activeBucket}`), {
            name: activeBucket,
            description: (meta?.description || 'Penyimpanan dokumen institusi').slice(0, 200),
            workspaceId: SHARED_WORKSPACE_ID,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          firestoreBucketNamesRef.current.add(activeBucket);
        }
        batch.set(doc(db, folderPath), {
          bucketName: activeBucket,
          name: cleaned,
          parentPath: currentFolder,
          fullPath,
          workspaceId: SHARED_WORKSPACE_ID,
          ownerId: firebaseUser.uid,
          createdAt: serverTimestamp(),
        });
        await batch.commit();
        firestoreFolderIdsRef.current.add(folderId);
        setFirestoreHasData(true);
      } catch (err) {
        raiseFirestoreError(err, OperationType.CREATE, folderPath);
        return;
      }
    }

    const folder: FolderItem = {
      id: folderId,
      bucketName: activeBucket,
      name: cleaned,
      parentPath: currentFolder,
      fullPath,
    };

    const serverRes = await callWorkspaceApi<ServerWorkspacePayload>('/api/folders', 'POST', folder);
    if (serverRes) {
      applySharedState({ buckets: serverRes.buckets, folders: serverRes.folders, files: serverRes.files });
    } else {
      setData((prev) => ({
        ...prev,
        folders: [...prev.folders, folder],
      }));
    }
    setNewFolderName('');
    setShowCreateFolder(false);
    notify(`Folder "${cleaned}" berhasil dibuat.`);
  };

  const handleDeleteFolder = async (folder: FolderItem) => {
    if (firebaseUser) {
      const folderDocPath = `folders/${folder.id}`;
      try {
        const batch = writeBatch(db);
        const foldersToRemove = data.folders.filter(
          (f) => f.bucketName === folder.bucketName && f.fullPath.startsWith(folder.fullPath)
        );
        const filesToRemove = data.files.filter(
          (f) => f.bucketName === folder.bucketName && f.folderPath.startsWith(folder.fullPath)
        );
        for (const f of foldersToRemove) {
          batch.delete(doc(db, `folders/${f.id}`));
          firestoreFolderIdsRef.current.delete(f.id);
        }
        for (const fl of filesToRemove) {
          batch.delete(doc(db, `files/${fl.id}`));
          firestoreFileIdsRef.current.delete(fl.id);
        }
        await batch.commit();
      } catch (err) {
        raiseFirestoreError(err, OperationType.DELETE, folderDocPath);
        return;
      }
    }

    const serverRes = await callWorkspaceApi<ServerWorkspacePayload>(
      `/api/folders/${encodeURIComponent(folder.id)}`,
      'DELETE'
    );
    if (serverRes) {
      applySharedState({ buckets: serverRes.buckets, folders: serverRes.folders, files: serverRes.files });
    } else {
      setData((prev) => ({
        ...prev,
        folders: prev.folders.filter(
          (f) => !(f.bucketName === folder.bucketName && f.fullPath.startsWith(folder.fullPath))
        ),
        files: prev.files.filter(
          (f) => !(f.bucketName === folder.bucketName && f.folderPath.startsWith(folder.fullPath))
        ),
      }));
    }
    notify(`Folder "${folder.name}" beserta isinya dihapus.`);
  };

  const processUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    if (!activeBucket) {
      notify('Pilih bucket terlebih dahulu sebelum mengunggah.', 'err');
      return;
    }

    const allowed = ['pdf', 'docx', 'xlsx', 'jpg', 'jpeg'];
    const added: FileItem[] = [];
    const uploaderName = (currentUser?.displayName || currentUser?.email || 'Pengguna').slice(0, 120);

    for (const file of Array.from(fileList)) {
      const ext = (file.name.split('.').pop() || '').toLowerCase();
      if (!allowed.includes(ext)) {
        notify(`Format .${ext} ditolak. Hanya mendukung PDF, DOCX, XLSX, dan JPG.`, 'err');
        continue;
      }

      const normalizedType = (ext === 'jpeg' ? 'JPG' : ext.toUpperCase()) as FileItem['fileType'];
      const fileId = `file-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const safeFileName = file.name.slice(0, 200);
      const sampleText = `Dokumen ${safeFileName} (${normalizedType}, ${formatBytes(file.size)}) diunggah oleh ${uploaderName} ke ${activeBucket}${currentFolder ? `/${currentFolder}` : ''}.`.slice(0, 4000);
      const dataUrl = file.size <= 10 * 1024 * 1024 ? await readFileAsDataUrl(file) : '';
      const firestoreDataUrl = dataUrl.length <= 850000 ? dataUrl : '';
      const createdAt = new Date().toISOString();

      if (firebaseUser) {
        const fileDocPath = `files/${fileId}`;
        try {
          const batch = writeBatch(db);
          if (!firestoreBucketNamesRef.current.has(activeBucket)) {
            const meta = data.buckets.find((b) => b.name === activeBucket);
            batch.set(doc(db, `buckets/${activeBucket}`), {
              name: activeBucket,
              description: (meta?.description || 'Penyimpanan dokumen institusi').slice(0, 200),
              workspaceId: SHARED_WORKSPACE_ID,
              ownerId: firebaseUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            firestoreBucketNamesRef.current.add(activeBucket);
          }
          batch.set(doc(db, fileDocPath), {
            bucketName: activeBucket,
            folderPath: currentFolder,
            fileName: safeFileName,
            fileType: normalizedType,
            fileSize: Math.max(0, Number(file.size || 0)),
            sampleContent: sampleText,
            fileDataUrl: firestoreDataUrl,
            uploadedBy: uploaderName,
            workspaceId: SHARED_WORKSPACE_ID,
            ownerId: firebaseUser.uid,
            createdAt: serverTimestamp(),
          });
          await batch.commit();
          firestoreFileIdsRef.current.add(fileId);
          setFirestoreHasData(true);
        } catch (err) {
          raiseFirestoreError(err, OperationType.CREATE, fileDocPath);
          continue;
        }
      }

      const payload: FileItem & { fileDataUrl?: string } = {
        id: fileId,
        bucketName: activeBucket,
        folderPath: currentFolder,
        fileName: safeFileName,
        fileType: normalizedType,
        fileSize: file.size,
        createdAt,
        previewUrl: firestoreDataUrl || URL.createObjectURL(file),
        fileDataUrl: dataUrl || undefined,
        sampleContent: sampleText,
        uploadedBy: uploaderName,
      };

      const serverRes = await callWorkspaceApi<ServerWorkspacePayload>('/api/files', 'POST', payload);
      if (serverRes) {
        applySharedState({ buckets: serverRes.buckets, folders: serverRes.folders, files: serverRes.files });
      }
      added.push(payload);
    }

    if (added.length > 0) {
      setData((prev) => {
        const existingIds = new Set(added.map((a) => a.id));
        const hasAll = added.every((a) => prev.files.some((f) => f.id === a.id));
        if (hasAll) return prev;
        return {
          ...prev,
          files: [...added, ...prev.files.filter((f) => !existingIds.has(f.id))],
        };
      });
      notify(`${added.length} file berhasil diunggah dan dibagikan ke semua akun.`);
    }
  };

  const handleDownloadFile = (file: FileItem) => {
    const resolvedUrl = file.previewUrl || file.fileDataUrl;
    if (resolvedUrl) {
      const a = document.createElement('a');
      a.href = resolvedUrl;
      a.download = file.fileName;
      a.target = '_blank';
      a.rel = 'noopener';
      a.click();
      return;
    }

    const content = file.sampleContent || `Dokumen dummy ${file.fileName} (${file.bucketName})`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteFile = async (file: FileItem) => {
    if (firebaseUser) {
      const fileDocPath = `files/${file.id}`;
      try {
        await deleteDoc(doc(db, fileDocPath));
        firestoreFileIdsRef.current.delete(file.id);
      } catch (err) {
        raiseFirestoreError(err, OperationType.DELETE, fileDocPath);
        return;
      }
    }

    const serverRes = await callWorkspaceApi<ServerWorkspacePayload>(
      `/api/files/${encodeURIComponent(file.id)}`,
      'DELETE'
    );
    if (serverRes) {
      applySharedState({ buckets: serverRes.buckets, folders: serverRes.folders, files: serverRes.files });
    } else {
      setData((prev) => ({
        ...prev,
        files: prev.files.filter((f) => f.id !== file.id),
      }));
    }
    notify(`File "${file.fileName}" dihapus.`);
  };

  const handleSeedOrResetDemo = async () => {
    const seededServer = await callWorkspaceApi<ServerWorkspacePayload>('/api/workspace/seed', 'POST');

    if (firebaseUser) {
      const uid = firebaseUser.uid;
      setCloudLoading(true);
      try {
        const [bSnap, foSnap, fiSnap] = await Promise.all([
          getDocs(query(collection(db, 'buckets'), where('workspaceId', '==', SHARED_WORKSPACE_ID), limit(100))),
          getDocs(query(collection(db, 'folders'), where('workspaceId', '==', SHARED_WORKSPACE_ID), limit(200))),
          getDocs(query(collection(db, 'files'), where('workspaceId', '==', SHARED_WORKSPACE_ID), limit(200))),
        ]);

        const existingBuckets = new Set(bSnap.docs.map((d) => d.id));
        const existingFolders = new Set(foSnap.docs.map((d) => d.id));
        const existingFiles = new Set(fiSnap.docs.map((d) => d.id));

        const batch = writeBatch(db);
        let writeCount = 0;

        const sourceBuckets = seededServer?.buckets || (data.buckets.length > 0 ? data.buckets : INITIAL_BUCKETS);
        const sourceFolders = seededServer?.folders || (data.folders.length > 0 ? data.folders : INITIAL_FOLDERS);
        const sourceFiles = seededServer?.files || (data.files.length > 0 ? data.files : INITIAL_FILES);

        for (const b of sourceBuckets) {
          if (existingBuckets.has(b.name)) continue;
          batch.set(doc(db, `buckets/${b.name}`), {
            name: b.name,
            description: b.description.slice(0, 200),
            workspaceId: SHARED_WORKSPACE_ID,
            ownerId: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          writeCount++;
        }
        for (const fo of sourceFolders) {
          const safeId = fo.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
          if (existingFolders.has(safeId)) continue;
          batch.set(doc(db, `folders/${safeId}`), {
            bucketName: fo.bucketName,
            name: fo.name.slice(0, 120),
            parentPath: fo.parentPath.slice(0, 300),
            fullPath: fo.fullPath.slice(0, 300),
            workspaceId: SHARED_WORKSPACE_ID,
            ownerId: uid,
            createdAt: serverTimestamp(),
          });
          writeCount++;
        }
        for (const fl of sourceFiles) {
          const safeId = fl.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
          if (existingFiles.has(safeId)) continue;
          const safeDataUrl =
            typeof fl.fileDataUrl === 'string' && fl.fileDataUrl.length <= 850000 ? fl.fileDataUrl : '';
          batch.set(doc(db, `files/${safeId}`), {
            bucketName: fl.bucketName,
            folderPath: fl.folderPath.slice(0, 300),
            fileName: fl.fileName.slice(0, 200),
            fileType: fl.fileType,
            fileSize: fl.fileSize,
            sampleContent: (fl.sampleContent || '').slice(0, 4000),
            fileDataUrl: safeDataUrl,
            uploadedBy: (fl.uploadedBy || '').slice(0, 120),
            workspaceId: SHARED_WORKSPACE_ID,
            ownerId: uid,
            createdAt: serverTimestamp(),
          });
          writeCount++;
        }

        if (writeCount > 0) {
          await batch.commit();
        }
        await loadSharedFirestoreData();
        notify('Data bersama (5 bucket, 16 folder, dan 19 file) tersinkron ke semua akun.');
      } catch (err) {
        raiseFirestoreError(err, OperationType.WRITE, 'buckets');
      } finally {
        setCloudLoading(false);
      }
      return;
    }

    if (seededServer) {
      applySharedState({
        buckets: seededServer.buckets,
        folders: seededServer.folders,
        files: seededServer.files,
      });
    } else {
      const fresh = {
        buckets: INITIAL_BUCKETS,
        folders: INITIAL_FOLDERS,
        files: INITIAL_FILES,
      };
      applySharedState(fresh);
    }
    setActiveBucket('bucket-akademik');
    setCurrentFolder('');
    setSearchQuery('');
    notify('Data 5 bucket, 16 folder & 19 file contoh dipulihkan.');
  };

  // Donut Chart geometry calculation
  const donutSegments = useMemo(() => {
    const total = Math.max(1, data.files.length);
    const items: Array<{ type: FileItem['fileType']; count: number; pct: number; color: string }> = [
      { type: 'PDF', count: analytics.formatCounts.PDF, pct: Math.round((analytics.formatCounts.PDF / total) * 100), color: '#E07A5F' },
      { type: 'DOCX', count: analytics.formatCounts.DOCX, pct: Math.round((analytics.formatCounts.DOCX / total) * 100), color: '#D97706' },
      { type: 'XLSX', count: analytics.formatCounts.XLSX, pct: Math.round((analytics.formatCounts.XLSX / total) * 100), color: '#3D8B68' },
      { type: 'JPG', count: analytics.formatCounts.JPG, pct: Math.round((analytics.formatCounts.JPG / total) * 100), color: '#C85A3F' },
    ];
    const r = 46;
    const circumference = 2 * Math.PI * r;
    let offset = 0;
    return items.map((item) => {
      const length = (item.count / total) * circumference;
      const seg = { ...item, r, circumference, dashArray: `${length} ${circumference}`, dashOffset: -offset };
      offset += length;
      return seg;
    });
  }, [analytics.formatCounts, data.files.length]);

  const breadcrumbParts = currentFolder ? currentFolder.split('/') : [];
  const quotaPct = Math.min(100, Math.max(2, (analytics.totalBytes / CLOUD_QUOTA_BYTES) * 100));

  const headerTitle =
    activeNav === 'dashboard'
      ? 'Dashboard 3D Cloud Storage'
      : activeNav === 'buckets'
      ? 'Bucket Storage'
      : activeNav === 'files'
      ? `File Manager · ${activeBucket}`
      : 'Pencarian File Cloud';

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6EDE3] text-[#3D342F] flex items-center justify-center p-6">
        <div className="bg-white border border-[#EDE1D4] rounded-3xl px-8 py-7 shadow-sm flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#E07A5F] text-white flex items-center justify-center shadow-sm">
            <Cloud className="w-6 h-6" />
          </div>
          <p className="text-sm font-extrabold text-[#3D342F]">Cloud Bucket Storage</p>
          <p className="text-xs font-semibold text-[#7D6E66]">Memeriksa sesi login Firebase...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#F6EDE3] text-[#3D342F] flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl bg-white border border-[#EDE1D4] rounded-3xl shadow-[0_20px_50px_rgba(61,52,47,0.1)] overflow-hidden grid grid-cols-1 md:grid-cols-12">
          {/* Panel Kiri Terracotta */}
          <div className="md:col-span-5 bg-[#E07A5F] text-white p-7 sm:p-9 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-white text-[#C85A3F] flex items-center justify-center shadow-sm shrink-0">
                  <Cloud className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-base font-extrabold leading-tight">Cloud Bucket Storage</p>
                  <p className="text-xs font-semibold text-white/85">Sistem Cloud Akademik</p>
                </div>
              </div>

              <div className="space-y-2.5 pt-2">
                <h1 className="text-2xl font-extrabold tracking-tight leading-snug">
                  Masuk ke Ruang Penyimpanan Cloud Anda
                </h1>
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
                  Kelola 5 bucket akademik, 16 struktur folder, dan unggah dokumen PDF, DOCX, XLSX, maupun JPG secara terpusat dalam ruang kerja bersama.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="rounded-2xl bg-white/15 border border-white/20 px-4 py-3 text-xs">
                <p className="font-extrabold">5 Bucket Wajib Siap Pakai</p>
                <p className="text-white/85 mt-0.5 font-mono text-[11px]">
                  akademik · dosen · materi · administrasi · arsip
                </p>
              </div>
              <div className="rounded-2xl bg-white/15 border border-white/20 px-4 py-3 text-xs">
                <p className="font-extrabold">Ruang Kerja Bersama Konsisten</p>
                <p className="text-white/85 mt-0.5">
                  Semua akun yang masuk melihat daftar bucket, folder, dan berkas yang sama.
                </p>
              </div>
            </div>
          </div>

          {/* Panel Kanan Form Login */}
          <div className="md:col-span-7 p-7 sm:p-9 bg-[#FDF8F2] flex flex-col justify-center">
            <div className="max-w-md w-full mx-auto space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold text-[#3D342F]">
                    {authMode === 'login' ? 'Masuk Akun' : 'Daftar Akun Baru'}
                  </h2>
                  <p className="text-xs font-semibold text-[#7D6E66] mt-0.5">
                    {authMode === 'login'
                      ? 'Masukkan email dan kata sandi untuk membuka Dashboard.'
                      : 'Buat akun baru agar dapat langsung masuk ke Dashboard.'}
                  </p>
                </div>
              </div>

              {/* Switch Tab Masuk / Daftar */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F6EDE3] border border-[#EDE1D4] rounded-2xl">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError(null);
                    setAuthErrorCode(null);
                  }}
                  className={`py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-[#E07A5F] text-white shadow-sm'
                      : 'text-[#6B5B53] hover:text-[#3D342F]'
                  }`}
                >
                  Masuk
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError(null);
                    setAuthErrorCode(null);
                  }}
                  className={`py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                    authMode === 'register'
                      ? 'bg-[#E07A5F] text-white shadow-sm'
                      : 'text-[#6B5B53] hover:text-[#3D342F]'
                  }`}
                >
                  Daftar Akun
                </button>
              </div>

              {authError && (
                <div className="rounded-2xl bg-[#FEE2E2] border border-[#FECACA] p-3.5 text-xs text-[#991B1B] space-y-2.5">
                  <div className="flex items-start gap-2 font-bold">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{authError}</span>
                  </div>
                  {authMode === 'login' &&
                    (authErrorCode === 'auth/user-not-found' || authErrorCode === 'auth/invalid-credential') && (
                      <div className="pl-6 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleQuickRegisterFromLogin}
                          disabled={authLoading}
                          className="px-3 py-1.5 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-[11px] font-extrabold cursor-pointer disabled:opacity-60 transition-colors"
                        >
                          Daftarkan Email & Langsung Masuk →
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('register');
                            setAuthError(null);
                            setAuthErrorCode(null);
                          }}
                          className="underline font-bold text-[#7F1D1D] text-[11px] cursor-pointer"
                        >
                          Isi Nama Lengkap dulu
                        </button>
                      </div>
                    )}
                </div>
              )}

              <form onSubmit={handleEmailAuthSubmit} className="space-y-3.5">
                {authMode === 'register' && (
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-[#3D342F]">Nama Lengkap</label>
                    <div className="flex items-center bg-white border border-[#E5D9CC] focus-within:border-[#E07A5F] rounded-2xl px-3.5 py-2.5">
                      <User className="w-4 h-4 text-[#9C8B81] shrink-0" />
                      <input
                        type="text"
                        value={loginName}
                        onChange={(e) => setLoginName(e.target.value)}
                        placeholder="contoh: Najla Muthia"
                        maxLength={120}
                        className="flex-1 ml-2.5 text-xs bg-transparent text-[#3D342F] placeholder-[#9C8B81] outline-none font-semibold"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#3D342F]">Alamat Email</label>
                  <div className="flex items-center bg-white border border-[#E5D9CC] focus-within:border-[#E07A5F] rounded-2xl px-3.5 py-2.5">
                    <Mail className="w-4 h-4 text-[#9C8B81] shrink-0" />
                    <input
                      type="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="nama@kampus.ac.id"
                      required
                      className="flex-1 ml-2.5 text-xs bg-transparent text-[#3D342F] placeholder-[#9C8B81] outline-none font-semibold"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-[#3D342F]">Kata Sandi</label>
                  <div className="flex items-center bg-white border border-[#E5D9CC] focus-within:border-[#E07A5F] rounded-2xl px-3.5 py-2.5">
                    <Lock className="w-4 h-4 text-[#9C8B81] shrink-0" />
                    <input
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      minLength={6}
                      required
                      className="flex-1 ml-2.5 text-xs bg-transparent text-[#3D342F] placeholder-[#9C8B81] outline-none font-semibold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3 px-4 rounded-2xl bg-[#E07A5F] hover:bg-[#C85A3F] text-white text-xs font-extrabold shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  {authLoading
                    ? 'Memproses...'
                    : authMode === 'login'
                    ? 'Masuk ke Dashboard'
                    : 'Daftar & Masuk ke Dashboard'}
                </button>
              </form>

              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#E5D9CC]" />
                <span className="shrink mx-3 text-[11px] font-bold text-[#7D6E66]">atau</span>
                <div className="flex-grow border-t border-[#E5D9CC]" />
              </div>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={authLoading}
                  className="w-full py-2.5 px-4 rounded-2xl bg-white hover:bg-[#F6EDE3] border border-[#E5D9CC] text-[#3D342F] text-xs font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
                >
                  <LogIn className="w-4 h-4 text-[#E07A5F]" />
                  Masuk dengan Akun Google
                </button>
                <p className="text-[11px] text-center font-medium text-[#7D6E66]">
                  Khusus tombol Google, browser akan membuka jendela pilihan akun Google untuk verifikasi.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6EDE3] text-[#3D342F] flex">
      {/* Backdrop drawer mobile */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-[#2B1914]/40 z-30 lg:hidden"
        />
      )}

      {/* SIDEBAR KIRI (Terracotta Hangat) */}
      <aside
        className={`fixed lg:sticky top-0 inset-y-0 left-0 z-40 h-screen w-[260px] shrink-0 bg-[#E07A5F] text-white border-r border-[#CE674C] flex flex-col p-5 transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white text-[#C85A3F] flex items-center justify-center shadow-sm shrink-0">
              <Cloud className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-white truncate">Cloud Bucket Storage</p>
              <p className="text-[11px] font-semibold text-white/80 truncate">Sistem Cloud Akademik</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup menu"
            className="lg:hidden p-1.5 rounded-full bg-white/20 text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Menu Utama */}
        <div className="mb-5">
          <p className="text-[11px] font-bold text-white/75 px-2 mb-2">Menu Utama</p>
          <nav className="space-y-1" aria-label="Menu Utama">
            <button
              type="button"
              onClick={() => {
                setActiveNav('dashboard');
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeNav === 'dashboard'
                  ? 'bg-white text-[#C85A3F] shadow-sm'
                  : 'text-white/90 hover:bg-white/15'
              }`}
            >
              <LayoutGrid className="w-4 h-4 shrink-0" />
              Dashboard 3D
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveNav('buckets');
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeNav === 'buckets'
                  ? 'bg-white text-[#C85A3F] shadow-sm'
                  : 'text-white/90 hover:bg-white/15'
              }`}
            >
              <Database className="w-4 h-4 shrink-0" />
              Bucket Storage
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveNav('files');
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeNav === 'files'
                  ? 'bg-white text-[#C85A3F] shadow-sm'
                  : 'text-white/90 hover:bg-white/15'
              }`}
            >
              <FolderOpen className="w-4 h-4 shrink-0" />
              File Manager
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveNav('search');
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeNav === 'search'
                  ? 'bg-white text-[#C85A3F] shadow-sm'
                  : 'text-white/90 hover:bg-white/15'
              }`}
            >
              <Search className="w-4 h-4 shrink-0" />
              Pencarian File
            </button>
          </nav>
        </div>

        {/* Koleksi Bucket */}
        <div className="flex items-center justify-between px-2 mb-2">
          <span className="text-[11px] font-bold text-white/80">
            Koleksi Bucket ({data.buckets.length})
          </span>
          <button
            type="button"
            onClick={() => setShowCreateBucket(true)}
            aria-label="Buat bucket baru"
            className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 text-white inline-flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-1 pr-0.5">
          {data.buckets.map((bucket) => {
            const count = analytics.fileCounts[bucket.name] || 0;
            const isActive = bucket.name === activeBucket;
            return (
              <button
                key={bucket.name}
                type="button"
                onClick={() => openBucketInManager(bucket.name)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer text-left ${
                  isActive && activeNav === 'files'
                    ? 'bg-white text-[#C85A3F] shadow-sm'
                    : 'text-white/95 hover:bg-white/15'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Database className={`w-3.5 h-3.5 shrink-0 ${isActive && activeNav === 'files' ? 'text-[#E07A5F]' : 'text-white/85'}`} />
                  <span className="truncate">{bucket.name}</span>
                </span>
                <span className={`font-mono tabular-nums text-[11px] shrink-0 ${isActive && activeNav === 'files' ? 'text-[#9E4731]' : 'text-white/80'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Kapasitas Cloud + Quick Cloud & ZIP Controls */}
        <div className="mt-4 pt-3 border-t border-white/25 space-y-2.5">
          <div className="rounded-2xl bg-[#FDF8F2] border border-[#F3E1D3] p-3.5 space-y-2 shadow-sm">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#3D342F]">Kapasitas Cloud</span>
              <span className="font-mono tabular-nums font-extrabold text-[#C85A3F]">
                {formatBytes(analytics.totalBytes)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#FBE1D4] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#C85A3F] to-[#E07A5F] transition-all"
                style={{ width: `${quotaPct}%` }}
              />
            </div>
            <p className="text-[11px] font-semibold text-[#7D6E66] font-mono tabular-nums">
              {data.files.length} dokumen tersimpan di {data.buckets.length} bucket
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setShowDeliverablesModal(true)}
              className="px-2.5 py-2 rounded-xl bg-white hover:bg-[#FDF8F2] text-[#3D342F] text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shadow-sm"
            >
              <Package className="w-3.5 h-3.5 text-[#C85A3F]" />
              ZIP &amp; PDF
            </button>
            <button
              type="button"
              onClick={handleSeedOrResetDemo}
              disabled={cloudLoading}
              className="px-2.5 py-2 rounded-xl bg-white hover:bg-[#FDF8F2] text-[#3D342F] text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60 whitespace-nowrap shadow-sm"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#3D8B68]" />
              Isi Contoh
            </button>
          </div>
        </div>
      </aside>

      {/* AREA KONTEN KANAN */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* TOP BAR */}
        <header className="sticky top-0 z-20 bg-[#FDF8F2]/95 border-b border-[#EDE1D4] px-4 sm:px-7 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-xl bg-white border border-[#EDE1D4] text-[#3D342F] cursor-pointer shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-[#3D342F] tracking-tight truncate">
                {headerTitle}
              </h1>
              <p className="text-xs font-semibold text-[#7D6E66] truncate">
                Sistem Penyimpanan Dokumen Akademik Berbasis Cloud ·{' '}
                {firebaseUser ? 'Ruang Bersama · Cloud Firestore' : 'Ruang Bersama · Akun Email'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center bg-white border border-[#E5D9CC] rounded-full px-3.5 py-2 w-56 sm:w-64 focus-within:border-[#E07A5F] shadow-sm">
              <Search className="w-3.5 h-3.5 text-[#C85A3F] shrink-0" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (e.target.value.trim() && activeNav !== 'search') {
                    setActiveNav('search');
                  }
                }}
                placeholder="Cari file, dokumen, folder..."
                aria-label="Cari file, dokumen, atau folder"
                className="flex-1 ml-2 text-xs bg-transparent text-[#3D342F] placeholder-[#9C8B81] outline-none font-semibold"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (firebaseUser) {
                    await loadSharedFirestoreData();
                  } else {
                    const serverWorkspace = await callWorkspaceApi<ServerWorkspacePayload>('/api/workspace', 'GET');
                    if (serverWorkspace) {
                      applySharedState({
                        buckets: serverWorkspace.buckets,
                        folders: serverWorkspace.folders,
                        files: serverWorkspace.files,
                      });
                    } else {
                      applySharedState(readSharedLocalState());
                    }
                    notify('Data ruang penyimpanan bersama diperbarui.');
                  }
                }}
                disabled={cloudLoading}
                title="Sinkronkan ulang ruang penyimpanan bersama"
                className="px-3 py-2 rounded-full bg-white hover:bg-[#FBE1D4]/45 border border-[#E5D9CC] text-xs font-bold text-[#3D342F] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#C85A3F] ${cloudLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline truncate max-w-[140px]">
                  {currentUser.displayName || currentUser.email}
                </span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-2 rounded-full bg-[#FBE1D4] hover:bg-[#F5CEBC] text-[#9E4731] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Keluar
              </button>
            </div>
          </div>
        </header>

        {/* MAIN VIEWPORT */}
        <main className="flex-1 p-4 sm:p-7 space-y-6 max-w-[1440px] w-full mx-auto">
          {/* Prompt sinkronisasi kalau Cloud Firestore ruang bersama belum terisi */}
          {firebaseUser && !firestoreHasData && !cloudLoading && (
            <div className="rounded-2xl bg-white border border-[#EDE1D4] px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center gap-3">
                <UserCheck className="w-5 h-5 text-[#C85A3F] shrink-0" />
                <p className="text-xs sm:text-sm font-bold text-[#3D342F]">
                  Ruang bersama belum disimpan ke Cloud Firestore. Sinkronkan sekarang agar semua akun Google &amp; perangkat lain melihat isi yang sama.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSeedOrResetDemo}
                className="px-4 py-2 rounded-full bg-[#E07A5F] hover:bg-[#C85A3F] text-white text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                Sinkronkan ke Cloud Firestore
              </button>
            </div>
          )}

          {/* ===================== VIEW 1: DASHBOARD 3D ===================== */}
          {activeNav === 'dashboard' && (
            <>
              {/* Animasi 3D Cluster Cloud Storage (Three.js) */}
              <CloudStorage3DScene
                buckets={data.buckets}
                folders={data.folders}
                files={data.files}
                activeBucket={activeBucket}
                onSelectBucket={(name) => setActiveBucket(name)}
                onOpenBucket={(name) => openBucketInManager(name)}
              />

              {/* 4 KPI Summary Cards */}
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="bg-white border border-[#EDE1D4] rounded-2xl p-5 shadow-[0_6px_20px_rgba(61,52,47,0.05)] flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#9E4731]">Total Bucket Cloud</p>
                    <p className="text-3xl font-extrabold text-[#3D342F] font-mono tabular-nums mt-1.5">
                      {data.buckets.length}
                    </p>
                    <p className="text-xs font-semibold text-[#7D6E66] mt-1">Unit penyimpanan aktif</p>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#E07A5F] to-[#C85A3F] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <Database className="w-5 h-5" />
                  </span>
                </div>

                <div className="bg-white border border-[#EDE1D4] rounded-2xl p-5 shadow-[0_6px_20px_rgba(61,52,47,0.05)] flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#2E5F47]">Struktur Folder</p>
                    <p className="text-3xl font-extrabold text-[#3D342F] font-mono tabular-nums mt-1.5">
                      {data.folders.length}
                    </p>
                    <p className="text-xs font-semibold text-[#7D6E66] mt-1">Direktori tertata rapi</p>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-[#3D8B68] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <FolderHeart className="w-5 h-5" />
                  </span>
                </div>

                <div className="bg-white border border-[#EDE1D4] rounded-2xl p-5 shadow-[0_6px_20px_rgba(61,52,47,0.05)] flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#8A6011]">Dokumen Tersimpan</p>
                    <p className="text-3xl font-extrabold text-[#3D342F] font-mono tabular-nums mt-1.5">
                      {data.files.length}
                    </p>
                    <p className="text-xs font-semibold text-[#7D6E66] mt-1">PDF, DOCX, XLSX &amp; JPG</p>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-[#D97706] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <FileText className="w-5 h-5" />
                  </span>
                </div>

                <div className="bg-white border border-[#EDE1D4] rounded-2xl p-5 shadow-[0_6px_20px_rgba(61,52,47,0.05)] flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-[#9E4731]">Kapasitas Terpakai</p>
                    <p className="text-3xl font-extrabold text-[#3D342F] font-mono tabular-nums mt-1.5">
                      {formatBytes(analytics.totalBytes)}
                    </p>
                    <p className="text-xs font-semibold text-[#7D6E66] mt-1">Dari kuota 100 MB</p>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-[#B45309] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <HardDrive className="w-5 h-5" />
                  </span>
                </div>
              </section>

              {/* 2-Column Analytics: Distribusi Data per Bucket + Komposisi Format Dokumen */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Distribusi Data per Bucket */}
                <div className="lg:col-span-7 bg-white border border-[#EDE1D4] rounded-3xl p-6 shadow-[0_6px_20px_rgba(61,52,47,0.05)] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-extrabold text-[#3D342F]">Distribusi Data per Bucket</h2>
                      <p className="text-xs font-semibold text-[#7D6E66] mt-0.5">
                        Perbandingan jumlah dokumen dan kapasitas penyimpanan
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-[#FDF8F2] border border-[#EDE1D4] rounded-full">
                      <button
                        type="button"
                        onClick={() => setDistMode('count')}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          distMode === 'count'
                            ? 'bg-[#E07A5F] text-white shadow-sm'
                            : 'text-[#6B5B53] hover:bg-white'
                        }`}
                      >
                        Jumlah File
                      </button>
                      <button
                        type="button"
                        onClick={() => setDistMode('size')}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          distMode === 'size'
                            ? 'bg-[#E07A5F] text-white shadow-sm'
                            : 'text-[#6B5B53] hover:bg-white'
                        }`}
                      >
                        Kapasitas
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {data.buckets.map((bucket) => {
                      const count = analytics.fileCounts[bucket.name] || 0;
                      const bytes = analytics.byteSums[bucket.name] || 0;
                      const pct =
                        distMode === 'count'
                          ? Math.round((count / analytics.maxFileCount) * 100)
                          : Math.max(4, Math.round((bytes / analytics.maxByteSum) * 100));

                      return (
                        <div key={bucket.name} className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <button
                              type="button"
                              onClick={() => openBucketInManager(bucket.name)}
                              className="font-mono font-bold text-[#3D342F] hover:text-[#C85A3F] cursor-pointer"
                            >
                              {bucket.name}
                            </button>
                            <span className="font-mono tabular-nums font-bold text-[#C85A3F]">
                              {distMode === 'count' ? `${count} file` : formatBytes(bytes)}
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-[#F6EDE3] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#C85A3F] to-[#E07A5F] transition-all duration-300"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Komposisi Format Dokumen */}
                <div className="lg:col-span-5 bg-white border border-[#EDE1D4] rounded-3xl p-6 shadow-[0_6px_20px_rgba(61,52,47,0.05)] flex flex-col justify-between gap-5">
                  <div>
                    <h2 className="text-base font-extrabold text-[#3D342F]">Komposisi Format Dokumen</h2>
                    <p className="text-xs font-semibold text-[#7D6E66] mt-0.5">
                      Proporsi file PDF, DOCX, XLSX, dan JPG yang tersimpan
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-around gap-6 my-auto">
                    <div className="relative w-36 h-36 shrink-0">
                      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                        <circle cx="60" cy="60" r="46" fill="none" stroke="#F6EDE3" strokeWidth="14" />
                        {donutSegments.map((seg) => (
                          <circle
                            key={seg.type}
                            cx="60"
                            cy="60"
                            r={seg.r}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="14"
                            strokeDasharray={seg.dashArray}
                            strokeDashoffset={seg.dashOffset}
                          />
                        ))}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-2xl font-extrabold text-[#3D342F] font-mono tabular-nums leading-none">
                          {data.files.length}
                        </span>
                        <span className="text-[11px] font-bold text-[#7D6E66] mt-1">Total File</span>
                      </div>
                    </div>

                    <div className="space-y-3 w-full max-w-[200px]">
                      {donutSegments.map((seg) => (
                        <div key={seg.type} className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-bold text-[#3D342F]">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: seg.color }}
                            />
                            {seg.type}
                          </span>
                          <span className="font-mono tabular-nums font-bold text-[#3D342F]">
                            {seg.count}{' '}
                            <span className="text-[#7D6E66] font-semibold ml-1">{seg.pct}%</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* Bucket Penyimpanan Aktif */}
              <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#3D342F]">Bucket Penyimpanan Aktif</h2>
                    <p className="text-xs font-semibold text-[#7D6E66]">
                      Klik salah satu bucket untuk membuka folder dan mengelola dokumen
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveNav('buckets')}
                      className="px-4 py-2 rounded-full bg-white hover:bg-[#FDF8F2] border border-[#E5D9CC] text-xs font-bold text-[#3D342F] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      Lihat Semua
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCreateBucket(true)}
                      className="px-4 py-2 rounded-full bg-[#E07A5F] hover:bg-[#C85A3F] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Buat Bucket
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {data.buckets.map((bucket) => {
                    const folderCount = analytics.folderCounts[bucket.name] || 0;
                    const fileCount = analytics.fileCounts[bucket.name] || 0;
                    const bytes = analytics.byteSums[bucket.name] || 0;
                    return (
                      <div
                        key={bucket.name}
                        onClick={() => openBucketInManager(bucket.name)}
                        className="bg-white border border-[#EDE1D4] hover:border-[#E07A5F] rounded-2xl p-5 shadow-[0_4px_16px_rgba(61,52,47,0.05)] hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5">
                          <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#E07A5F] to-[#C85A3F] text-white flex items-center justify-center shrink-0 shadow-sm">
                            <Database className="w-5 h-5" />
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-sm font-extrabold font-mono text-[#3D342F] truncate">
                              {bucket.name}
                            </h3>
                            <p className="text-xs font-semibold text-[#7D6E66] mt-1 line-clamp-2">
                              {bucket.description}
                            </p>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[#F3E9DE] flex items-center justify-between text-xs">
                          <span className="font-mono tabular-nums font-semibold text-[#6B5B53]">
                            {folderCount} folder · {fileCount} file · {formatBytes(bytes)}
                          </span>
                          <span className="font-extrabold text-[#C85A3F] inline-flex items-center gap-1 shrink-0">
                            Buka
                            <ArrowRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Dokumen Terbaru Diunggah */}
              <section className="bg-white border border-[#EDE1D4] rounded-3xl overflow-hidden shadow-[0_6px_20px_rgba(61,52,47,0.05)]">
                <div className="px-6 py-4 flex items-center justify-between gap-3 border-b border-[#F3E9DE]">
                  <div>
                    <h2 className="text-base font-extrabold text-[#3D342F]">Dokumen Terbaru Diunggah</h2>
                    <p className="text-xs font-semibold text-[#7D6E66]">
                      Akses cepat untuk melihat pratinjau atau mengunduh berkas akademik
                    </p>
                  </div>
                  <span className="text-xs font-extrabold text-[#C85A3F] font-mono tabular-nums">
                    {analytics.recentFiles.length} file terbaru
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FDF8F2] border-b border-[#EDE1D4] text-[#6B5B53] font-extrabold">
                        <th className="py-3 px-5">Nama Dokumen</th>
                        <th className="py-3 px-4">Lokasi Bucket / Folder</th>
                        <th className="py-3 px-3">Format</th>
                        <th className="py-3 px-3 text-right">Ukuran</th>
                        <th className="py-3 px-4">Tanggal</th>
                        <th className="py-3 px-5 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3E9DE]">
                      {analytics.recentFiles.map((file) => (
                        <tr key={file.id} className="hover:bg-[#FDF8F2]/80 transition-colors">
                          <td className="py-3 px-5">
                            <div className="flex items-center gap-3 font-bold text-[#3D342F]">
                              {getFileIcon(file.fileType)}
                              <span className="truncate max-w-[230px]">{file.fileName}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono text-[#6B5B53]">
                            <button
                              type="button"
                              onClick={() => openBucketInManager(file.bucketName, file.folderPath)}
                              className="hover:underline hover:text-[#C85A3F] cursor-pointer text-left"
                            >
                              {file.bucketName} / {file.folderPath || 'root'}
                            </button>
                          </td>
                          <td className={`py-3 px-3 font-mono font-extrabold ${FORMAT_BADGE_STYLES[file.fileType]}`}>
                            {file.fileType}
                          </td>
                          <td className="py-3 px-3 font-mono tabular-nums text-right text-[#3D342F]">
                            {formatBytes(file.fileSize)}
                          </td>
                          <td className="py-3 px-4 text-[#7D6E66] font-semibold">{formatDate(file.createdAt)}</td>
                          <td className="py-3 px-5">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setPreviewFile(file)}
                                aria-label={`Lihat ${file.fileName}`}
                                className="p-2 rounded-full hover:bg-[#D8EAE0] text-[#2E5F47] transition-colors cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadFile(file)}
                                aria-label={`Unduh ${file.fileName}`}
                                className="p-2 rounded-full hover:bg-[#FBE1D4] text-[#C85A3F] transition-colors cursor-pointer"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {/* ===================== VIEW 2: BUCKET STORAGE ===================== */}
          {activeNav === 'buckets' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#3D342F]">Kelola Seluruh Bucket Storage</h2>
                  <p className="text-xs font-semibold text-[#7D6E66]">
                    Buat, buka, atau hapus bucket penyimpanan dokumen institusi
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSeedOrResetDemo}
                    disabled={cloudLoading}
                    className="px-4 py-2 rounded-full bg-white hover:bg-[#FDF8F2] border border-[#E5D9CC] text-xs font-bold text-[#3D342F] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#3D8B68]" />
                    Muat 5 Bucket &amp; 19 File Contoh
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreateBucket(true)}
                    className="px-4 py-2 rounded-full bg-[#E07A5F] hover:bg-[#C85A3F] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Buat Bucket Baru
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {data.buckets.map((bucket) => {
                  const folderCount = analytics.folderCounts[bucket.name] || 0;
                  const fileCount = analytics.fileCounts[bucket.name] || 0;
                  const bytes = analytics.byteSums[bucket.name] || 0;
                  const bucketFolders = data.folders.filter((f) => f.bucketName === bucket.name);

                  return (
                    <div
                      key={bucket.name}
                      className="bg-white border border-[#EDE1D4] rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#E07A5F] to-[#C85A3F] text-white flex items-center justify-center shrink-0">
                              <Database className="w-5 h-5" />
                            </span>
                            <div className="min-w-0">
                              <h3 className="text-sm font-extrabold font-mono text-[#3D342F] truncate">
                                {bucket.name}
                              </h3>
                              <p className="text-xs font-semibold text-[#7D6E66] font-mono tabular-nums">
                                {folderCount} folder · {fileCount} file · {formatBytes(bytes)}
                              </p>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs font-semibold text-[#6B5B53]">{bucket.description}</p>

                        <div className="pt-2 border-t border-[#F3E9DE] space-y-1">
                          <p className="text-[11px] font-bold text-[#7D6E66]">Isi Folder:</p>
                          <p className="text-xs font-mono text-[#3D342F] leading-relaxed">
                            {bucketFolders.length > 0
                              ? bucketFolders.map((f) => f.name).join(' · ')
                              : 'Belum ada folder'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#F3E9DE]">
                        <button
                          type="button"
                          onClick={() => openBucketInManager(bucket.name)}
                          className="flex-1 py-2 px-3 rounded-full bg-[#E07A5F] hover:bg-[#C85A3F] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          Buka Folder &amp; File
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveBucket(bucket.name);
                            setShowDeleteBucket(true);
                          }}
                          aria-label={`Hapus ${bucket.name}`}
                          className="p-2 rounded-full bg-[#FBE1D4] hover:bg-[#F5CEBC] text-[#9E4731] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ===================== VIEW 3: FILE MANAGER ===================== */}
          {activeNav === 'files' && (
            <section className="space-y-5">
              {/* Hero Banner Bucket Aktif + Breadcrumb */}
              <div className="rounded-3xl bg-gradient-to-r from-[#C85A3F] via-[#E07A5F] to-[#EA9276] text-white px-6 py-5 shadow-md flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center flex-wrap gap-1.5 text-xs font-bold text-white/90">
                    <button
                      type="button"
                      onClick={() => setActiveNav('buckets')}
                      className="underline hover:text-white cursor-pointer"
                    >
                      Semua Bucket
                    </button>
                    <span>/</span>
                    <button
                      type="button"
                      onClick={() => setCurrentFolder('')}
                      className="underline hover:text-white cursor-pointer font-mono"
                    >
                      {activeBucket || 'Pilih bucket'}
                    </button>
                    {breadcrumbParts.map((part, idx) => {
                      const targetPath = breadcrumbParts.slice(0, idx + 1).join('/');
                      return (
                        <React.Fragment key={targetPath}>
                          <span>/</span>
                          <button
                            type="button"
                            onClick={() => setCurrentFolder(targetPath)}
                            className="underline hover:text-white cursor-pointer font-mono"
                          >
                            {part}
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold font-mono truncate">
                    {currentFolder ? currentFolder.split('/').pop() : activeBucket || 'Pilih Bucket'}
                  </h2>
                  <p className="text-xs sm:text-sm text-white/90 font-medium">
                    {activeBucketMeta?.description || 'Kelola folder dan dokumen institusi pendidikan.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateFolder(true)}
                    disabled={!activeBucket}
                    className="px-4 py-2 text-xs font-bold rounded-full bg-white text-[#9E4731] hover:bg-[#FDF8F2] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-[#E07A5F]" />
                    Folder baru
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={!activeBucket}
                    className="px-4 py-2 text-xs font-extrabold rounded-full bg-[#3D231C] hover:bg-[#2B1914] text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Unggah file
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.xlsx,.jpg,.jpeg"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      processUploadFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => setShowDeleteBucket(true)}
                    disabled={!activeBucket}
                    className="px-4 py-2 text-xs font-bold rounded-full bg-white/20 hover:bg-white/30 text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus bucket
                  </button>
                </div>
              </div>

              {/* Kartu Folder */}
              {visibleFolders.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-extrabold text-[#3D342F]">
                    Folder dalam {activeBucket} ({visibleFolders.length})
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
                    {visibleFolders.map((folder, idx) => {
                      const swatch = FOLDER_PASTEL_SWATCHES[idx % FOLDER_PASTEL_SWATCHES.length];
                      const countInFolder = folderFileCounts[folder.fullPath] || 0;
                      return (
                        <div
                          key={folder.id}
                          onClick={() => setCurrentFolder(folder.fullPath)}
                          className="relative bg-white border border-[#EDE1D4] hover:border-[#E07A5F] rounded-2xl p-4 shadow-sm hover:-translate-y-0.5 transition-all cursor-pointer flex flex-col items-center text-center gap-2.5"
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteFolder(folder);
                            }}
                            aria-label={`Hapus folder ${folder.name}`}
                            className="absolute top-2.5 right-2.5 text-[#9C8B81] hover:text-[#9E4731] hover:bg-[#FBE1D4] p-1 rounded-full transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>

                          <div className={`w-12 h-12 rounded-2xl ${swatch.bg} ${swatch.icon} flex items-center justify-center`}>
                            <Folder className="w-6 h-6" />
                          </div>
                          <div className="w-full px-1">
                            <p className="text-xs font-extrabold text-[#3D342F] truncate">{folder.name}</p>
                            <p className="text-[11px] font-mono tabular-nums font-semibold text-[#7D6E66] mt-0.5">
                              {countInFolder} file
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Area Drag & Drop */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  processUploadFiles(e.dataTransfer.files);
                }}
                onClick={() => activeBucket && fileInputRef.current?.click()}
                className={`rounded-2xl border-2 border-dashed py-6 px-5 text-center transition-all cursor-pointer ${
                  isDragging
                    ? 'border-[#E07A5F] bg-[#FBE1D4]/70 scale-[1.005]'
                    : 'border-[#DFC4B4] bg-[#FDF8F2] hover:border-[#E07A5F] hover:bg-[#FBE1D4]/35'
                }`}
              >
                <div className="mx-auto w-11 h-11 rounded-2xl bg-[#FBE1D4] text-[#C85A3F] flex items-center justify-center mb-2">
                  <CloudUpload className="w-5 h-5" />
                </div>
                <p className="text-xs font-extrabold text-[#3D342F]">
                  {activeBucket
                    ? `Seret atau klik di sini untuk mengunggah ke ${activeBucket}${currentFolder ? `/${currentFolder}` : ''}/`
                    : 'Pilih atau buat bucket terlebih dahulu'}
                </p>
                <p className="text-xs font-semibold text-[#7D6E66] mt-0.5">
                  Format didukung: PDF, DOCX, XLSX, JPG
                </p>
              </div>

              {/* Tabel File */}
              <div className="bg-white border border-[#EDE1D4] rounded-2xl overflow-hidden shadow-sm">
                {visibleFiles.length === 0 ? (
                  <div className="py-12 px-6 text-center">
                    <div className="mx-auto w-11 h-11 rounded-2xl bg-[#D8EAE0] text-[#2E5F47] flex items-center justify-center mb-2.5">
                      <Folder className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-extrabold text-[#3D342F]">
                      {currentFolder
                        ? 'Folder ini belum berisi file'
                        : 'Pilih salah satu folder di atas atau unggah file ke root bucket'}
                    </p>
                    <p className="text-xs font-semibold text-[#7D6E66] mt-1">
                      Klik kartu folder untuk melihat dokumen di dalamnya, atau seret file ke area unggah.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#FDF8F2] border-b border-[#EDE1D4] text-[#6B5B53] font-extrabold">
                          <th className="py-3 px-4">Nama File</th>
                          <th className="py-3 px-4">Lokasi</th>
                          <th className="py-3 px-3">Format</th>
                          <th className="py-3 px-3 text-right">Ukuran</th>
                          <th className="py-3 px-3">Tanggal</th>
                          <th className="py-3 px-4">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3E9DE]">
                        {visibleFiles.map((file) => (
                          <tr key={file.id} className="hover:bg-[#FDF8F2]/80 transition-colors">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5 font-bold text-[#3D342F]">
                                {getFileIcon(file.fileType)}
                                <div className="min-w-0">
                                  <span className="block truncate max-w-[230px]">{file.fileName}</span>
                                  {file.uploadedBy && (
                                    <span className="block text-[10px] font-semibold text-[#7D6E66] truncate">
                                      Oleh: {file.uploadedBy}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono text-[#6B5B53]">
                              {file.folderPath ? `${file.bucketName}/${file.folderPath}` : file.bucketName}
                            </td>
                            <td className={`py-3 px-3 font-mono font-extrabold ${FORMAT_BADGE_STYLES[file.fileType]}`}>
                              {file.fileType}
                            </td>
                            <td className="py-3 px-3 font-mono tabular-nums text-right text-[#3D342F]">
                              {formatBytes(file.fileSize)}
                            </td>
                            <td className="py-3 px-3 text-[#7D6E66] font-semibold">{formatDate(file.createdAt)}</td>
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setPreviewFile(file)}
                                  className="px-2.5 py-1.5 rounded-full bg-[#D8EAE0] hover:bg-[#C6E1D2] text-[#2E5F47] font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  Lihat
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadFile(file)}
                                  className="px-2.5 py-1.5 rounded-full bg-[#FBE1D4] hover:bg-[#F5CEBC] text-[#9E4731] font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Download className="w-3 h-3" />
                                  Unduh
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteFile(file)}
                                  className="px-2.5 py-1.5 rounded-full bg-[#FEE2E2] hover:bg-[#FECACA] text-[#991B1B] font-bold cursor-pointer"
                                >
                                  Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* ===================== VIEW 4: PENCARIAN FILE ===================== */}
          {activeNav === 'search' && (
            <section className="space-y-4">
              <div className="bg-white border border-[#EDE1D4] rounded-3xl p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div className="flex-1 min-w-[240px] flex items-center bg-[#FDF8F2] border border-[#E5D9CC] rounded-full px-4 py-2.5">
                  <Search className="w-4 h-4 text-[#C85A3F] shrink-0" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ketik kata kunci nama file (mis. KRS, RPS, Skripsi, Docker)..."
                    aria-label="Kata kunci pencarian file"
                    className="flex-1 ml-2.5 text-xs bg-transparent text-[#3D342F] placeholder-[#9C8B81] outline-none font-bold"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={searchScope}
                    onChange={(e) => setSearchScope(e.target.value as 'all' | 'current')}
                    aria-label="Cakupan pencarian"
                    className="px-4 py-2.5 rounded-full bg-[#FDF8F2] border border-[#E5D9CC] text-xs font-bold text-[#3D342F] outline-none cursor-pointer"
                  >
                    <option value="all">Semua bucket ({data.buckets.length})</option>
                    <option value="current">Bucket aktif ({activeBucket})</option>
                  </select>
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="px-4 py-2.5 rounded-full bg-[#FBE1D4] text-[#9E4731] text-xs font-extrabold cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-white border border-[#EDE1D4] rounded-3xl overflow-hidden shadow-sm">
                <div className="px-5 py-3.5 border-b border-[#F3E9DE] flex items-center justify-between text-xs">
                  <span className="font-extrabold text-[#3D342F]">
                    {searchQuery.trim()
                      ? `Hasil pencarian "${searchQuery.trim()}"`
                      : 'Seluruh Dokumen Tersimpan'}
                  </span>
                  <span className="font-mono tabular-nums font-bold text-[#C85A3F]">
                    {searchResults.length} dokumen
                  </span>
                </div>

                {searchResults.length === 0 ? (
                  <div className="py-12 px-6 text-center text-xs text-[#7D6E66] font-semibold">
                    Tidak ada file yang cocok dengan kata kunci tersebut.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#FDF8F2] border-b border-[#EDE1D4] text-[#6B5B53] font-extrabold">
                          <th className="py-3 px-5">Nama Dokumen</th>
                          <th className="py-3 px-4">Lokasi Bucket / Folder</th>
                          <th className="py-3 px-3">Format</th>
                          <th className="py-3 px-3 text-right">Ukuran</th>
                          <th className="py-3 px-5 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3E9DE]">
                        {searchResults.map((file) => (
                          <tr key={file.id} className="hover:bg-[#FDF8F2]/80 transition-colors">
                            <td className="py-3 px-5">
                              <div className="flex items-center gap-2.5 font-bold text-[#3D342F]">
                                {getFileIcon(file.fileType)}
                                <span className="truncate max-w-[240px]">{file.fileName}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono text-[#6B5B53]">
                              <button
                                type="button"
                                onClick={() => openBucketInManager(file.bucketName, file.folderPath)}
                                className="hover:underline hover:text-[#C85A3F] cursor-pointer"
                              >
                                {file.bucketName} / {file.folderPath || 'root'}
                              </button>
                            </td>
                            <td className={`py-3 px-3 font-mono font-extrabold ${FORMAT_BADGE_STYLES[file.fileType]}`}>
                              {file.fileType}
                            </td>
                            <td className="py-3 px-3 font-mono tabular-nums text-right text-[#3D342F]">
                              {formatBytes(file.fileSize)}
                            </td>
                            <td className="py-3 px-5">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setPreviewFile(file)}
                                  className="px-2.5 py-1.5 rounded-full bg-[#D8EAE0] text-[#2E5F47] font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3 h-3" />
                                  Lihat
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadFile(file)}
                                  className="px-2.5 py-1.5 rounded-full bg-[#FBE1D4] text-[#9E4731] font-bold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Download className="w-3 h-3" />
                                  Unduh
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* MODAL UNDUH ZIP & LAPORAN UAS */}
      {showDeliverablesModal && (
        <div className="fixed inset-0 bg-[#2B1914]/45 flex items-center justify-center p-4 z-50">
          <div className="bg-[#FDF8F2] rounded-3xl border border-[#EDE1D4] shadow-xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#3D342F]">Paket Tugas UAS Siap Unduh</h2>
              <button
                type="button"
                onClick={() => setShowDeliverablesModal(false)}
                className="text-[#7D6E66] hover:text-[#3D342F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <a
                href="/downloads/Bucket-Storage-UAS.zip"
                download="Bucket-Storage-UAS.zip"
                className="flex items-center justify-between p-3.5 rounded-2xl border border-[#EDE1D4] bg-[#FBE1D4]/65 hover:bg-[#FBE1D4] transition-colors"
              >
                <div>
                  <p className="text-sm font-extrabold text-[#9E4731]">1. Bucket-Storage-UAS.zip</p>
                  <p className="text-xs font-semibold text-[#6B5B53]">
                    Source code lengkap (HTML/CSS/JS, konfigurasi Firebase, firestore.rules, README, &amp; file dummy).
                  </p>
                </div>
                <Download className="w-4 h-4 text-[#9E4731] shrink-0" />
              </a>

              <a
                href="/downloads/Laporan_UAS_Bucket_Storage.pdf"
                download="Laporan_UAS_Bucket_Storage.pdf"
                className="flex items-center justify-between p-3.5 rounded-2xl border border-[#EDE1D4] bg-white hover:bg-[#FBE1D4]/30 transition-colors"
              >
                <div>
                  <p className="text-sm font-extrabold text-[#3D342F]">2. Laporan_UAS_Bucket_Storage.pdf</p>
                  <p className="text-xs font-semibold text-[#7D6E66]">
                    Laporan dokumentasi 13 bab dengan diagram arsitektur dan kolom screenshot pengujian.
                  </p>
                </div>
                <Download className="w-4 h-4 text-[#3D342F] shrink-0" />
              </a>

              <a
                href="/downloads/Laporan_UAS_Bucket_Storage.docx"
                download="Laporan_UAS_Bucket_Storage.docx"
                className="flex items-center justify-between p-3.5 rounded-2xl border border-[#EDE1D4] bg-white hover:bg-[#FBE1D4]/30 transition-colors"
              >
                <div>
                  <p className="text-sm font-extrabold text-[#3D342F]">3. Laporan_UAS_Bucket_Storage.docx</p>
                  <p className="text-xs font-semibold text-[#7D6E66]">
                    Versi Word editable untuk mengisi Nama/NIM/Kelas dan menempelkan screenshot asli Anda.
                  </p>
                </div>
                <Download className="w-4 h-4 text-[#3D342F] shrink-0" />
              </a>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowDeliverablesModal(false)}
                className="px-5 py-2 text-xs font-extrabold bg-[#E07A5F] hover:bg-[#C85A3F] text-white rounded-full cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL BUAT BUCKET */}
      {showCreateBucket && (
        <div className="fixed inset-0 bg-[#2B1914]/45 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateBucket} className="bg-[#FDF8F2] rounded-3xl border border-[#EDE1D4] shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#3D342F]">Buat Bucket Baru</h2>
              <button type="button" onClick={() => setShowCreateBucket(false)} className="text-[#7D6E66] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#3D342F]">Nama Bucket</label>
              <input
                type="text"
                value={newBucketName}
                onChange={(e) => setNewBucketName(e.target.value)}
                placeholder="contoh: bucket-akademik"
                required
                className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#E5D9CC] rounded-2xl outline-none focus:border-[#E07A5F]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#3D342F]">Deskripsi</label>
              <input
                type="text"
                value={newBucketDesc}
                onChange={(e) => setNewBucketDesc(e.target.value)}
                placeholder="contoh: Penyimpanan data mahasiswa"
                maxLength={200}
                className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#E5D9CC] rounded-2xl outline-none focus:border-[#E07A5F]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateBucket(false)}
                className="px-4 py-2 text-xs font-bold bg-white border border-[#E5D9CC] rounded-full cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-extrabold bg-[#E07A5F] hover:bg-[#C85A3F] text-white rounded-full cursor-pointer"
              >
                Buat Bucket
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL FOLDER BARU */}
      {showCreateFolder && (
        <div className="fixed inset-0 bg-[#2B1914]/45 flex items-center justify-center p-4 z-50">
          <form onSubmit={handleCreateFolder} className="bg-[#FDF8F2] rounded-3xl border border-[#EDE1D4] shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#3D342F]">Folder Baru</h2>
              <button type="button" onClick={() => setShowCreateFolder(false)} className="text-[#7D6E66] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#3D342F]">Nama Folder</label>
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="contoh: Data_Mahasiswa"
                maxLength={120}
                required
                className="w-full px-3.5 py-2.5 text-xs bg-white border border-[#E5D9CC] rounded-2xl outline-none focus:border-[#E07A5F]"
              />
              <p className="text-xs text-[#7D6E66]">
                Lokasi: <span className="font-mono">{activeBucket}/{currentFolder}</span>
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateFolder(false)}
                className="px-4 py-2 text-xs font-bold bg-white border border-[#E5D9CC] rounded-full cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-xs font-extrabold bg-[#E07A5F] hover:bg-[#C85A3F] text-white rounded-full cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL HAPUS BUCKET */}
      {showDeleteBucket && (
        <div className="fixed inset-0 bg-[#2B1914]/45 flex items-center justify-center p-4 z-50">
          <div className="bg-[#FDF8F2] rounded-3xl border border-[#EDE1D4] shadow-xl max-w-md w-full p-6 space-y-4">
            <h2 className="text-base font-extrabold text-[#3D342F]">Hapus Bucket</h2>
            <p className="text-xs font-semibold text-[#6B5B53]">
              Apakah Anda yakin ingin menghapus bucket <strong>{activeBucket}</strong> beserta seluruh folder dan file di dalamnya?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDeleteBucket(false)}
                className="px-4 py-2 text-xs font-bold bg-white border border-[#E5D9CC] rounded-full cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteBucket}
                className="px-5 py-2 text-xs font-extrabold bg-[#B91C1C] hover:bg-[#991B1B] text-white rounded-full cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL PRATINJAU FILE */}
      {previewFile && (
        <div className="fixed inset-0 bg-[#2B1914]/45 flex items-center justify-center p-4 z-50">
          <div className="bg-[#FDF8F2] rounded-3xl border border-[#EDE1D4] shadow-xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-[#3D342F] truncate">{previewFile.fileName}</h2>
              <button type="button" onClick={() => setPreviewFile(null)} className="text-[#7D6E66] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="border border-[#EDE1D4] rounded-2xl p-4 bg-white max-h-[55vh] overflow-auto text-xs space-y-2.5">
              <p className="text-[#7D6E66]">
                Lokasi: <span className="font-mono">{previewFile.bucketName}/{previewFile.folderPath}</span> · Format:{' '}
                <span className="font-mono">{previewFile.fileType}</span> · Ukuran:{' '}
                <span className="font-mono tabular-nums">{formatBytes(previewFile.fileSize)}</span>
                {previewFile.uploadedBy ? ` · Diunggah oleh: ${previewFile.uploadedBy}` : ''}
              </p>
              {(() => {
                const resolvedPreviewUrl = previewFile.previewUrl || previewFile.fileDataUrl;
                if (resolvedPreviewUrl && previewFile.fileType === 'JPG') {
                  return (
                    <img src={resolvedPreviewUrl} alt={previewFile.fileName} className="max-w-full rounded-xl mx-auto" />
                  );
                }
                if (resolvedPreviewUrl && previewFile.fileType === 'PDF') {
                  return (
                    <iframe
                      src={resolvedPreviewUrl}
                      title={previewFile.fileName}
                      className="w-full h-80 bg-white rounded-xl border border-[#EDE1D4]"
                    />
                  );
                }
                return (
                  <pre className="whitespace-pre-wrap bg-[#FDF8F2] p-3.5 rounded-xl border border-[#EDE1D4] text-[#3D342F]">
                    {previewFile.sampleContent || 'File siap diunduh melalui tombol Unduh di bawah.'}
                  </pre>
                );
              })()}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewFile(null)}
                className="px-4 py-2 text-xs font-bold bg-white border border-[#E5D9CC] rounded-full cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => handleDownloadFile(previewFile)}
                className="px-5 py-2 text-xs font-extrabold bg-[#E07A5F] hover:bg-[#C85A3F] text-white rounded-full inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh File
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 px-4 py-2.5 rounded-full text-xs font-bold shadow-lg border z-50 ${
            toast.kind === 'err'
              ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]'
              : 'bg-[#D8EAE0] text-[#2E5F47] border-[#BBDAC9]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
