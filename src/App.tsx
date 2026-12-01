import React, { useCallback, useEffect, useState } from 'react';
import { BookOpen, Feather, LogIn, LogOut, Plus, Settings, Sparkles } from 'lucide-react';
import type {
  AppSettings,
  CharacterProfile,
  StudioDatabase,
  UserPublic,
  Work,
} from '../shared/types';
import { api, isGuestModeActive, setGuestModeActive } from './api';
import { LibraryView } from './components/LibraryView';
import { CreateWorkModal } from './components/CreateWorkModal';
import { WritingStudio } from './components/WritingStudio';
import { CharacterStudio } from './components/CharacterStudio';
import { SettingsModal } from './components/SettingsModal';
import { AuthView } from './components/AuthView';

type ViewMode = 'library' | 'editor' | 'characters';

const INITIAL_SETTINGS: AppSettings = {
  aiProvider: 'none',
  editorTheme: 'paper',
  editorFont: 'serif',
  editorFontSize: 18,
  editorLineHeight: 1.85,
};

export const App: React.FC = () => {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [guestMode, setGuestMode] = useState<boolean>(isGuestModeActive());
  const [authChecking, setAuthChecking] = useState(true);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register' | null>(null);

  const [works, setWorks] = useState<Work[]>([]);
  const [characters, setCharacters] = useState<CharacterProfile[]>([]);
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [view, setView] = useState<ViewMode>('library');
  const [activeWorkId, setActiveWorkId] = useState<string | null>(null);
  const [charStudioContextWorkId, setCharStudioContextWorkId] = useState<string | null>(null);
  const [charStudioEditTarget, setCharStudioEditTarget] = useState<CharacterProfile | null>(null);

  const [showCreateWorkModal, setShowCreateWorkModal] = useState(false);
  const [editingWorkModalTarget, setEditingWorkModalTarget] = useState<Work | null>(null);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const loadWorkspaceData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await api.getState();
      setWorks(data.works);
      setCharacters(data.characters);
      setSettings(data.settings);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Không thể tải dữ liệu không gian sáng tác.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      setAuthChecking(true);
      try {
        const currentUser = await api.getCurrentUser();
        if (!active) return;
        setUser(currentUser);
        if (currentUser || isGuestModeActive()) {
          await loadWorkspaceData();
        } else {
          setLoading(false);
        }
      } catch {
        if (!active) return;
        setUser(null);
        setLoading(false);
      } finally {
        if (active) setAuthChecking(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadWorkspaceData]);

  const handleAuthSuccess = async (loggedInUser: UserPublic) => {
    setUser(loggedInUser);
    setGuestMode(false);
    setGuestModeActive(false);
    setAuthModalTab(null);
    setActiveWorkId(null);
    setView('library');
    await loadWorkspaceData();
  };

  const handleContinueAsGuest = async () => {
    setGuestMode(true);
    setGuestModeActive(true);
    setActiveWorkId(null);
    setView('library');
    await loadWorkspaceData();
  };

  const handleLogout = async () => {
    await api.logout();
    setUser(null);
    setGuestMode(false);
    setWorks([]);
    setCharacters([]);
    setActiveWorkId(null);
    setView('library');
  };

  const activeWork = works.find((w) => w.id === activeWorkId) ?? null;

  const handleWorkSaved = (work: Work, isNew: boolean) => {
    if (isNew) {
      setWorks((prev) => [work, ...prev]);
      setActiveWorkId(work.id);
      setView('editor');
    } else {
      setWorks((prev) => prev.map((w) => (w.id === work.id ? work : w)));
    }
    setShowCreateWorkModal(false);
    setEditingWorkModalTarget(null);
  };

  const handleDeleteWork = async (work: Work) => {
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa tác phẩm "${work.title}"? Các nhân vật thuộc truyện vẫn sẽ được giữ lại trong Kho nhân vật.`
      )
    ) {
      return;
    }
    await api.deleteWork(work.id);
    setWorks((prev) => prev.filter((w) => w.id !== work.id));
    setCharacters((prev) =>
      prev.map((c) => (c.workId === work.id ? { ...c, workId: null } : c))
    );
    if (activeWorkId === work.id) {
      setActiveWorkId(null);
      setView('library');
    }
  };

  const handleCharacterSaved = (char: CharacterProfile, isNew: boolean) => {
    if (isNew) {
      setCharacters((prev) => [char, ...prev]);
    } else {
      setCharacters((prev) => prev.map((c) => (c.id === char.id ? char : c)));
    }
  };

  const handleCharacterDeleted = (charId: string) => {
    setCharacters((prev) => prev.filter((c) => c.id !== charId));
  };

  const handleRestoredDb = (db: StudioDatabase) => {
    setWorks(db.works);
    setCharacters(db.characters);
    setSettings(db.settings);
    setActiveWorkId(null);
    setView('library');
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#faf8f5] flex items-center justify-center text-sm text-stone-500">
        Đang khởi động không gian sáng tác...
      </div>
    );
  }

  // Show clean Login / Register screen when not signed in and not in Guest mode
  if (!user && !guestMode) {
    return (
      <AuthView
        onSuccess={(u) => void handleAuthSuccess(u)}
        onContinueAsGuest={() => void handleContinueAsGuest()}
      />
    );
  }

  // Fullscreen Writing Studio mode
  if (view === 'editor' && activeWork) {
    return (
      <>
        <WritingStudio
          work={activeWork}
          allCharacters={characters}
          settings={settings}
          onBack={() => setView('library')}
          onWorkUpdated={(updated) =>
            setWorks((prev) => prev.map((w) => (w.id === updated.id ? updated : w)))
          }
          onEditWorkMeta={(w) => {
            setEditingWorkModalTarget(w);
            setShowCreateWorkModal(true);
          }}
          onSettingsUpdated={setSettings}
          onOpenCharacterStudioForWork={(workId, editChar) => {
            setCharStudioContextWorkId(workId);
            setCharStudioEditTarget(editChar ?? null);
            setView('characters');
          }}
          onCharacterUpdated={(updated) =>
            setCharacters((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
          }
        />

        {showCreateWorkModal && (
          <CreateWorkModal
            initialWork={editingWorkModalTarget}
            onClose={() => {
              setShowCreateWorkModal(false);
              setEditingWorkModalTarget(null);
            }}
            onSaved={handleWorkSaved}
          />
        )}
      </>
    );
  }

  const authorInitial = (user?.displayName || 'K').trim().charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#faf8f5] text-stone-900 paper-texture flex flex-col">
      {/* Main Studio Navigation Header */}
      <header className="sticky top-0 z-30 bg-[#faf8f5]/90 backdrop-blur-md border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => {
              setCharStudioContextWorkId(null);
              setCharStudioEditTarget(null);
              setView('library');
            }}
            className="flex items-center gap-2.5 text-left group shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-stone-900 text-amber-100 flex items-center justify-center shadow-xs group-hover:bg-amber-900 transition">
              <Feather className="w-5 h-5" />
            </div>
            <div>
              <div className="font-display text-lg font-semibold leading-none tracking-tight text-stone-900">
                Mực &amp; Trang
              </div>
              <div className="text-[11px] text-stone-500 mt-0.5 hidden lg:block">
                Không gian sáng tác truyện &amp; tiểu thuyết
              </div>
            </div>
          </button>

          {/* Primary Nav Tabs */}
          <nav className="flex items-center gap-1 bg-stone-200/60 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setCharStudioContextWorkId(null);
                setCharStudioEditTarget(null);
                setView('library');
              }}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition ${
                view === 'library'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Tủ sách</span>
              {works.length > 0 && (
                <span className="ml-0.5 px-1.5 rounded-full bg-stone-100 text-stone-600 text-[11px]">
                  {works.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setCharStudioContextWorkId(null);
                setCharStudioEditTarget(null);
                setView('characters');
              }}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition ${
                view === 'characters'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Sparkles className="w-4 h-4 text-amber-700" />
              <span>Tạo nhân vật</span>
              {characters.length > 0 && (
                <span className="ml-0.5 px-1.5 rounded-full bg-stone-100 text-stone-600 text-[11px]">
                  {characters.length}
                </span>
              )}
            </button>
          </nav>

          {/* Right Quick Actions & Account */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingWorkModalTarget(null);
                setShowCreateWorkModal(true);
              }}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 text-amber-50 text-xs font-medium hover:bg-stone-800 transition"
            >
              <Plus className="w-4 h-4" />
              Viết mới
            </button>

            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              title="Cài đặt AI & Sao lưu dữ liệu"
              className="p-2 rounded-xl border border-stone-200 bg-white text-stone-600 hover:text-stone-900 hover:border-stone-300 transition"
            >
              <Settings className="w-4 h-4" />
            </button>

            {user ? (
              <div className="flex items-center gap-1.5 pl-1.5 pr-1 py-1 rounded-xl border border-stone-200 bg-white">
                <div
                  className="w-7 h-7 rounded-lg bg-amber-800 text-amber-50 flex items-center justify-center text-xs font-semibold shrink-0"
                  title={`${user.displayName} (@${user.username})`}
                >
                  {authorInitial}
                </div>
                <span className="hidden sm:inline text-xs font-medium text-stone-800 max-w-[110px] truncate pr-1">
                  {user.displayName}
                </span>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  title="Đăng xuất"
                  className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalTab('login')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-700/40 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100 transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Đăng nhập / Đăng ký</span>
                <span className="sm:hidden">Tài khoản</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Page View */}
      <div className="flex-1">
        {loading ? (
          <div className="py-28 text-center text-sm text-stone-500">
            Đang mở không gian sáng tác...
          </div>
        ) : loadError ? (
          <div className="max-w-md mx-auto my-20 p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-3">
            <div className="text-rose-800 font-medium text-sm">{loadError}</div>
            <button
              type="button"
              onClick={() => void loadWorkspaceData()}
              className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-medium hover:bg-rose-800"
            >
              Thử lại
            </button>
          </div>
        ) : view === 'library' ? (
          <LibraryView
            works={works}
            characters={characters}
            onOpenWork={(id) => {
              setActiveWorkId(id);
              setView('editor');
            }}
            onCreateWork={() => {
              setEditingWorkModalTarget(null);
              setShowCreateWorkModal(true);
            }}
            onEditWork={(w) => {
              setEditingWorkModalTarget(w);
              setShowCreateWorkModal(true);
            }}
            onDeleteWork={(w) => void handleDeleteWork(w)}
            onOpenCharacterStudio={() => {
              setCharStudioContextWorkId(null);
              setCharStudioEditTarget(null);
              setView('characters');
            }}
          />
        ) : (
          <CharacterStudio
            key={`${charStudioContextWorkId ?? 'global'}_${charStudioEditTarget?.id ?? 'new'}`}
            works={works}
            characters={characters}
            settings={settings}
            defaultWorkId={charStudioContextWorkId}
            initialEditCharacter={charStudioEditTarget}
            onReturnToWork={(wid) => {
              setActiveWorkId(wid);
              setView('editor');
            }}
            onOpenSettings={() => setShowSettingsModal(true)}
            onCharacterSaved={handleCharacterSaved}
            onCharacterDeleted={handleCharacterDeleted}
          />
        )}
      </div>

      {/* Modals */}
      {showCreateWorkModal && (
        <CreateWorkModal
          initialWork={editingWorkModalTarget}
          onClose={() => {
            setShowCreateWorkModal(false);
            setEditingWorkModalTarget(null);
          }}
          onSaved={handleWorkSaved}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          settings={settings}
          onClose={() => setShowSettingsModal(false)}
          onSaved={setSettings}
          onRestored={handleRestoredDb}
        />
      )}

      {authModalTab && (
        <AuthView
          isModal
          initialTab={authModalTab}
          onSuccess={(u) => void handleAuthSuccess(u)}
          onClose={() => setAuthModalTab(null)}
        />
      )}
    </div>
  );
};

export default App;
