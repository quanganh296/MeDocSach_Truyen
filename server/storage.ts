import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { AppSettings, StudioDatabase } from '../shared/types.js';

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const WORKSPACES_DIR = path.join(DATA_DIR, 'workspaces');

export const DEFAULT_SETTINGS: AppSettings = {
  aiProvider: 'none',
  editorTheme: 'paper',
  editorFont: 'serif',
  editorFontSize: 18,
  editorLineHeight: 1.85,
};

function createEmptyDatabase(): StudioDatabase {
  return {
    works: [],
    characters: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function ensureStorageDirs(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  if (!fs.existsSync(WORKSPACES_DIR)) {
    fs.mkdirSync(WORKSPACES_DIR, { recursive: true });
  }
}

function getDbFilePath(ownerKey: string): string {
  const safeKey = ownerKey.replace(/[^a-zA-Z0-9_-]/g, '_') || 'guest';
  return path.join(WORKSPACES_DIR, `${safeKey}.json`);
}

export function readDatabase(ownerKey = 'guest'): StudioDatabase {
  ensureStorageDirs();
  const dbFile = getDbFilePath(ownerKey);
  if (!fs.existsSync(dbFile)) {
    const empty = createEmptyDatabase();
    writeDatabase(empty, ownerKey);
    return empty;
  }
  try {
    const raw = fs.readFileSync(dbFile, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StudioDatabase>;
    return {
      works: Array.isArray(parsed.works) ? parsed.works : [],
      characters: Array.isArray(parsed.characters) ? parsed.characters : [],
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    const empty = createEmptyDatabase();
    writeDatabase(empty, ownerKey);
    return empty;
  }
}

export function writeDatabase(db: StudioDatabase, ownerKey = 'guest'): void {
  ensureStorageDirs();
  const dbFile = getDbFilePath(ownerKey);
  const tempFile = `${dbFile}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tempFile, dbFile);
}

export function saveBase64Image(base64Data: string, prefix = 'char'): string {
  ensureStorageDirs();
  const match = base64Data.match(/^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,(.+)$/i);
  let ext = 'png';
  let payload = base64Data;
  if (match) {
    ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase().replace('+xml', '');
    payload = match[2];
  }
  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(fullPath, Buffer.from(payload, 'base64'));
  return `/uploads/${filename}`;
}

export function saveBufferImage(buffer: Buffer, ext = 'png', prefix = 'ai-char'): string {
  ensureStorageDirs();
  const safeExt = ext.replace(/[^a-z0-9]/gi, '') || 'png';
  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${safeExt}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(fullPath, buffer);
  return `/uploads/${filename}`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
}
