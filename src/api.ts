import type {
  AIProvider,
  AppSettings,
  Chapter,
  CharacterProfile,
  StudioDatabase,
  Work,
} from '../shared/types';

const IDB_NAME = 'muc_va_trang_studio_v1';
const IDB_STORE = 'kv';
const IDB_KEY = 'database';
const LS_FALLBACK_KEY = 'muc_va_trang_studio_fallback_v1';

const DEFAULT_SETTINGS: AppSettings = {
  aiProvider: 'none',
  editorTheme: 'paper',
  editorFont: 'serif',
  editorFontSize: 18,
  editorLineHeight: 1.85,
};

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

function countWordsFromHtml(html: string): number {
  const text = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return 0;
  return text.split(' ').filter(Boolean).length;
}

// Detect whether the local Node/Express backend is reachable; otherwise run seamlessly in browser IndexedDB mode (for GitHub Pages / static hosting)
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
    const res = await fetch('/api/state', { signal: controller.signal });
    window.clearTimeout(timer);
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      backendMode = 'server';
      return backendMode;
    }
  } catch {
    // No backend server running -> fall back seamlessly to browser storage
  }
  backendMode = 'browser';
  return backendMode;
}

// IndexedDB helper for large stories, novels, cover images, and character portraits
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

async function readBrowserDb(): Promise<StudioDatabase> {
  try {
    const idb = await openIdb();
    const data = await new Promise<Partial<StudioDatabase> | undefined>((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => resolve(req.result as Partial<StudioDatabase> | undefined);
      req.onerror = () => reject(req.error);
    });
    idb.close();
    if (data) {
      return {
        works: Array.isArray(data.works) ? data.works : [],
        characters: Array.isArray(data.characters) ? data.characters : [],
        settings: { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) },
      };
    }
  } catch {
    try {
      const raw = localStorage.getItem(LS_FALLBACK_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<StudioDatabase>;
        return {
          works: Array.isArray(parsed.works) ? parsed.works : [],
          characters: Array.isArray(parsed.characters) ? parsed.characters : [],
          settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
        };
      }
    } catch {
      // ignore storage errors
    }
  }
  return createEmptyDb();
}

async function writeBrowserDb(db: StudioDatabase): Promise<void> {
  try {
    const idb = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = idb.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(db, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    idb.close();
  } catch {
    try {
      localStorage.setItem(LS_FALLBACK_KEY, JSON.stringify(db));
    } catch {
      throw new Error('Không thể lưu dữ liệu vào trình duyệt (hết dung lượng lưu trữ).');
    }
  }
}

async function serverRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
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
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Pollinations đang bận (${res.status}). Hãy thử lại hoặc dùng Chân dung Studio.`);
    }
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) {
      throw new Error('Pollinations không trả về ảnh hợp lệ. Hãy thử lại sau.');
    }
    return { imageUrl: await blobToDataUrl(blob), providerUsed: provider };
  }

  if (provider === 'gemini') {
    if (!settings.geminiApiKey) throw new Error('Chưa nhập Gemini API Key trong Cài đặt.');
    const flashUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent?key=${encodeURIComponent(settings.geminiApiKey)}`;
    const res = await fetch(flashUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `Generate a character portrait illustration: ${prompt}` }] }],
        generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
      }),
    });
    if (!res.ok) {
      throw new Error(`Gemini API lỗi (${res.status}). Kiểm tra lại khóa API của bạn.`);
    }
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
    throw new Error('Gemini không trả về hình ảnh.');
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
    'Chế độ Stable Diffusion cục bộ cần chạy bản máy chủ local (npm run dev). Trên bản web tĩnh hãy chọn Pollinations, Gemini, OpenAI hoặc HuggingFace.'
  );
}

export const api = {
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
    // In static browser mode, store dataUrl directly inside IndexedDB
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
