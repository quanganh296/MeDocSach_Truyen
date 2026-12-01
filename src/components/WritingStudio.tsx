import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignJustify,
  AlignLeft,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  BookMarked,
  Check,
  Download,
  Edit3,
  FileText,
  Italic,
  Maximize2,
  Minimize2,
  Minus,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Quote,
  Sparkles,
  Trash2,
  Underline,
  Users,
} from 'lucide-react';
import type {
  AppSettings,
  Chapter,
  ChapterStatus,
  CharacterProfile,
  EditorTheme,
  Work,
} from '../../shared/types';
import { api } from '../api';
import { CharacterPortrait } from '../engine/CharacterPortrait';
import {
  exportWorkAsHtmlBook,
  exportWorkAsMarkdown,
  exportWorkAsTxt,
} from '../utils/exportWork';

interface WritingStudioProps {
  work: Work;
  allCharacters: CharacterProfile[];
  settings: AppSettings;
  onBack: () => void;
  onWorkUpdated: (work: Work) => void;
  onEditWorkMeta: (work: Work) => void;
  onSettingsUpdated: (settings: AppSettings) => void;
  onOpenCharacterStudioForWork: (workId: string, editCharacter?: CharacterProfile) => void;
  onCharacterUpdated: (character: CharacterProfile) => void;
}

const THEME_STYLES: Record<
  EditorTheme,
  {
    shell: string;
    page: string;
    sidebar: string;
    topbar: string;
    border: string;
    text: string;
    muted: string;
    inputBg: string;
  }
> = {
  paper: {
    shell: 'bg-[#f6f3ee]',
    page: 'bg-[#fffefb] shadow-sm border border-stone-200/80',
    sidebar: 'bg-[#faf8f5]',
    topbar: 'bg-[#faf8f5]/95',
    border: 'border-stone-200/90',
    text: 'text-stone-900',
    muted: 'text-stone-500',
    inputBg: 'bg-white',
  },
  sepia: {
    shell: 'bg-[#ede3d2]',
    page: 'bg-[#f6eedf] shadow-sm border border-[#dfd2ba]',
    sidebar: 'bg-[#f2e8d6]',
    topbar: 'bg-[#f2e8d6]/95',
    border: 'border-[#ddd0b8]',
    text: 'text-[#2c2218]',
    muted: 'text-[#6e5b46]',
    inputBg: 'bg-[#fbf6ec]',
  },
  night: {
    shell: 'bg-[#111114]',
    page: 'bg-[#19191e] border border-zinc-800',
    sidebar: 'bg-[#151519]',
    topbar: 'bg-[#151519]/95',
    border: 'border-zinc-800',
    text: 'text-zinc-100',
    muted: 'text-zinc-400',
    inputBg: 'bg-zinc-900',
  },
};

const CHAPTER_STATUS_INFO: Record<ChapterStatus, { label: string; dot: string }> = {
  draft: { label: 'Bản nháp', dot: 'bg-stone-400' },
  revised: { label: 'Đang biên tập', dot: 'bg-amber-500' },
  final: { label: 'Hoàn thiện', dot: 'bg-emerald-500' },
};

function countWords(html: string): number {
  const plain = html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain) return 0;
  return plain.split(' ').filter(Boolean).length;
}

export const WritingStudio: React.FC<WritingStudioProps> = ({
  work,
  allCharacters,
  settings,
  onBack,
  onWorkUpdated,
  onEditWorkMeta,
  onSettingsUpdated,
  onOpenCharacterStudioForWork,
  onCharacterUpdated,
}) => {
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(
    work.chapters[0]?.id ?? null
  );
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [rightTab, setRightTab] = useState<'characters' | 'notes' | 'export'>('characters');
  const [focusMode, setFocusMode] = useState(false);

  const [chapterTitle, setChapterTitle] = useState('');
  const [chapterSummary, setChapterSummary] = useState('');
  const [chapterStatus, setChapterStatus] = useState<ChapterStatus>('draft');
  const [liveWordCount, setLiveWordCount] = useState(0);
  const [workNotes, setWorkNotes] = useState(work.notes || '');
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty'>('saved');
  const [expandedCharId, setExpandedCharId] = useState<string | null>(null);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const notesTimerRef = useRef<number | null>(null);
  const activeChapterIdRef = useRef<string | null>(null);

  const theme = THEME_STYLES[settings.editorTheme] ?? THEME_STYLES.paper;

  const activeChapter = useMemo(
    () => work.chapters.find((c) => c.id === selectedChapterId) ?? work.chapters[0] ?? null,
    [work.chapters, selectedChapterId]
  );

  const linkedCharacters = useMemo(
    () => allCharacters.filter((c) => c.workId === work.id),
    [allCharacters, work.id]
  );

  const unlinkedCharacters = useMemo(
    () => allCharacters.filter((c) => c.workId !== work.id),
    [allCharacters, work.id]
  );

  // Sync editor DOM ONLY when switching to a different chapter
  useEffect(() => {
    const nextId = activeChapter?.id ?? null;
    if (nextId !== activeChapterIdRef.current) {
      activeChapterIdRef.current = nextId;
      setSelectedChapterId(nextId);
      setChapterTitle(activeChapter?.title ?? '');
      setChapterSummary(activeChapter?.summary ?? '');
      setChapterStatus(activeChapter?.status ?? 'draft');
      setLiveWordCount(activeChapter?.wordCount ?? 0);
      if (editorRef.current) {
        editorRef.current.innerHTML = activeChapter?.content ?? '';
      }
      setSaveState('saved');
    }
  }, [activeChapter]);

  useEffect(() => {
    setWorkNotes(work.notes || '');
  }, [work.id]);

  const persistChapterNow = useCallback(
    async (
      chapId: string,
      payload: { title: string; content: string; summary: string; status: ChapterStatus }
    ) => {
      setSaveState('saving');
      try {
        const updated = await api.updateChapter(work.id, chapId, payload);
        onWorkUpdated({
          ...work,
          chapters: work.chapters.map((c) => (c.id === chapId ? updated : c)),
          updatedAt: updated.updatedAt,
        });
        setSaveState('saved');
      } catch {
        setSaveState('dirty');
      }
    },
    [work, onWorkUpdated]
  );

  const scheduleChapterSave = useCallback(
    (overrides?: Partial<{ title: string; summary: string; status: ChapterStatus }>) => {
      if (!activeChapter) return;
      const chapId = activeChapter.id;
      const html = editorRef.current?.innerHTML ?? activeChapter.content;
      const nextTitle = overrides?.title ?? chapterTitle;
      const nextSummary = overrides?.summary ?? chapterSummary;
      const nextStatus = overrides?.status ?? chapterStatus;

      setLiveWordCount(countWords(html));
      setSaveState('dirty');

      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        void persistChapterNow(chapId, {
          title: nextTitle,
          content: html,
          summary: nextSummary,
          status: nextStatus,
        });
      }, 650);
    },
    [activeChapter, chapterTitle, chapterSummary, chapterStatus, persistChapterNow]
  );

  // Keyboard shortcut Ctrl+S to save immediately
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (activeChapter) {
          if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
          void persistChapterNow(activeChapter.id, {
            title: chapterTitle,
            content: editorRef.current?.innerHTML ?? '',
            summary: chapterSummary,
            status: chapterStatus,
          });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeChapter, chapterTitle, chapterSummary, chapterStatus, persistChapterNow]);

  const handleSwitchChapter = async (targetId: string) => {
    if (activeChapter && targetId !== activeChapter.id && saveState === 'dirty') {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      await persistChapterNow(activeChapter.id, {
        title: chapterTitle,
        content: editorRef.current?.innerHTML ?? '',
        summary: chapterSummary,
        status: chapterStatus,
      });
    }
    setSelectedChapterId(targetId);
  };

  const handleAddChapter = async () => {
    const created = await api.createChapter(work.id, {
      title: `Chương ${work.chapters.length + 1}`,
      content: '',
      summary: '',
      status: 'draft',
    });
    const nextWork: Work = {
      ...work,
      chapters: [...work.chapters, created],
      updatedAt: created.updatedAt,
    };
    onWorkUpdated(nextWork);
    activeChapterIdRef.current = null;
    setSelectedChapterId(created.id);
  };

  const handleDeleteChapter = async (chap: Chapter) => {
    if (!window.confirm(`Xóa "${chap.title}"? Thao tác này không thể hoàn tác.`)) return;
    await api.deleteChapter(work.id, chap.id);
    const remaining = work.chapters.filter((c) => c.id !== chap.id);
    onWorkUpdated({ ...work, chapters: remaining });
    if (activeChapter?.id === chap.id) {
      activeChapterIdRef.current = null;
      setSelectedChapterId(remaining[0]?.id ?? null);
    }
  };

  const handleMoveChapter = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= work.chapters.length) return;
    const copy = [...work.chapters];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    const reordered = await api.reorderChapters(
      work.id,
      copy.map((c) => c.id)
    );
    onWorkUpdated({ ...work, chapters: reordered });
  };

  const handleWorkNotesChange = (val: string) => {
    setWorkNotes(val);
    if (notesTimerRef.current) window.clearTimeout(notesTimerRef.current);
    notesTimerRef.current = window.setTimeout(async () => {
      const updated = await api.updateWork(work.id, { notes: val });
      onWorkUpdated(updated);
    }, 700);
  };

  const updateEditorSetting = async (patch: Partial<AppSettings>) => {
    const next = await api.updateSettings(patch);
    onSettingsUpdated(next);
  };

  const execFormat = (cmd: string, value?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value);
    scheduleChapterSave();
  };

  const insertSceneBreak = () => {
    editorRef.current?.focus();
    document.execCommand('insertHTML', false, '<hr class="scene-break" /><p><br></p>');
    scheduleChapterSave();
  };

  const handleLinkExistingCharacter = async (charId: string) => {
    if (!charId) return;
    const updated = await api.updateCharacter(charId, { workId: work.id });
    onCharacterUpdated(updated);
  };

  const handleUnlinkCharacter = async (charId: string) => {
    const updated = await api.updateCharacter(charId, { workId: null });
    onCharacterUpdated(updated);
  };

  const totalWorkWords = useMemo(() => {
    return work.chapters.reduce((acc, c) => {
      if (activeChapter && c.id === activeChapter.id) return acc + liveWordCount;
      return acc + (c.wordCount || 0);
    }, 0);
  }, [work.chapters, activeChapter, liveWordCount]);

  const readingMinutes = Math.max(1, Math.ceil(liveWordCount / 220));

  return (
    <div className={`h-screen flex flex-col overflow-hidden transition-colors duration-200 ${theme.shell} ${theme.text}`}>
      {/* TOP BAR */}
      <header className={`h-14 shrink-0 border-b ${theme.border} ${theme.topbar} backdrop-blur-sm px-3 sm:px-4 flex items-center justify-between gap-2 z-20`}>
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium hover:bg-black/5 transition ${theme.muted}`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Tủ sách</span>
          </button>

          {!focusMode && (
            <button
              type="button"
              onClick={() => setLeftOpen((v) => !v)}
              title="Ẩn/hiện mục lục chương"
              className={`p-1.5 rounded-lg hover:bg-black/5 transition ${theme.muted}`}
            >
              {leftOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
            </button>
          )}

          <div className="h-4 w-px bg-current opacity-15 mx-0.5" />

          <button
            type="button"
            onClick={() => onEditWorkMeta(work)}
            className="flex items-center gap-1.5 min-w-0 group text-left"
            title="Chỉnh sửa thông tin tác phẩm"
          >
            <span className="font-display font-semibold text-base truncate max-w-[160px] sm:max-w-[260px]">
              {work.title}
            </span>
            <Edit3 className="w-3.5 h-3.5 opacity-0 group-hover:opacity-60 transition shrink-0" />
          </button>
        </div>

        {/* Center/Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Save indicator */}
          <span className={`hidden md:inline-flex items-center gap-1 text-xs px-2 ${theme.muted}`}>
            {saveState === 'saving' ? (
              'Đang lưu...'
            ) : saveState === 'dirty' ? (
              'Chưa lưu...'
            ) : (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Đã lưu
              </>
            )}
          </span>

          {/* Theme Switcher */}
          <div className={`inline-flex items-center rounded-lg border ${theme.border} p-0.5 text-[11px]`}>
            {(
              [
                ['paper', 'Sáng'],
                ['sepia', 'Giấy ngà'],
                ['night', 'Đêm'],
              ] as Array<[EditorTheme, string]>
            ).map(([t, lbl]) => (
              <button
                key={t}
                type="button"
                onClick={() => void updateEditorSetting({ editorTheme: t })}
                className={`px-2 py-1 rounded-md transition ${
                  settings.editorTheme === t
                    ? 'bg-amber-700 text-white font-medium'
                    : `${theme.muted} hover:opacity-100`
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Font Family & Size */}
          <div className={`hidden sm:inline-flex items-center rounded-lg border ${theme.border} p-0.5 text-xs`}>
            <button
              type="button"
              onClick={() =>
                void updateEditorSetting({
                  editorFont: settings.editorFont === 'serif' ? 'sans' : 'serif',
                })
              }
              title="Đổi phông chữ có chân / không chân"
              className="px-2 py-1 rounded-md hover:bg-black/5 font-serif-prose"
            >
              {settings.editorFont === 'serif' ? 'Aa Serif' : 'Aa Sans'}
            </button>
            <button
              type="button"
              onClick={() =>
                void updateEditorSetting({
                  editorFontSize: Math.max(14, settings.editorFontSize - 1),
                })
              }
              title="Giảm cỡ chữ"
              className="px-1.5 py-1 rounded-md hover:bg-black/5"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="px-1 text-[11px] opacity-70">{settings.editorFontSize}</span>
            <button
              type="button"
              onClick={() =>
                void updateEditorSetting({
                  editorFontSize: Math.min(26, settings.editorFontSize + 1),
                })
              }
              title="Tăng cỡ chữ"
              className="px-1.5 py-1 rounded-md hover:bg-black/5"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          {/* Zen / Focus mode */}
          <button
            type="button"
            onClick={() => setFocusMode((v) => !v)}
            title={focusMode ? 'Thoát chế độ tập trung' : 'Chế độ tập trung viết'}
            className={`p-1.5 rounded-lg border ${theme.border} hover:bg-black/5 transition`}
          >
            {focusMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {!focusMode && (
            <button
              type="button"
              onClick={() => setRightOpen((v) => !v)}
              title="Ẩn/hiện bảng nhân vật & ghi chú"
              className={`p-1.5 rounded-lg hover:bg-black/5 transition ${theme.muted}`}
            >
              {rightOpen ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
            </button>
          )}
        </div>
      </header>

      {/* MAIN WORKSPACE BODY */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT SIDEBAR: CHAPTERS */}
        {!focusMode && leftOpen && (
          <aside className={`w-64 shrink-0 border-r ${theme.border} ${theme.sidebar} flex flex-col`}>
            <div className={`px-4 py-3.5 border-b ${theme.border} flex items-center justify-between`}>
              <span className="text-xs font-semibold uppercase tracking-wider opacity-65">
                Mục lục ({work.chapters.length})
              </span>
              <button
                type="button"
                onClick={handleAddChapter}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-700 text-white text-xs font-medium hover:bg-amber-800 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
              {work.chapters.length === 0 ? (
                <div className={`p-4 text-center text-xs ${theme.muted}`}>
                  Chưa có chương nào. Bấm &ldquo;Thêm&rdquo; để bắt đầu chương đầu tiên.
                </div>
              ) : (
                work.chapters.map((chap, idx) => {
                  const isActive = activeChapter?.id === chap.id;
                  const st = CHAPTER_STATUS_INFO[chap.status] ?? CHAPTER_STATUS_INFO.draft;
                  return (
                    <div
                      key={chap.id}
                      onClick={() => void handleSwitchChapter(chap.id)}
                      className={`group rounded-xl px-3 py-2.5 cursor-pointer transition ${
                        isActive
                          ? settings.editorTheme === 'night'
                            ? 'bg-zinc-800 text-white'
                            : 'bg-amber-900/10 text-stone-900 font-medium'
                          : 'hover:bg-black/5 opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${st.dot}`} />
                            <span className="text-sm truncate">
                              {chap.title || `Chương ${idx + 1}`}
                            </span>
                          </div>
                          <div className={`text-[11px] mt-1 pl-3 ${theme.muted}`}>
                            {(isActive ? liveWordCount : chap.wordCount).toLocaleString('vi-VN')} từ
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleMoveChapter(idx, -1);
                            }}
                            title="Di chuyển lên"
                            className="p-1 rounded hover:bg-black/10 disabled:opacity-25"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === work.chapters.length - 1}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleMoveChapter(idx, 1);
                            }}
                            title="Di chuyển xuống"
                            className="p-1 rounded hover:bg-black/10 disabled:opacity-25"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleDeleteChapter(chap);
                            }}
                            title="Xóa chương"
                            className="p-1 rounded hover:bg-rose-500/20 hover:text-rose-600"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Work Word Goal Progress */}
            <div className={`p-3.5 border-t ${theme.border} text-xs`}>
              <div className="flex justify-between mb-1.5">
                <span className={theme.muted}>Tổng tác phẩm</span>
                <span className="font-semibold">{totalWorkWords.toLocaleString('vi-VN')} từ</span>
              </div>
              {work.wordGoal > 0 && (
                <>
                  <div className="h-1.5 rounded-full bg-black/10 overflow-hidden">
                    <div
                      className="h-full bg-amber-700 transition-all"
                      style={{
                        width: `${Math.min(100, Math.round((totalWorkWords / work.wordGoal) * 100))}%`,
                      }}
                    />
                  </div>
                  <div className={`text-[11px] mt-1 ${theme.muted}`}>
                    Mục tiêu: {work.wordGoal.toLocaleString('vi-VN')} từ (
                    {Math.min(100, Math.round((totalWorkWords / work.wordGoal) * 100))}%)
                  </div>
                </>
              )}
            </div>
          </aside>
        )}

        {/* CENTER: EDITORIAL PROSE CANVAS */}
        <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {!activeChapter ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <p className={`text-sm ${theme.muted} mb-4`}>
                Tác phẩm này chưa có chương nào.
              </p>
              <button
                type="button"
                onClick={handleAddChapter}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-700 text-white text-sm font-medium hover:bg-amber-800 transition"
              >
                <Plus className="w-4 h-4" />
                Tạo chương đầu tiên
              </button>
            </div>
          ) : (
            <>
              {/* Formatting Ribbon */}
              <div className={`shrink-0 px-4 py-2 border-b ${theme.border} flex flex-wrap items-center justify-between gap-2`}>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      execFormat('bold');
                    }}
                    title="In đậm (Ctrl+B)"
                    className="p-1.5 rounded-lg hover:bg-black/10 transition"
                  >
                    <Bold className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      execFormat('italic');
                    }}
                    title="In nghiêng (Ctrl+I)"
                    className="p-1.5 rounded-lg hover:bg-black/10 transition"
                  >
                    <Italic className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      execFormat('underline');
                    }}
                    title="Gạch chân (Ctrl+U)"
                    className="p-1.5 rounded-lg hover:bg-black/10 transition"
                  >
                    <Underline className="w-4 h-4" />
                  </button>
                  <div className="h-4 w-px bg-current opacity-15 mx-1" />
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      execFormat('formatBlock', 'blockquote');
                    }}
                    title="Đoạn trích dẫn"
                    className="p-1.5 rounded-lg hover:bg-black/10 transition"
                  >
                    <Quote className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      insertSceneBreak();
                    }}
                    title="Chèn dấu ngắt cảnh (* * *)"
                    className="px-2 py-1 rounded-lg hover:bg-black/10 text-xs font-serif-prose tracking-widest transition"
                  >
                    * * *
                  </button>
                  <div className="h-4 w-px bg-current opacity-15 mx-1" />
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      execFormat('justifyLeft');
                    }}
                    title="Căn trái"
                    className="p-1.5 rounded-lg hover:bg-black/10 transition"
                  >
                    <AlignLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      execFormat('justifyFull');
                    }}
                    title="Căn đều hai bên"
                    className="p-1.5 rounded-lg hover:bg-black/10 transition"
                  >
                    <AlignJustify className="w-4 h-4" />
                  </button>
                </div>

                {/* Chapter status selector */}
                <select
                  value={chapterStatus}
                  onChange={(e) => {
                    const nextStatus = e.target.value as ChapterStatus;
                    setChapterStatus(nextStatus);
                    scheduleChapterSave({ status: nextStatus });
                  }}
                  className={`text-xs px-2.5 py-1 rounded-lg border ${theme.border} ${theme.inputBg} focus:outline-none`}
                >
                  <option value="draft">Trạng thái: Bản nháp</option>
                  <option value="revised">Trạng thái: Đang biên tập</option>
                  <option value="final">Trạng thái: Hoàn thiện</option>
                </select>
              </div>

              {/* Scrollable Manuscript Paper */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6 sm:py-10">
                <div className={`max-w-3xl mx-auto rounded-2xl px-6 sm:px-14 py-10 sm:py-14 ${theme.page}`}>
                  <input
                    type="text"
                    value={chapterTitle}
                    onChange={(e) => {
                      setChapterTitle(e.target.value);
                      scheduleChapterSave({ title: e.target.value });
                    }}
                    placeholder="Tiêu đề chương..."
                    className="w-full bg-transparent font-display text-2xl sm:text-3xl font-semibold focus:outline-none pb-4 mb-6 border-b border-current/10"
                  />

                  <div
                    ref={editorRef}
                    contentEditable
                    suppressContentEditableWarning
                    data-placeholder="Đặt bút viết câu chuyện của bạn tại đây..."
                    onInput={() => scheduleChapterSave()}
                    style={{
                      fontSize: `${settings.editorFontSize}px`,
                      lineHeight: settings.editorLineHeight,
                    }}
                    className={`prose-editor ${
                      settings.editorFont === 'serif' ? 'font-serif-prose' : 'font-sans-prose'
                    }`}
                  />
                </div>
              </div>

              {/* Bottom Status Bar */}
              <footer className={`h-9 shrink-0 border-t ${theme.border} px-4 flex items-center justify-between text-xs ${theme.muted}`}>
                <div className="flex items-center gap-4">
                  <span>Chương này: {liveWordCount.toLocaleString('vi-VN')} từ</span>
                  <span className="hidden sm:inline">Thời gian đọc ~ {readingMinutes} phút</span>
                </div>
                <div>Ctrl + S để lưu ngay</div>
              </footer>
            </>
          )}
        </main>

        {/* RIGHT CONTEXTUAL SIDEBAR: CHARACTERS / NOTES / EXPORT */}
        {!focusMode && rightOpen && (
          <aside className={`w-80 shrink-0 border-l ${theme.border} ${theme.sidebar} flex flex-col`}>
            <div className={`grid grid-cols-3 border-b ${theme.border} text-xs font-medium`}>
              <button
                type="button"
                onClick={() => setRightTab('characters')}
                className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
                  rightTab === 'characters'
                    ? 'border-amber-700 text-amber-700'
                    : `border-transparent ${theme.muted}`
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Nhân vật
              </button>
              <button
                type="button"
                onClick={() => setRightTab('notes')}
                className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
                  rightTab === 'notes'
                    ? 'border-amber-700 text-amber-700'
                    : `border-transparent ${theme.muted}`
                }`}
              >
                <NotebookPen className="w-3.5 h-3.5" />
                Ghi chú
              </button>
              <button
                type="button"
                onClick={() => setRightTab('export')}
                className={`py-3 flex items-center justify-center gap-1.5 border-b-2 transition ${
                  rightTab === 'export'
                    ? 'border-amber-700 text-amber-700'
                    : `border-transparent ${theme.muted}`
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                Xuất bản
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {rightTab === 'characters' && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenCharacterStudioForWork(work.id)}
                    className="w-full py-2.5 px-3.5 rounded-xl bg-amber-700 text-white text-xs font-semibold hover:bg-amber-800 transition flex items-center justify-center gap-1.5 shadow-xs"
                  >
                    <Sparkles className="w-4 h-4" />
                    Tạo nhân vật từ mô tả
                  </button>

                  {unlinkedCharacters.length > 0 && (
                    <div>
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          void handleLinkExistingCharacter(e.target.value);
                          e.target.value = '';
                        }}
                        className={`w-full text-xs px-3 py-2 rounded-xl border ${theme.border} ${theme.inputBg}`}
                      >
                        <option value="">+ Gắn nhân vật đã tạo từ Kho...</option>
                        {unlinkedCharacters.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} {c.role ? `(${c.role})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {linkedCharacters.length === 0 ? (
                    <div className={`py-10 px-3 text-center text-xs ${theme.muted} border border-dashed ${theme.border} rounded-xl`}>
                      Chưa có nhân vật nào gắn với tác phẩm này. Hãy miêu tả nhân vật để trang tự
                      tạo hình và lưu hồ sơ tại đây để dễ đối chiếu khi viết.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {linkedCharacters.map((char) => {
                        const expanded = expandedCharId === char.id;
                        return (
                          <div
                            key={char.id}
                            className={`rounded-xl border ${theme.border} overflow-hidden ${theme.inputBg}`}
                          >
                            <div
                              onClick={() => setExpandedCharId(expanded ? null : char.id)}
                              className="p-3 flex items-center gap-3 cursor-pointer hover:bg-black/5 transition"
                            >
                              <div className="w-12 h-14 rounded-lg overflow-hidden shrink-0 border border-black/10 bg-stone-900">
                                {char.portraitMode !== 'studio' && char.aiImageUrl ? (
                                  <img
                                    src={char.aiImageUrl}
                                    alt={char.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <CharacterPortrait traits={char.traits} className="w-full h-full" />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="font-semibold text-sm truncate">{char.name}</div>
                                <div className={`text-xs truncate ${theme.muted}`}>
                                  {char.role || 'Nhân vật'} {char.ageText ? `· ${char.ageText}` : ''}
                                </div>
                                <div className="flex items-center gap-1.5 mt-1.5">
                                  <span
                                    title={`Tóc: ${char.traits.hairColorName}`}
                                    className="w-3 h-3 rounded-full border border-black/20"
                                    style={{ backgroundColor: char.traits.hairColor }}
                                  />
                                  <span
                                    title={`Mắt: ${char.traits.eyeColorName}`}
                                    className="w-3 h-3 rounded-full border border-black/20"
                                    style={{ backgroundColor: char.traits.eyeColor }}
                                  />
                                  <span
                                    title={`Trang phục: ${char.traits.outfitPrimaryColorName}`}
                                    className="w-3 h-3 rounded-full border border-black/20"
                                    style={{ backgroundColor: char.traits.outfitPrimaryColor }}
                                  />
                                </div>
                              </div>
                            </div>

                            {expanded && (
                              <div className={`px-3 pb-3 pt-2 border-t ${theme.border} space-y-2 text-xs`}>
                                <p className={`leading-relaxed ${theme.muted}`}>{char.description}</p>
                                {char.personality.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {char.personality.map((p) => (
                                      <span
                                        key={p}
                                        className="px-2 py-0.5 rounded-full bg-amber-700/15 text-amber-800 dark:text-amber-300 text-[11px]"
                                      >
                                        {p}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                <div className="flex items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => onOpenCharacterStudioForWork(work.id, char)}
                                    className="text-amber-700 hover:underline font-medium"
                                  >
                                    Chỉnh sửa hình ảnh
                                  </button>
                                  <span className="opacity-30">·</span>
                                  <button
                                    type="button"
                                    onClick={() => void handleUnlinkCharacter(char.id)}
                                    className="text-rose-600 hover:underline"
                                  >
                                    Gỡ khỏi truyện
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {rightTab === 'notes' && (
                <div className="space-y-4">
                  {activeChapter && (
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1.5">
                        Tóm tắt chương hiện tại
                      </label>
                      <textarea
                        rows={4}
                        value={chapterSummary}
                        onChange={(e) => {
                          setChapterSummary(e.target.value);
                          scheduleChapterSave({ summary: e.target.value });
                        }}
                        placeholder="Ghi chú diễn biến chính của chương này..."
                        className={`w-full p-3 rounded-xl border ${theme.border} ${theme.inputBg} text-xs leading-relaxed focus:outline-none focus:border-amber-700 resize-none`}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1.5">
                      Dàn ý &amp; Bối cảnh toàn tác phẩm
                    </label>
                    <textarea
                      rows={12}
                      value={workNotes}
                      onChange={(e) => handleWorkNotesChange(e.target.value)}
                      placeholder="Ghi lại tuyến cốt truyện, thế giới quan, quy tắc phép thuật, mốc thời gian..."
                      className={`w-full p-3 rounded-xl border ${theme.border} ${theme.inputBg} text-xs leading-relaxed focus:outline-none focus:border-amber-700`}
                    />
                  </div>
                </div>
              )}

              {rightTab === 'export' && (
                <div className="space-y-3">
                  <p className={`text-xs leading-relaxed ${theme.muted}`}>
                    Xuất toàn bộ {work.chapters.length} chương ({totalWorkWords.toLocaleString('vi-VN')} từ)
                    ra tệp để đọc, in ấn hoặc lưu trữ ngoại tuyến.
                  </p>

                  <button
                    type="button"
                    onClick={() => exportWorkAsHtmlBook(work)}
                    className={`w-full p-3.5 rounded-xl border ${theme.border} ${theme.inputBg} hover:border-amber-700 transition text-left flex items-center gap-3`}
                  >
                    <BookMarked className="w-5 h-5 text-amber-700 shrink-0" />
                    <div>
                      <div className="text-sm font-medium">Bản sách HTML (In PDF)</div>
                      <div className={`text-xs ${theme.muted}`}>Định dạng trang sách chuẩn mực</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => exportWorkAsMarkdown(work)}
                    className={`w-full p-3.5 rounded-xl border ${theme.border} ${theme.inputBg} hover:border-amber-700 transition text-left flex items-center gap-3`}
                  >
                    <FileText className="w-5 h-5 text-amber-700 shrink-0" />
                    <div>
                      <div className="text-sm font-medium">Tệp Markdown (.md)</div>
                      <div className={`text-xs ${theme.muted}`}>Giữ nguyên định dạng in đậm, nghiêng</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => exportWorkAsTxt(work)}
                    className={`w-full p-3.5 rounded-xl border ${theme.border} ${theme.inputBg} hover:border-amber-700 transition text-left flex items-center gap-3`}
                  >
                    <Download className="w-5 h-5 text-amber-700 shrink-0" />
                    <div>
                      <div className="text-sm font-medium">Văn bản thuần (.txt)</div>
                      <div className={`text-xs ${theme.muted}`}>Tương thích mọi thiết bị</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};

