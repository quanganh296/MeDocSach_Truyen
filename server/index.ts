import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import {
  UPLOADS_DIR,
  ensureStorageDirs,
  generateId,
  readDatabase,
  saveBase64Image,
  writeDatabase,
} from './storage.js';
import {
  getUserByToken,
  loginUser,
  logoutToken,
  registerUser,
  updateUserProfile,
} from './auth.js';
import { generateCharacterAIImage } from './aiImage.js';
import type {
  AppSettings,
  Chapter,
  CharacterProfile,
  StudioDatabase,
  Work,
} from '../shared/types.js';

const app = express();
const PORT = Number(process.env.PORT || 3001);

ensureStorageDirs();

app.use(cors());
app.use(express.json({ limit: '15mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

function extractToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim() || null;
  }
  return null;
}

function resolveOwnerKey(req: express.Request): string {
  const user = getUserByToken(extractToken(req));
  return user ? user.id : 'guest';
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

// --- AUTH ROUTES ---
app.post('/api/auth/register', (req, res) => {
  try {
    const { username, displayName, password } = req.body as {
      username?: string;
      displayName?: string;
      password?: string;
    };
    const result = registerUser({
      username: username || '',
      displayName: displayName || '',
      password: password || '',
    });
    // Ensure fresh empty workspace exists for this new author
    readDatabase(result.user.id);
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Lỗi đăng ký.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const { username, password } = req.body as { username?: string; password?: string };
    const result = loginUser({ username: username || '', password: password || '' });
    res.json(result);
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : 'Lỗi đăng nhập.' });
  }
});

app.get('/api/auth/me', (req, res) => {
  const user = getUserByToken(extractToken(req));
  res.json({ user });
});

app.post('/api/auth/logout', (req, res) => {
  logoutToken(extractToken(req));
  res.json({ ok: true });
});

app.put('/api/auth/profile', (req, res) => {
  try {
    const user = getUserByToken(extractToken(req));
    if (!user) {
      res.status(401).json({ error: 'Bạn cần đăng nhập để cập nhật hồ sơ.' });
      return;
    }
    const { displayName, penName } = req.body as { displayName?: string; penName?: string };
    const updated = updateUserProfile(user.id, { displayName, penName });
    res.json({ user: updated });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Lỗi cập nhật hồ sơ.' });
  }
});

// --- STUDIO DATA ROUTES (Scoped per authenticated user or guest) ---
app.get('/api/state', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  res.json(db);
});

app.post('/api/works', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  const body = req.body as Partial<Work> & { createFirstChapter?: boolean };
  const now = new Date().toISOString();

  const title = (body.title || '').trim();
  if (!title) {
    res.status(400).json({ error: 'Vui lòng nhập tên tác phẩm.' });
    return;
  }

  const initialChapters: Chapter[] =
    body.createFirstChapter !== false
      ? [
          {
            id: generateId('chap'),
            title: body.type === 'short_story' ? 'Nội dung' : 'Chương 1',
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
    id: generateId('work'),
    title,
    type: body.type === 'short_story' ? 'short_story' : 'novel',
    genre: (body.genre || '').trim(),
    synopsis: (body.synopsis || '').trim(),
    status: body.status || 'writing',
    coverTheme: body.coverTheme || 'amber-ink',
    coverImage: body.coverImage,
    notes: body.notes || '',
    wordGoal: Number(body.wordGoal) > 0 ? Number(body.wordGoal) : body.type === 'short_story' ? 3000 : 50000,
    chapters: initialChapters,
    createdAt: now,
    updatedAt: now,
  };

  db.works.unshift(newWork);
  writeDatabase(db, ownerKey);
  res.status(201).json(newWork);
});

app.put('/api/works/:id', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  const idx = db.works.findIndex((w) => w.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Không tìm thấy tác phẩm.' });
    return;
  }
  const existing = db.works[idx];
  const body = req.body as Partial<Work>;
  const updated: Work = {
    ...existing,
    title: body.title !== undefined ? body.title.trim() || existing.title : existing.title,
    type: body.type ?? existing.type,
    genre: body.genre !== undefined ? body.genre.trim() : existing.genre,
    synopsis: body.synopsis !== undefined ? body.synopsis : existing.synopsis,
    status: body.status ?? existing.status,
    coverTheme: body.coverTheme ?? existing.coverTheme,
    coverImage: body.coverImage !== undefined ? body.coverImage : existing.coverImage,
    notes: body.notes !== undefined ? body.notes : existing.notes,
    wordGoal: body.wordGoal !== undefined ? Number(body.wordGoal) || 0 : existing.wordGoal,
    updatedAt: new Date().toISOString(),
  };

  db.works[idx] = updated;
  writeDatabase(db, ownerKey);
  res.json(updated);
});

app.delete('/api/works/:id', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  const exists = db.works.some((w) => w.id === req.params.id);
  if (!exists) {
    res.status(404).json({ error: 'Không tìm thấy tác phẩm.' });
    return;
  }
  db.works = db.works.filter((w) => w.id !== req.params.id);
  db.characters = db.characters.map((c) =>
    c.workId === req.params.id ? { ...c, workId: null } : c
  );
  writeDatabase(db, ownerKey);
  res.json({ ok: true });
});

app.post('/api/works/:workId/chapters', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  const work = db.works.find((w) => w.id === req.params.workId);
  if (!work) {
    res.status(404).json({ error: 'Không tìm thấy tác phẩm.' });
    return;
  }
  const now = new Date().toISOString();
  const body = req.body as Partial<Chapter>;
  const nextOrder = work.chapters.length;
  const chapter: Chapter = {
    id: generateId('chap'),
    title: (body.title || '').trim() || `Chương ${nextOrder + 1}`,
    content: body.content || '',
    summary: body.summary || '',
    status: body.status || 'draft',
    wordCount: countWordsFromHtml(body.content || ''),
    order: nextOrder,
    createdAt: now,
    updatedAt: now,
  };
  work.chapters.push(chapter);
  work.updatedAt = now;
  writeDatabase(db, ownerKey);
  res.status(201).json(chapter);
});

app.put('/api/works/:workId/chapters/reorder', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  const work = db.works.find((w) => w.id === req.params.workId);
  if (!work) {
    res.status(404).json({ error: 'Không tìm thấy tác phẩm.' });
    return;
  }
  const { orderedIds } = req.body as { orderedIds?: string[] };
  if (!Array.isArray(orderedIds)) {
    res.status(400).json({ error: 'Danh sách sắp xếp không hợp lệ.' });
    return;
  }
  const chapterMap = new Map(work.chapters.map((c) => [c.id, c]));
  const reordered: Chapter[] = [];
  orderedIds.forEach((id) => {
    const ch = chapterMap.get(id);
    if (ch) {
      reordered.push({ ...ch, order: reordered.length });
      chapterMap.delete(id);
    }
  });
  chapterMap.forEach((ch) => {
    reordered.push({ ...ch, order: reordered.length });
  });
  work.chapters = reordered;
  work.updatedAt = new Date().toISOString();
  writeDatabase(db, ownerKey);
  res.json(work.chapters);
});

app.put('/api/works/:workId/chapters/:chapterId', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  const work = db.works.find((w) => w.id === req.params.workId);
  if (!work) {
    res.status(404).json({ error: 'Không tìm thấy tác phẩm.' });
    return;
  }
  const idx = work.chapters.findIndex((c) => c.id === req.params.chapterId);
  if (idx === -1) {
    res.status(404).json({ error: 'Không tìm thấy chương.' });
    return;
  }
  const existing = work.chapters[idx];
  const body = req.body as Partial<Chapter>;
  const content = body.content !== undefined ? body.content : existing.content;
  const now = new Date().toISOString();
  const updated: Chapter = {
    ...existing,
    title: body.title !== undefined ? body.title : existing.title,
    content,
    summary: body.summary !== undefined ? body.summary : existing.summary,
    status: body.status ?? existing.status,
    wordCount: countWordsFromHtml(content),
    updatedAt: now,
  };
  work.chapters[idx] = updated;
  work.updatedAt = now;
  writeDatabase(db, ownerKey);
  res.json(updated);
});

app.delete('/api/works/:workId/chapters/:chapterId', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  const work = db.works.find((w) => w.id === req.params.workId);
  if (!work) {
    res.status(404).json({ error: 'Không tìm thấy tác phẩm.' });
    return;
  }
  work.chapters = work.chapters
    .filter((c) => c.id !== req.params.chapterId)
    .map((c, i) => ({ ...c, order: i }));
  work.updatedAt = new Date().toISOString();
  writeDatabase(db, ownerKey);
  res.json({ ok: true });
});

app.post('/api/characters', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  const body = req.body as Omit<CharacterProfile, 'id' | 'createdAt' | 'updatedAt'>;
  const now = new Date().toISOString();
  const name = (body.name || '').trim();
  if (!name) {
    res.status(400).json({ error: 'Vui lòng nhập tên nhân vật.' });
    return;
  }
  const newChar: CharacterProfile = {
    id: generateId('char'),
    workId: body.workId ?? null,
    name,
    role: body.role || '',
    ageText: body.ageText || '',
    description: body.description || '',
    traits: body.traits,
    personality: Array.isArray(body.personality) ? body.personality : [],
    backstory: body.backstory || '',
    portraitMode: body.portraitMode || 'studio',
    aiImageUrl: body.aiImageUrl,
    aiPrompt: body.aiPrompt,
    createdAt: now,
    updatedAt: now,
  };
  db.characters.unshift(newChar);
  writeDatabase(db, ownerKey);
  res.status(201).json(newChar);
});

app.put('/api/characters/:id', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  const idx = db.characters.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Không tìm thấy nhân vật.' });
    return;
  }
  const existing = db.characters[idx];
  const body = req.body as Partial<CharacterProfile>;
  const updated: CharacterProfile = {
    ...existing,
    ...body,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  db.characters[idx] = updated;
  writeDatabase(db, ownerKey);
  res.json(updated);
});

app.delete('/api/characters/:id', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  db.characters = db.characters.filter((c) => c.id !== req.params.id);
  writeDatabase(db, ownerKey);
  res.json({ ok: true });
});

app.post('/api/upload-image', (req, res) => {
  try {
    const { dataUrl, prefix } = req.body as { dataUrl?: string; prefix?: string };
    if (!dataUrl || typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Thiếu dữ liệu ảnh.' });
      return;
    }
    const imageUrl = saveBase64Image(dataUrl, prefix || 'img');
    res.json({ imageUrl });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Lỗi lưu hình ảnh.' });
  }
});

app.post('/api/characters/generate-ai-image', async (req, res) => {
  try {
    const ownerKey = resolveOwnerKey(req);
    const db = readDatabase(ownerKey);
    const { prompt, provider, seed } = req.body as {
      prompt?: string;
      provider?: AppSettings['aiProvider'];
      seed?: number;
    };
    if (!prompt || !prompt.trim()) {
      res.status(400).json({ error: 'Thiếu nội dung mô tả nhân vật.' });
      return;
    }
    const result = await generateCharacterAIImage(
      { prompt: prompt.trim(), provider, seed },
      db.settings
    );
    res.json(result);
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Không thể tạo ảnh AI vào lúc này.',
    });
  }
});

app.put('/api/settings', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  const body = req.body as Partial<AppSettings>;
  db.settings = {
    ...db.settings,
    ...body,
  };
  writeDatabase(db, ownerKey);
  res.json(db.settings);
});

app.get('/api/backup', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const db = readDatabase(ownerKey);
  res.setHeader('Content-Disposition', 'attachment; filename="muc-va-trang-backup.json"');
  res.json(db);
});

app.post('/api/restore', (req, res) => {
  const ownerKey = resolveOwnerKey(req);
  const incoming = req.body as Partial<StudioDatabase>;
  if (!Array.isArray(incoming.works) || !Array.isArray(incoming.characters)) {
    res.status(400).json({ error: 'Tệp sao lưu không đúng định dạng.' });
    return;
  }
  const current = readDatabase(ownerKey);
  const nextDb: StudioDatabase = {
    works: incoming.works,
    characters: incoming.characters,
    settings: { ...current.settings, ...(incoming.settings ?? {}) },
  };
  writeDatabase(nextDb, ownerKey);
  res.json(nextDb);
});

const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`[Mực & Trang] Server đang chạy tại http://localhost:${PORT}`);
});
