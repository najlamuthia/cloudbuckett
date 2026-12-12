export interface LocalEmailSession {
  uid: string;
  email: string;
  displayName: string;
}

interface StoredEmailAccount {
  uid: string;
  email: string;
  displayName: string;
  saltHex: string;
  hashHex: string;
  createdAt: string;
}

const ACCOUNTS_KEY = 'bucket_storage_email_accounts_v1';
const ACTIVE_SESSION_KEY = 'bucket_storage_active_email_user_v1';

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

async function derivePasswordHash(password: string, salt: Uint8Array): Promise<string> {
  const encoder = new TextEncoder();
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const derived = await window.crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: salt as BufferSource,
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return bytesToHex(new Uint8Array(derived));
  }
  // Fallback only if WebCrypto subtle is unavailable in non-secure context
  let acc = 2166136261;
  const combined = `${bytesToHex(salt)}:${password}`;
  for (let i = 0; i < combined.length; i++) {
    acc ^= combined.charCodeAt(i);
    acc = Math.imul(acc, 16777619);
  }
  return (acc >>> 0).toString(16).padStart(8, '0');
}

function readAccounts(): StoredEmailAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredEmailAccount[]) : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredEmailAccount[]) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Abaikan jika localStorage penuh
  }
}

export function getActiveLocalEmailSession(): LocalEmailSession | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalEmailSession>;
    if (parsed && typeof parsed.uid === 'string' && typeof parsed.email === 'string') {
      return {
        uid: parsed.uid,
        email: parsed.email,
        displayName: parsed.displayName || parsed.email.split('@')[0] || 'Pengguna',
      };
    }
  } catch {
    // Abaikan error parse
  }
  return null;
}

export function clearActiveLocalEmailSession() {
  try {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  } catch {
    // Abaikan
  }
}

function saveActiveSession(session: LocalEmailSession) {
  try {
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Abaikan
  }
}

async function upsertLocalAccountBackup(
  uid: string,
  email: string,
  displayName: string,
  password: string
) {
  const accounts = readAccounts();
  const salt = new Uint8Array(16);
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(salt);
  } else {
    for (let i = 0; i < salt.length; i++) {
      salt[i] = Math.floor(Math.random() * 256);
    }
  }
  const hashHex = await derivePasswordHash(password, salt);
  const nextAccount: StoredEmailAccount = {
    uid,
    email,
    displayName,
    saltHex: bytesToHex(salt),
    hashHex,
    createdAt: new Date().toISOString(),
  };
  const filtered = accounts.filter((a) => a.email !== email);
  writeAccounts([...filtered, nextAccount]);
}

export async function registerLocalEmailAccount(
  emailRaw: string,
  password: string,
  displayNameRaw?: string
): Promise<LocalEmailSession> {
  const email = emailRaw.trim().toLowerCase();
  const displayName = (displayNameRaw?.trim() || email.split('@')[0] || 'Pengguna').slice(0, 120);

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, displayName }),
    });
    if (res.ok) {
      const session = (await res.json()) as LocalEmailSession;
      await upsertLocalAccountBackup(session.uid, session.email, session.displayName, password);
      saveActiveSession(session);
      return session;
    }
    if (res.status !== 404 && res.status !== 405 && res.status < 500) {
      const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
      const err = new Error(body.error || 'Gagal mendaftarkan akun.') as Error & { code?: string };
      err.code = body.code || 'auth/register-failed';
      throw err;
    }
  } catch (err) {
    if (err instanceof Error && 'code' in err && (err as { code?: string }).code) {
      throw err;
    }
    // Lanjut ke fallback localStorage jika server /api tidak tersedia (static hosting / gangguan sementara)
  }

  const accounts = readAccounts();
  if (accounts.some((a) => a.email === email)) {
    const err = new Error('Email ini sudah terdaftar. Silakan pindah ke tab Masuk.') as Error & { code?: string };
    err.code = 'auth/email-already-in-use';
    throw err;
  }

  const uid = `email-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await upsertLocalAccountBackup(uid, email, displayName, password);
  const session: LocalEmailSession = { uid, email, displayName };
  saveActiveSession(session);
  return session;
}

export async function signInLocalEmailAccount(
  emailRaw: string,
  password: string
): Promise<LocalEmailSession> {
  const email = emailRaw.trim().toLowerCase();
  let serverError: (Error & { code?: string }) | null = null;

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      const session = (await res.json()) as LocalEmailSession;
      await upsertLocalAccountBackup(session.uid, session.email, session.displayName, password);
      saveActiveSession(session);
      return session;
    }
    if (res.status !== 405 && res.status < 500) {
      const body = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
      if (body.code || body.error) {
        const err = new Error(body.error || 'Email atau kata sandi salah.') as Error & { code?: string };
        err.code = body.code || (res.status === 404 ? 'auth/user-not-found' : 'auth/invalid-credential');
        serverError = err;
      }
    }
  } catch {
    // Lanjut ke fallback localStorage jika server /api tidak tersedia
  }

  const accounts = readAccounts();
  const found = accounts.find((a) => a.email === email);
  if (found) {
    const candidateHash = await derivePasswordHash(password, hexToBytes(found.saltHex));
    if (candidateHash !== found.hashHex) {
      const err = new Error('Kata sandi salah untuk email ini. Silakan periksa kembali kata sandi Anda.') as Error & {
        code?: string;
      };
      err.code = 'auth/wrong-password';
      throw err;
    }

    // Sinkronkan akun lama dari localStorage ke server jika server tersedia
    try {
      await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: found.email, password, displayName: found.displayName }),
      });
    } catch {
      // Abaikan jika offline / static hosting
    }

    const session: LocalEmailSession = {
      uid: found.uid,
      email: found.email,
      displayName: found.displayName,
    };
    saveActiveSession(session);
    return session;
  }

  if (serverError) {
    throw serverError;
  }

  const err = new Error(
    'Email ini belum terdaftar untuk login kata sandi. Jika sebelumnya masuk dengan Google, gunakan tombol Google di bawah atau daftarkan kata sandi lewat Daftar Akun.'
  ) as Error & { code?: string };
  err.code = 'auth/user-not-found';
  throw err;
}
