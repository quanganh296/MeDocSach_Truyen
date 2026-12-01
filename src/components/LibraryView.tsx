import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Edit3,
  Feather,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import type { CharacterProfile, Work } from '../../shared/types';
import { COVER_THEMES } from './CreateWorkModal';

interface LibraryViewProps {
  works: Work[];
  characters: CharacterProfile[];
  onOpenWork: (workId: string) => void;
  onCreateWork: () => void;
  onEditWork: (work: Work) => void;
  onDeleteWork: (work: Work) => void;
  onOpenCharacterStudio: () => void;
}

const STATUS_BADGE: Record<Work['status'], { label: string; cls: string }> = {
  draft: { label: 'Bản nháp', cls: 'bg-stone-100 text-stone-600 border-stone-200' },
  writing: { label: 'Đang viết', cls: 'bg-amber-50 text-amber-800 border-amber-200/80' },
  completed: { label: 'Hoàn thành', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200/80' },
};

export const LibraryView: React.FC<LibraryViewProps> = ({
  works,
  characters,
  onOpenWork,
  onCreateWork,
  onEditWork,
  onDeleteWork,
  onOpenCharacterStudio,
}) => {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'novel' | 'short_story'>('all');

  const filteredWorks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return works.filter((w) => {
      if (filterType !== 'all' && w.type !== filterType) return false;
      if (!q) return true;
      return (
        w.title.toLowerCase().includes(q) ||
        w.genre.toLowerCase().includes(q) ||
        w.synopsis.toLowerCase().includes(q)
      );
    });
  }, [works, query, filterType]);

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  // STRICT EMPTY STATE: No sample works, no dummy data when author hasn't written anything yet
  if (works.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 sm:py-28 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-stone-100 border border-stone-200/80 text-stone-500 mb-6">
          <Feather className="w-7 h-7 stroke-[1.6]" />
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 tracking-tight">
          Tủ sách hiện đang trống
        </h1>
        <p className="mt-3 text-stone-500 max-w-lg mx-auto leading-relaxed">
          Chưa có truyện ngắn hay tiểu thuyết nào được lưu tại đây. Hãy bắt đầu trang viết đầu tiên
          của riêng bạn hoặc ghé xưởng tạo hình nhân vật từ đoạn miêu tả.
        </p>

        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={onCreateWork}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-stone-900 text-amber-50 font-medium text-sm hover:bg-stone-800 transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Tạo tác phẩm đầu tiên
          </button>
          <button
            type="button"
            onClick={onOpenCharacterStudio}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white border border-stone-300 text-stone-800 font-medium text-sm hover:bg-stone-50 transition"
          >
            <Sparkles className="w-4 h-4 text-amber-700" />
            Tạo nhân vật từ mô tả
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200/80">
        <div>
          <h1 className="font-display text-3xl font-semibold text-stone-900">Tủ sách sáng tác</h1>
          <p className="text-sm text-stone-500 mt-1">
            {works.length} tác phẩm · {characters.length} nhân vật đã lưu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tác phẩm..."
              className="pl-9 pr-3.5 py-2 rounded-xl border border-stone-200 bg-white text-sm text-stone-800 w-48 sm:w-56 focus:outline-none focus:border-amber-700"
            />
          </div>

          <div className="inline-flex rounded-xl border border-stone-200 bg-white p-0.5 text-xs">
            {(
              [
                ['all', 'Tất cả'],
                ['novel', 'Tiểu thuyết'],
                ['short_story', 'Truyện ngắn'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFilterType(k)}
                className={`px-3 py-1.5 rounded-lg font-medium transition ${
                  filterType === k
                    ? 'bg-stone-900 text-white'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onCreateWork}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 text-amber-50 text-sm font-medium hover:bg-stone-800 transition shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Tác phẩm mới
          </button>
        </div>
      </div>

      {/* Works Grid */}
      {filteredWorks.length === 0 ? (
        <div className="py-16 text-center text-stone-500 text-sm">
          Không tìm thấy tác phẩm nào khớp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="mt-7 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredWorks.map((work) => {
            const theme = COVER_THEMES.find((t) => t.id === work.coverTheme) ?? COVER_THEMES[0];
            const totalWords = work.chapters.reduce((sum, c) => sum + (c.wordCount || 0), 0);
            const linkedChars = characters.filter((c) => c.workId === work.id).length;
            const pct =
              work.wordGoal > 0 ? Math.min(100, Math.round((totalWords / work.wordGoal) * 100)) : 0;
            const badge = STATUS_BADGE[work.status];

            return (
              <article
                key={work.id}
                className="group bg-white border border-stone-200/90 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-stone-300 transition flex flex-col"
              >
                {/* Book Cover Banner */}
                <div
                  onClick={() => onOpenWork(work.id)}
                  className={`relative h-44 cursor-pointer overflow-hidden ${
                    work.coverImage ? 'bg-stone-900' : `bg-gradient-to-br ${theme.gradient}`
                  }`}
                >
                  {work.coverImage ? (
                    <>
                      <img
                        src={work.coverImage}
                        alt={work.title}
                        className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/25 to-transparent" />
                    </>
                  ) : (
                    <div
                      className={`absolute inset-3 border ${theme.accent} rounded-xl pointer-events-none`}
                    />
                  )}

                  {/* Book Spine Hint */}
                  <div className="absolute inset-y-0 left-0 w-3 bg-black/20" />

                  <div className="relative h-full p-5 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-black/30 text-white backdrop-blur-xs">
                        {work.type === 'novel' ? (
                          <BookOpen className="w-3 h-3" />
                        ) : (
                          <Feather className="w-3 h-3" />
                        )}
                        {work.type === 'novel' ? 'Tiểu thuyết' : 'Truyện ngắn'}
                      </span>
                      {work.genre && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-white/15 text-white backdrop-blur-xs truncate max-w-[140px]">
                          {work.genre}
                        </span>
                      )}
                    </div>

                    <div>
                      <h2
                        className={`font-display text-xl font-semibold leading-snug line-clamp-2 ${
                          work.coverImage ? 'text-white' : theme.text
                        }`}
                      >
                        {work.title}
                      </h2>
                    </div>
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-xs text-stone-400">
                        Cập nhật {formatDate(work.updatedAt)}
                      </span>
                    </div>

                    {work.synopsis ? (
                      <p className="text-sm text-stone-600 line-clamp-2 leading-relaxed">
                        {work.synopsis}
                      </p>
                    ) : (
                      <p className="text-xs italic text-stone-400">Chưa có tóm tắt</p>
                    )}
                  </div>

                  {/* Progress & Stats */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-stone-500">
                      <span>
                        {work.chapters.length} chương · {totalWords.toLocaleString('vi-VN')} từ
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        {linkedChars} nhân vật
                      </span>
                    </div>

                    {work.wordGoal > 0 && (
                      <div className="h-1.5 rounded-full bg-stone-100 overflow-hidden">
                        <div
                          className="h-full bg-amber-700 rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}

                    <div className="pt-2 flex items-center justify-between gap-2 border-t border-stone-100">
                      <button
                        type="button"
                        onClick={() => onOpenWork(work.id)}
                        className="flex-1 py-2 px-3 rounded-xl bg-stone-900 text-amber-50 text-xs font-medium hover:bg-stone-800 transition text-center"
                      >
                        Mở trang viết
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditWork(work)}
                        title="Chỉnh sửa thông tin"
                        className="p-2 rounded-xl border border-stone-200 text-stone-500 hover:text-stone-800 hover:bg-stone-50 transition"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteWork(work)}
                        title="Xóa tác phẩm"
                        className="p-2 rounded-xl border border-stone-200 text-stone-400 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

