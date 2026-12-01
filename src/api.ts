import type {
  AIProvider,
  AppSettings,
  AuthResponse,
  Chapter,
  CharacterProfile,
  StudioDatabase,
  UserPublic,
  Work,
} from '../shared/types';

const IDB_NAME = 'muc_va_trang_studio_v2';
const IDB_STORE = 'kv';
const ACCOUNTS_KEY = 'accounts_v1';
const SESSIONS_KEY = 'sessions_v1';
const TOKEN_STORAGE_KEY = 'muc_va_trang_auth_token';
const GUEST_MODE_KEY = 'muc_va_trang_guest_mode';

const DEFAULT_SETTINGS: AppSettings = {
  aiProvider: 'none',
  editorTheme: 'paper',
  editorFont: 'serif',
  editorFontSize: 18,
  editorLineHeight: 1.85,
};

interface BrowserAccount {
  id: string;
  username: string;
  displayName: string;
  penName?: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

function createEmptyDb(): StudioDatabase {
  return {
    works: [],
    characters: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

function genId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function randomHex(bytes = 16): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(bytes);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Array.from({ length: bytes * 2 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
}

async function hashPasswordBrowser(password: string, salt: string): Promise<string> {
  const payload = `${salt}:${password}:mucvatrang`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(payload);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic hash if subtle crypto is unavailable
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function countWordsFromHtml(html: string): number {
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return 0;
  return text.split(' ').filter(Boolean).length;
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
      localStorage.removeItem(GUEST_MODE_KEY);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage restrictions
  }
}

export function isGuestModeActive(): boolean {
  try {
    return localStorage.getItem(GUEST_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

export function setGuestModeActive(active: boolean): void {
  try {
    if (active) localStorage.setItem(GUEST_MODE_KEY, '1');
    else localStorage.removeItem(GUEST_MODE_KEY);
  } catch {
    // ignore
  }
}

// Detect whether Express backend is running or if hosted statically (e.g. GitHub Pages)
let backendMode: 'unknown' | 'server' | 'browser' = 'unknown';

function isLikelyStaticHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host !== 'localhost' && host !== '127.0.0.1' && host !== '[::1]';
}

async function detectBackendMode(): Promise<'server' | 'browser'> {
  if (backendMode !== 'unknown') return backendMode;
  if (isLikelyStaticHost()) {
    backendMode = 'browser';
    return backendMode;
  }
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1800);
    const res = await fetch('/api/auth/me', { signal: controller.signal });
    window.clearTimeout(timer);
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      backendMode = 'server';
      return backendMode;
    }
  } catch {
    // fallback to browser IndexedDB mode
  }
  backendMode = 'browser';
  return backendMode;
}

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  try {
    const idb = await openIdb();
    const val = await new Promise<T | undefined>((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
    idb.close();
    return val;
  } catch {
    try {
      const raw = localStorage.getItem(`mvt_fb_${key}`);
      return raw ? (JSON.parse(raw) as T) : undefined;
    } catch {
      return undefined;
    }
  }
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    const idb = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    idb.close();
  } catch {
    localStorage.setItem(`mvt_fb_${key}`, JSON.stringify(value));
  }
}

async function getBrowserCurrentUser(): Promise<UserPublic | null> {
  const token = getStoredToken();
  if (!token) return null;
  const sessions = (await idbGet<Record<string, string>>(SESSIONS_KEY)) ?? {};
  const userId = sessions[token];
  if (!userId) return null;
  const accounts = (await idbGet<BrowserAccount[]>(ACCOUNTS_KEY)) ?? [];
  const found = accounts.find((a) => a.id === userId);
  if (!found) return null;
  return {
    id: found.id,
    username: found.username,
    displayName: found.displayName,
    penName: found.penName,
    createdAt: found.createdAt,
  };
}

async function getBrowserWorkspaceKey(): Promise<string> {
  const user = await getBrowserCurrentUser();
  return user ? `workspace_${user.id}` : 'workspace_guest';
}

async function readBrowserDb(): Promise<StudioDatabase> {
  const wsKey = await getBrowserWorkspaceKey();
  const data = await idbGet<Partial<StudioDatabase>>(wsKey);
  if (data) {
    return {
      works: Array.isArray(data.works) ? data.works : [],
      characters: Array.isArray(data.characters) ? data.characters : [],
      settings: { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) },
    };
  }
  return createEmptyDb();
}

async function writeBrowserDb(db: StudioDatabase): Promise<void> {
  const wsKey = await getBrowserWorkspaceKey();
  await idbSet(wsKey, db);
}

async function serverRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string>) ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(url, {
    ...options,
    headers,
  });
  if (!res.ok) {
    let message = `Lỗi máy chủ (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export interface DiscoveredGeminiModels {
  generateModels: string[];
  imagenModels: string[];
  allCount: number;
}

export async function discoverGeminiImageModels(apiKey: string): Promise<DiscoveredGeminiModels> {
  const key = apiKey.trim();
  if (!key) throw new Error('Vui lòng nhập Gemini API Key.');
  const base = 'https://generativelanguage.googleapis.com/v1beta';

  const generateModels: string[] = [];
  const imagenModels: string[] = [];
  let allCount = 0;
  let pageToken = '';

  for (let page = 0; page < 5; page++) {
    const url = `${base}/models?pageSize=1000&key=${encodeURIComponent(key)}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`;
    const res = await fetch(url);
    if (!res.ok) {
      let detail = '';
      try {
        const j = (await res.json()) as { error?: { message?: string } };
        detail = j.error?.message ? `: ${j.error.message}` : '';
      } catch {
        // ignore
      }
      throw new Error(`Khóa Gemini API lỗi (${res.status})${detail}`);
    }
    const data = (await res.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
      nextPageToken?: string;
    };
    const list = data.models ?? [];
    allCount += list.length;
    for (const m of list) {
      const id = (m.name || '').replace(/^models\//, '');
      const methods = m.supportedGenerationMethods ?? [];
      if (/gemini.*image/i.test(id) && methods.includes('generateContent')) {
        if (!generateModels.includes(id)) generateModels.push(id);
      } else if (/^imagen/i.test(id) && methods.includes('predict')) {
        if (!imagenModels.includes(id)) imagenModels.push(id);
      }
    }
    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  // Sort newest stable/flash image models first
  const rank = (name: string) => {
    let score = 0;
    if (name.includes('3.1')) score += 40;
    else if (name.includes('3.0') || name.includes('gemini-3-')) score += 30;
    else if (name.includes('2.5')) score += 20;
    else if (name.includes('4.0')) score += 35;
    if (name.includes('flash')) score += 8;
    if (name.includes('fast')) score += 5;
    if (!name.includes('preview') && !name.includes('exp')) score += 4;
    return -score;
  };
  generateModels.sort((a, b) => rank(a) - rank(b));
  imagenModels.sort((a, b) => rank(a) - rank(b));

  return { generateModels, imagenModels, allCount };
}

async function generateAIImageInBrowser(
  prompt: string,
  settings: AppSettings,
  providerOverride?: AIProvider,
  seed?: number
): Promise<{ imageUrl: string; providerUsed: AIProvider }> {
  const provider = providerOverride ?? settings.aiProvider;
  const effectiveSeed = seed ?? Math.floor(Math.random() * 999999);

  if (provider === 'none') {
    throw new Error(
      'Chưa chọn nhà cung cấp vẽ AI nâng cao. Hãy mở Cài đặt AI để chọn Pollinations (miễn phí) hoặc nhập API Key.'
    );
  }

  if (provider === 'pollinations') {
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=768&height=1024&seed=${effectiveSeed}&nologo=true`;
    try {
      const res = await fetch(url);
      if (res.status === 402 || res.status === 429) {
        throw new Error(
          'Pollinations miễn phí giới hạn 1 ảnh mỗi 45 giây. Vui lòng chờ khoảng 30–45 giây rồi bấm vẽ lại.'
        );
      }
      if (!res.ok) {
        throw new Error(`Pollinations đang bận (${res.status}). Hãy thử lại sau vài giây.`);
      }
      const blob = await res.blob();
      if (!blob.type.startsWith('image/')) {
        throw new Error('Pollinations không trả về ảnh hợp lệ. Hãy thử lại sau.');
      }
      return { imageUrl: await blobToDataUrl(blob), providerUsed: provider };
    } catch (err) {
      if (err instanceof Error && err.message.includes('Pollinations')) throw err;
      // Fallback for strict CORS environments: pass direct Pollinations image URL to <img>
      return { imageUrl: url, providerUsed: provider };
    }
  }

  if (provider === 'gemini') {
    const apiKey = settings.geminiApiKey?.trim();
    if (!apiKey) throw new Error('Chưa nhập Gemini API Key trong Cài đặt.');

    const base = 'https://generativelanguage.googleapis.com/v1beta';
    const discovered = await discoverGeminiImageModels(apiKey);

    const customModel = settings.geminiModel?.trim();
    const generateCandidates: string[] = [];
    const imagenCandidates: string[] = [];

    if (customModel) {
      if (/^imagen/i.test(customModel)) imagenCandidates.push(customModel);
      else generateCandidates.push(customModel);
    }

    for (const m of discovered.generateModels) {
      if (!generateCandidates.includes(m)) generateCandidates.push(m);
    }
    for (const m of discovered.imagenModels) {
      if (!imagenCandidates.includes(m)) imagenCandidates.push(m);
    }

    if (generateCandidates.length === 0 && imagenCandidates.length === 0) {
      throw new Error(
        `Khóa Gemini API của bạn hợp lệ (tìm thấy ${discovered.allCount} model văn bản), nhưng Google chưa mở bất kỳ model vẽ ảnh nào (Gemini Image / Imagen) cho khóa này. Bạn có thể bật Billing trên Google AI Studio hoặc chuyển sang Pollinations AI (Miễn phí) trong Cài đặt AI.`
      );
    }

    const attempts: Array<{ model: string; status: number; message: string }> = [];

    for (const model of generateCandidates) {
      const url = `${base}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const modalityVariants: string[][] = [['TEXT', 'IMAGE'], ['IMAGE']];

      for (const modalities of modalityVariants) {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `Create a character portrait illustration: ${prompt}` }] }],
            generationConfig: { responseModalities: modalities },
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            candidates?: Array<{
              content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string } }> };
            }>;
          };
          const parts = data.candidates?.[0]?.content?.parts ?? [];
          for (const part of parts) {
            if (part.inlineData?.data) {
              const mime = part.inlineData.mimeType || 'image/png';
              return {
                imageUrl: `data:${mime};base64,${part.inlineData.data}`,
                providerUsed: provider,
              };
            }
          }
          attempts.push({
            model,
            status: 200,
            message: 'Model không trả về ảnh (có thể bị bộ lọc nội dung từ chối).',
          });
          break;
        }

        let errMsg = '';
        try {
          const errJson = (await res.json()) as { error?: { message?: string } };
          errMsg = errJson.error?.message || '';
        } catch {
          errMsg = '';
        }
        // Only retry alternate modalities if HTTP 400 mentions modalities
        if (res.status === 400 && /modalit/i.test(errMsg) && modalities.length === 2) {
          continue;
        }
        attempts.push({ model, status: res.status, message: errMsg });
        break;
      }
    }

    for (const model of imagenCandidates) {
      const url = `${base}/models/${encodeURIComponent(model)}:predict?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio: '3:4' },
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          predictions?: Array<{ bytesBase64Encoded?: string; mimeType?: string }>;
        };
        const pred = data.predictions?.[0];
        if (pred?.bytesBase64Encoded) {
          const mime = pred.mimeType || 'image/png';
          return {
            imageUrl: `data:${mime};base64,${pred.bytesBase64Encoded}`,
            providerUsed: provider,
          };
        }
      } else {
        let errMsg = '';
        try {
          const errJson = (await res.json()) as { error?: { message?: string } };
          errMsg = errJson.error?.message || '';
        } catch {
          errMsg = '';
        }
        attempts.push({ model, status: res.status, message: errMsg });
      }
    }

    // Never let a 404 hide a real quota (429), billing/permission (400/403) error!
    const primary =
      attempts.find((a) => a.status === 429) ||
      attempts.find((a) => a.status === 403 || a.status === 400) ||
      attempts[0];

    if (primary?.status === 429) {
      throw new Error(
        `Gemini (${primary.model}) báo hết hạn mức miễn phí (429): Google AI Studio hiện đặt hạn mức vẽ ảnh gói miễn phí bằng 0 hoặc đã hết lượt hôm nay. Hãy bật thanh toán (Billing) trên Google AI Studio hoặc chuyển sang Pollinations AI (Miễn phí) trong Cài đặt AI. Chi tiết: ${primary.message.slice(0, 140)}`
      );
    }
    throw new Error(
      `Gemini không vẽ được ảnh với model [${primary?.model || 'N/A'}] (${primary?.status || 'lỗi'}): ${primary?.message?.slice(0, 200) || 'Không rõ nguyên nhân'}`
    );
  }

  if (provider === 'openai') {
    if (!settings.openaiApiKey) throw new Error('Chưa nhập OpenAI API Key trong Cài đặt.');
    const res = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.openaiApiKey}`,
      },
      body: JSON.stringify({
        model: 'dall-e-3',
        prompt,
        n: 1,
        size: '1024x1024',
        response_format: 'b64_json',
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API lỗi (${res.status}).`);
    const data = (await res.json()) as { data?: Array<{ b64_json?: string }> };
    const b64 = data.data?.[0]?.b64_json;
    if (!b64) throw new Error('OpenAI không trả về dữ liệu hình ảnh.');
    return { imageUrl: `data:image/png;base64,${b64}`, providerUsed: provider };
  }

  if (provider === 'huggingface') {
    if (!settings.huggingfaceToken) throw new Error('Chưa nhập HuggingFace Token trong Cài đặt.');
    const res = await fetch(
      'https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${settings.huggingfaceToken}`,
        },
        body: JSON.stringify({ inputs: prompt }),
      }
    );
    if (!res.ok) throw new Error(`HuggingFace API lỗi (${res.status}).`);
    const blob = await res.blob();
    return { imageUrl: await blobToDataUrl(blob), providerUsed: provider };
  }

  throw new Error(
    'Chế độ Stable Diffusion cục bộ cần chạy bản máy chủ local (npm run dev). Trên web tĩnh hãy chọn Pollinations, Gemini, OpenAI hoặc HuggingFace.'
  );
}

export const api = {
  // --- AUTH ---
  getCurrentUser: async (): Promise<UserPublic | null> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      const res = await serverRequest<{ user: UserPublic | null }>('/api/auth/me');
      if (!res.user && getStoredToken()) setStoredToken(null);
      return res.user;
    }
    const user = await getBrowserCurrentUser();
    if (!user && getStoredToken()) setStoredToken(null);
    return user;
  },

  register: async (input: {
    username: string;
    displayName: string;
    password: string;
  }): Promise<AuthResponse> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      const res = await serverRequest<AuthResponse>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      setStoredToken(res.token);
      return res;
    }

    const username = input.username.trim().toLowerCase();
    const displayName = input.displayName.trim();
    const password = input.password;
    if (!username || username.length < 3) {
      throw new Error('Tên đăng nhập hoặc email phải có ít nhất 3 ký tự.');
    }
    if (!displayName) {
      throw new Error('Vui lòng nhập bút danh hoặc tên hiển thị.');
    }
    if (!password || password.length < 6) {
      throw new Error('Mật khẩu phải có ít nhất 6 ký tự.');
    }

    const accounts = (await idbGet<BrowserAccount[]>(ACCOUNTS_KEY)) ?? [];
    if (accounts.some((a) => a.username === username)) {
      throw new Error('Tên đăng nhập / email này đã được đăng ký.');
    }

    const salt = randomHex(16);
    const passwordHash = await hashPasswordBrowser(password, salt);
    const newAccount: BrowserAccount = {
      id: genId('usr'),
      username,
      displayName,
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    const token = randomHex(24);
    const sessions = (await idbGet<Record<string, string>>(SESSIONS_KEY)) ?? {};
    accounts.push(newAccount);
    sessions[token] = newAccount.id;
    await idbSet(ACCOUNTS_KEY, accounts);
    await idbSet(SESSIONS_KEY, sessions);
    setStoredToken(token);

    // Ensure brand-new user starts with a completely empty bookshelf & character vault
    await idbSet(`workspace_${newAccount.id}`, createEmptyDb());

    return {
      user: {
        id: newAccount.id,
        username: newAccount.username,
        displayName: newAccount.displayName,
        createdAt: newAccount.createdAt,
      },
      token,
    };
  },

  login: async (input: { username: string; password: string }): Promise<AuthResponse> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      const res = await serverRequest<AuthResponse>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      setStoredToken(res.token);
      return res;
    }

    const username = input.username.trim().toLowerCase();
    const password = input.password;
    if (!username || !password) {
      throw new Error('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
    }

    const accounts = (await idbGet<BrowserAccount[]>(ACCOUNTS_KEY)) ?? [];
    const found = accounts.find((a) => a.username === username);
    if (!found) {
      throw new Error('Tên đăng nhập hoặc mật khẩu không chính xác.');
    }
    const candidateHash = await hashPasswordBrowser(password, found.salt);
    if (candidateHash !== found.passwordHash) {
      throw new Error('Tên đăng nhập hoặc mật khẩu không chính xác.');
    }

    const token = randomHex(24);
    const sessions = (await idbGet<Record<string, string>>(SESSIONS_KEY)) ?? {};
    sessions[token] = found.id;
    await idbSet(SESSIONS_KEY, sessions);
    setStoredToken(token);

    return {
      user: {
        id: found.id,
        username: found.username,
        displayName: found.displayName,
        penName: found.penName,
        createdAt: found.createdAt,
      },
      token,
    };
  },

  logout: async (): Promise<void> => {
    const mode = await detectBackendMode();
    const token = getStoredToken();
    if (mode === 'server') {
      try {
        await serverRequest<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
      } catch {
        // ignore network error on logout
      }
    } else if (token) {
      const sessions = (await idbGet<Record<string, string>>(SESSIONS_KEY)) ?? {};
      delete sessions[token];
      await idbSet(SESSIONS_KEY, sessions);
    }
    setStoredToken(null);
    setGuestModeActive(false);
  },

  // --- STUDIO STATE ---
  getState: async (): Promise<StudioDatabase> => {
    const mode = await detectBackendMode();
    if (mode === 'server') return serverRequest<StudioDatabase>('/api/state');
    return readBrowserDb();
  },

  createWork: async (
    payload: Partial<Work> & { createFirstChapter?: boolean }
  ): Promise<Work> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<Work>('/api/works', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    const db = await readBrowserDb();
    const now = new Date().toISOString();
    const title = (payload.title || '').trim();
    if (!title) throw new Error('Vui lòng nhập tên tác phẩm.');

    const chapters: Chapter[] =
      payload.createFirstChapter !== false
        ? [
            {
              id: genId('chap'),
              title: payload.type === 'short_story' ? 'Nội dung' : 'Chương 1',
              content: '',
              summary: '',
              status: 'draft',
              wordCount: 0,
              order: 0,
              createdAt: now,
              updatedAt: now,
            },
          ]
        : [];

    const newWork: Work = {
      id: genId('work'),
      title,
      type: payload.type === 'short_story' ? 'short_story' : 'novel',
      genre: (payload.genre || '').trim(),
      synopsis: (payload.synopsis || '').trim(),
      status: payload.status || 'writing',
      coverTheme: payload.coverTheme || 'amber-ink',
      coverImage: payload.coverImage,
      notes: payload.notes || '',
      wordGoal:
        Number(payload.wordGoal) > 0
          ? Number(payload.wordGoal)
          : payload.type === 'short_story'
            ? 3000
            : 50000,
      chapters,
      createdAt: now,
      updatedAt: now,
    };

    db.works.unshift(newWork);
    await writeBrowserDb(db);
    return newWork;
  },

  updateWork: async (id: string, payload: Partial<Work>): Promise<Work> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<Work>(`/api/works/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    const db = await readBrowserDb();
    const idx = db.works.findIndex((w) => w.id === id);
    if (idx === -1) throw new Error('Không tìm thấy tác phẩm.');
    const existing = db.works[idx];
    const updated: Work = {
      ...existing,
      title: payload.title !== undefined ? payload.title.trim() || existing.title : existing.title,
      type: payload.type ?? existing.type,
      genre: payload.genre !== undefined ? payload.genre.trim() : existing.genre,
      synopsis: payload.synopsis !== undefined ? payload.synopsis : existing.synopsis,
      status: payload.status ?? existing.status,
      coverTheme: payload.coverTheme ?? existing.coverTheme,
      coverImage: payload.coverImage !== undefined ? payload.coverImage : existing.coverImage,
      notes: payload.notes !== undefined ? payload.notes : existing.notes,
      wordGoal: payload.wordGoal !== undefined ? Number(payload.wordGoal) || 0 : existing.wordGoal,
      updatedAt: new Date().toISOString(),
    };
    db.works[idx] = updated;
    await writeBrowserDb(db);
    return updated;
  },

  deleteWork: async (id: string): Promise<{ ok: boolean }> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<{ ok: boolean }>(`/api/works/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    }
    const db = await readBrowserDb();
    db.works = db.works.filter((w) => w.id !== id);
    db.characters = db.characters.map((c) => (c.workId === id ? { ...c, workId: null } : c));
    await writeBrowserDb(db);
    return { ok: true };
  },

  createChapter: async (workId: string, payload: Partial<Chapter>): Promise<Chapter> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<Chapter>(`/api/works/${encodeURIComponent(workId)}/chapters`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    const db = await readBrowserDb();
    const work = db.works.find((w) => w.id === workId);
    if (!work) throw new Error('Không tìm thấy tác phẩm.');
    const now = new Date().toISOString();
    const chapter: Chapter = {
      id: genId('chap'),
      title: (payload.title || '').trim() || `Chương ${work.chapters.length + 1}`,
      content: payload.content || '',
      summary: payload.summary || '',
      status: payload.status || 'draft',
      wordCount: countWordsFromHtml(payload.content || ''),
      order: work.chapters.length,
      createdAt: now,
      updatedAt: now,
    };
    work.chapters.push(chapter);
    work.updatedAt = now;
    await writeBrowserDb(db);
    return chapter;
  },

  updateChapter: async (
    workId: string,
    chapterId: string,
    payload: Partial<Chapter>
  ): Promise<Chapter> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<Chapter>(
        `/api/works/${encodeURIComponent(workId)}/chapters/${encodeURIComponent(chapterId)}`,
        {
          method: 'PUT',
          body: JSON.stringify(payload),
        }
      );
    }
    const db = await readBrowserDb();
    const work = db.works.find((w) => w.id === workId);
    if (!work) throw new Error('Không tìm thấy tác phẩm.');
    const idx = work.chapters.findIndex((c) => c.id === chapterId);
    if (idx === -1) throw new Error('Không tìm thấy chương.');
    const existing = work.chapters[idx];
    const content = payload.content !== undefined ? payload.content : existing.content;
    const now = new Date().toISOString();
    const updated: Chapter = {
      ...existing,
      title: payload.title !== undefined ? payload.title : existing.title,
      content,
      summary: payload.summary !== undefined ? payload.summary : existing.summary,
      status: payload.status ?? existing.status,
      wordCount: countWordsFromHtml(content),
      updatedAt: now,
    };
    work.chapters[idx] = updated;
    work.updatedAt = now;
    await writeBrowserDb(db);
    return updated;
  },

  reorderChapters: async (workId: string, orderedIds: string[]): Promise<Chapter[]> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<Chapter[]>(
        `/api/works/${encodeURIComponent(workId)}/chapters/reorder`,
        {
          method: 'PUT',
          body: JSON.stringify({ orderedIds }),
        }
      );
    }
    const db = await readBrowserDb();
    const work = db.works.find((w) => w.id === workId);
    if (!work) throw new Error('Không tìm thấy tác phẩm.');
    const map = new Map(work.chapters.map((c) => [c.id, c]));
    const next: Chapter[] = [];
    orderedIds.forEach((cid) => {
      const ch = map.get(cid);
      if (ch) {
        next.push({ ...ch, order: next.length });
        map.delete(cid);
      }
    });
    map.forEach((ch) => next.push({ ...ch, order: next.length }));
    work.chapters = next;
    work.updatedAt = new Date().toISOString();
    await writeBrowserDb(db);
    return work.chapters;
  },

  deleteChapter: async (workId: string, chapterId: string): Promise<{ ok: boolean }> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<{ ok: boolean }>(
        `/api/works/${encodeURIComponent(workId)}/chapters/${encodeURIComponent(chapterId)}`,
        {
          method: 'DELETE',
        }
      );
    }
    const db = await readBrowserDb();
    const work = db.works.find((w) => w.id === workId);
    if (!work) throw new Error('Không tìm thấy tác phẩm.');
    work.chapters = work.chapters
      .filter((c) => c.id !== chapterId)
      .map((c, i) => ({ ...c, order: i }));
    work.updatedAt = new Date().toISOString();
    await writeBrowserDb(db);
    return { ok: true };
  },

  createCharacter: async (
    payload: Omit<CharacterProfile, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<CharacterProfile> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<CharacterProfile>('/api/characters', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }
    const db = await readBrowserDb();
    const now = new Date().toISOString();
    const name = (payload.name || '').trim();
    if (!name) throw new Error('Vui lòng nhập tên nhân vật.');
    const created: CharacterProfile = {
      ...payload,
      id: genId('char'),
      name,
      createdAt: now,
      updatedAt: now,
    };
    db.characters.unshift(created);
    await writeBrowserDb(db);
    return created;
  },

  updateCharacter: async (
    id: string,
    payload: Partial<CharacterProfile>
  ): Promise<CharacterProfile> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<CharacterProfile>(`/api/characters/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    const db = await readBrowserDb();
    const idx = db.characters.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Không tìm thấy nhân vật.');
    const existing = db.characters[idx];
    const updated: CharacterProfile = {
      ...existing,
      ...payload,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    db.characters[idx] = updated;
    await writeBrowserDb(db);
    return updated;
  },

  deleteCharacter: async (id: string): Promise<{ ok: boolean }> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<{ ok: boolean }>(`/api/characters/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
    }
    const db = await readBrowserDb();
    db.characters = db.characters.filter((c) => c.id !== id);
    await writeBrowserDb(db);
    return { ok: true };
  },

  uploadImage: async (dataUrl: string, prefix = 'img'): Promise<{ imageUrl: string }> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<{ imageUrl: string }>('/api/upload-image', {
        method: 'POST',
        body: JSON.stringify({ dataUrl, prefix }),
      });
    }
    return { imageUrl: dataUrl };
  },

  generateAIImage: async (payload: {
    prompt: string;
    provider?: AIProvider;
    seed?: number;
  }): Promise<{ imageUrl: string; providerUsed: AIProvider }> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<{ imageUrl: string; providerUsed: AIProvider }>(
        '/api/characters/generate-ai-image',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );
    }
    const db = await readBrowserDb();
    return generateAIImageInBrowser(payload.prompt, db.settings, payload.provider, payload.seed);
  },

  updateSettings: async (payload: Partial<AppSettings>): Promise<AppSettings> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<AppSettings>('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    const db = await readBrowserDb();
    db.settings = { ...db.settings, ...payload };
    await writeBrowserDb(db);
    return db.settings;
  },

  downloadBackup: async (): Promise<void> => {
    const db = await api.getState();
    const blob = new Blob([JSON.stringify(db, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'muc-va-trang-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  },

  restoreBackup: async (data: StudioDatabase): Promise<StudioDatabase> => {
    const mode = await detectBackendMode();
    if (mode === 'server') {
      return serverRequest<StudioDatabase>('/api/restore', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    }
    if (!Array.isArray(data.works) || !Array.isArray(data.characters)) {
      throw new Error('Tệp sao lưu không đúng định dạng.');
    }
    const current = await readBrowserDb();
    const nextDb: StudioDatabase = {
      works: data.works,
      characters: data.characters,
      settings: { ...current.settings, ...(data.settings ?? {}) },
    };
    await writeBrowserDb(nextDb);
    return nextDb;
  },
};
