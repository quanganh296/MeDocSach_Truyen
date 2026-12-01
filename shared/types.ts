export type WorkType = 'novel' | 'short_story';
export type WorkStatus = 'draft' | 'writing' | 'completed';
export type ChapterStatus = 'draft' | 'revised' | 'final';

export interface UserPublic {
  id: string;
  username: string;
  displayName: string;
  penName?: string;
  createdAt: string;
}

export interface AuthResponse {
  user: UserPublic;
  token: string;
}

export interface Chapter {
  id: string;
  title: string;
  content: string;
  summary: string;
  status: ChapterStatus;
  wordCount: number;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface Work {
  id: string;
  title: string;
  type: WorkType;
  genre: string;
  synopsis: string;
  status: WorkStatus;
  coverTheme: string;
  coverImage?: string;
  notes: string;
  wordGoal: number;
  chapters: Chapter[];
  createdAt: string;
  updatedAt: string;
}

export type EditorTheme = 'paper' | 'sepia' | 'night';
export type EditorFont = 'serif' | 'sans';

export interface AppSettings {
  editorTheme: EditorTheme;
  editorFont: EditorFont;
  editorFontSize: number;
  editorLineHeight: number;
}

export interface StudioDatabase {
  works: Work[];
  settings: AppSettings;
}
