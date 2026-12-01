import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { AuthResponse, UserPublic } from '../shared/types.js';
import { DATA_DIR, ensureStorageDirs, generateId } from './storage.js';

interface StoredUser {
  id: string;
  username: string;
  displayName: string;
  penName?: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface AuthStore {
  users: StoredUser[];
  sessions: Record<string, string>; // token -> userId
}

const AUTH_FILE = path.join(DATA_DIR, 'auth-users.json');

function readAuthStore(): AuthStore {
  ensureStorageDirs();
  if (!fs.existsSync(AUTH_FILE)) {
    const empty: AuthStore = { users: [], sessions: {} };
    writeAuthStore(empty);
    return empty;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf-8')) as Partial<AuthStore>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {},
    };
  } catch {
    const empty: AuthStore = { users: [], sessions: {} };
    writeAuthStore(empty);
    return empty;
  }
}

function writeAuthStore(store: AuthStore): void {
  ensureStorageDirs();
  const tmp = `${AUTH_FILE}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmp, AUTH_FILE);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function toPublicUser(u: StoredUser): UserPublic {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    penName: u.penName,
    createdAt: u.createdAt,
  };
}

export function registerUser(input: {
  username: string;
  displayName: string;
  password: string;
}): AuthResponse {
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

  const store = readAuthStore();
  if (store.users.some((u) => u.username === username)) {
    throw new Error('Tên đăng nhập / email này đã được đăng ký.');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const newUser: StoredUser = {
    id: generateId('usr'),
    username,
    displayName,
    salt,
    passwordHash: hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  };

  const token = crypto.randomBytes(32).toString('hex');
  store.users.push(newUser);
  store.sessions[token] = newUser.id;
  writeAuthStore(store);

  return { user: toPublicUser(newUser), token };
}

export function loginUser(input: { username: string; password: string }): AuthResponse {
  const username = input.username.trim().toLowerCase();
  const password = input.password;

  if (!username || !password) {
    throw new Error('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
  }

  const store = readAuthStore();
  const found = store.users.find((u) => u.username === username);
  if (!found || !verifyPassword(password, found.salt, found.passwordHash)) {
    throw new Error('Tên đăng nhập hoặc mật khẩu không chính xác.');
  }

  const token = crypto.randomBytes(32).toString('hex');
  store.sessions[token] = found.id;
  writeAuthStore(store);

  return { user: toPublicUser(found), token };
}

export function getUserByToken(token?: string | null): UserPublic | null {
  if (!token) return null;
  const store = readAuthStore();
  const userId = store.sessions[token];
  if (!userId) return null;
  const found = store.users.find((u) => u.id === userId);
  return found ? toPublicUser(found) : null;
}

export function logoutToken(token?: string | null): void {
  if (!token) return;
  const store = readAuthStore();
  if (store.sessions[token]) {
    delete store.sessions[token];
    writeAuthStore(store);
  }
}

export function updateUserProfile(
  userId: string,
  patch: { displayName?: string; penName?: string }
): UserPublic {
  const store = readAuthStore();
  const idx = store.users.findIndex((u) => u.id === userId);
  if (idx === -1) throw new Error('Không tìm thấy tài khoản.');
  if (patch.displayName !== undefined && patch.displayName.trim()) {
    store.users[idx].displayName = patch.displayName.trim();
  }
  if (patch.penName !== undefined) {
    store.users[idx].penName = patch.penName.trim();
  }
  writeAuthStore(store);
  return toPublicUser(store.users[idx]);
}

