import React, { useState } from 'react';
import { BookOpen, Feather, Upload, X } from 'lucide-react';
import type { Work, WorkStatus, WorkType } from '../../shared/types';
import { api } from '../api';

export const COVER_THEMES: Array<{
  id: string;
  label: string;
  gradient: string;
  accent: string;
  text: string;
}> = [
  {
    id: 'amber-ink',
    label: 'Mực hổ phách',
    gradient: 'from-stone-900 via-stone-800 to-amber-950',
    accent: 'border-amber-500/40',
    text: 'text-amber-50',
  },
  {
    id: 'jade-mist',
    label: 'Ngọc bích cổ điển',
    gradient: 'from-emerald-950 via-teal-900 to-slate-900',
    accent: 'border-emerald-400/40',
    text: 'text-emerald-50',
  },
  {
    id: 'crimson-velvet',
    label: 'Nhung đỏ thẫm',
    gradient: 'from-rose-950 via-red-950 to-stone-950',
    accent: 'border-rose-400/40',
    text: 'text-rose-50',
  },
  {
    id: 'midnight-indigo',
    label: 'Đêm xanh thẫm',
    gradient: 'from-slate-950 via-indigo-950 to-slate-900',
    accent: 'border-indigo-400/40',
    text: 'text-indigo-50',
  },
  {
    id: 'parchment-gold',
    label: 'Giấy cổ ánh vàng',
    gradient: 'from-amber-100 via-orange-50 to-stone-200',
    accent: 'border-amber-700/30',
    text: 'text-stone-900',
  },
  {
    id: 'plum-dusk',
    label: 'Hoàng hôn tử sắc',
    gradient: 'from-purple-950 via-fuchsia-950 to-stone-950',
    accent: 'border-purple-400/40',
    text: 'text-purple-50',
  },
];

const SUGGESTED_GENRES = [
  'Tiểu thuyết hiện đại',
  'Kỳ ảo / Fantasy',
  'Tiên hiệp / Kiếm hiệp',
  'Trinh thám / Huyền bí',
  'Khoa học viễn tưởng',
  'Ngôn tình / Lãng mạn',
  'Tâm lý / Đời thường',
  'Kinh dị / Siêu nhiên',
  'Lịch sử / Cổ trang',
];

interface CreateWorkModalProps {
  initialWork?: Work | null;
  onClose: () => void;
  onSaved: (work: Work, isNew: boolean) => void;
}

export const CreateWorkModal: React.FC<CreateWorkModalProps> = ({
  initialWork,
  onClose,
  onSaved,
}) => {
  const isEdit = Boolean(initialWork);
  const [title, setTitle] = useState(initialWork?.title ?? '');
  const [type, setType] = useState<WorkType>(initialWork?.type ?? 'novel');
  const [genre, setGenre] = useState(initialWork?.genre ?? '');
  const [synopsis, setSynopsis] = useState(initialWork?.synopsis ?? '');
  const [status, setStatus] = useState<WorkStatus>(initialWork?.status ?? 'writing');
  const [wordGoal, setWordGoal] = useState<number>(initialWork?.wordGoal ?? 30000);
  const [coverTheme, setCoverTheme] = useState(initialWork?.coverTheme ?? 'amber-ink');
  const [coverImage, setCoverImage] = useState<string | undefined>(initialWork?.coverImage);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = String(reader.result);
        const { imageUrl } = await api.uploadImage(dataUrl, 'cover');
        setCoverImage(imageUrl);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không thể tải ảnh bìa lên.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Vui lòng nhập tên tác phẩm.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (isEdit && initialWork) {
        const updated = await api.updateWork(initialWork.id, {
          title: title.trim(),
          type,
          genre: genre.trim(),
          synopsis: synopsis.trim(),
          status,
          wordGoal,
          coverTheme,
          coverImage,
        });
        onSaved(updated, false);
      } else {
        const created = await api.createWork({
          title: title.trim(),
          type,
          genre: genre.trim(),
          synopsis: synopsis.trim(),
          status,
          wordGoal,
          coverTheme,
          coverImage,
          createFirstChapter: true,
        });
        onSaved(created, true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi lưu.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 backdrop-blur-xs p-4">
      <div className="bg-[#fcfaf7] border border-stone-200/90 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-stone-200/80">
          <div>
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              {isEdit ? 'Chỉnh sửa thông tin tác phẩm' : 'Khởi tạo tác phẩm mới'}
            </h2>
            <p className="text-sm text-stone-500 mt-0.5">
              Trang giấy trắng đang chờ câu chuyện của riêng bạn.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          {/* Work Type */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setType('novel');
                if (!isEdit) setWordGoal(50000);
              }}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition ${
                type === 'novel'
                  ? 'border-amber-700 bg-amber-50/70 text-stone-900 shadow-xs'
                  : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
              }`}
            >
              <div className="p-2 rounded-lg bg-amber-900/10 text-amber-800">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-sm">Tiểu thuyết</div>
                <div className="text-xs text-stone-500">Nhiều chương, trường thiên</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setType('short_story');
                if (!isEdit) setWordGoal(3000);
              }}
              className={`flex items-center gap-3 p-3.5 rounded-xl border text-left transition ${
                type === 'short_story'
                  ? 'border-amber-700 bg-amber-50/70 text-stone-900 shadow-xs'
                  : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
              }`}
            >
              <div className="p-2 rounded-lg bg-amber-900/10 text-amber-800">
                <Feather className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-sm">Truyện ngắn</div>
                <div className="text-xs text-stone-500">Gọn gàng, một hoặc ít chương</div>
              </div>
            </button>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">
              Tên tác phẩm <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Nhập tên truyện hoặc tiểu thuyết của bạn..."
              autoFocus
              className="w-full px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-600/30 focus:border-amber-700 transition"
            />
          </div>

          {/* Genre & Word Goal */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Thể loại</label>
              <input
                type="text"
                list="genre-suggestions"
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="Chọn hoặc tự nhập thể loại..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-600/30 focus:border-amber-700"
              />
              <datalist id="genre-suggestions">
                {SUGGESTED_GENRES.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">
                Mục tiêu số từ
              </label>
              <input
                type="number"
                min={100}
                step={500}
                value={wordGoal}
                onChange={(e) => setWordGoal(Number(e.target.value) || 0)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-600/30 focus:border-amber-700"
              />
            </div>
          </div>

          {/* Synopsis */}
          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1.5">
              Giới thiệu / Tóm tắt (tùy chọn)
            </label>
            <textarea
              rows={3}
              value={synopsis}
              onChange={(e) => setSynopsis(e.target.value)}
              placeholder="Ghi ngắn gọn ý tưởng hoặc văn án cho tác phẩm..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-amber-600/30 focus:border-amber-700 resize-none"
            />
          </div>

          {/* Status when editing */}
          {isEdit && (
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">Trạng thái</label>
              <div className="flex gap-2">
                {(
                  [
                    ['draft', 'Bản nháp'],
                    ['writing', 'Đang sáng tác'],
                    ['completed', 'Hoàn thành'],
                  ] as Array<[WorkStatus, string]>
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setStatus(val)}
                    className={`px-3.5 py-1.5 rounded-lg text-sm border transition ${
                      status === val
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Book Cover Appearance */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-stone-700">Bìa sách</label>
              <label className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 hover:text-amber-900 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Tải ảnh bìa riêng
                <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
              </label>
            </div>
            {coverImage ? (
              <div className="flex items-center gap-4 p-3 rounded-xl bg-stone-100 border border-stone-200">
                <img
                  src={coverImage}
                  alt="Ảnh bìa"
                  className="w-16 h-22 object-cover rounded-lg shadow-sm"
                />
                <div className="flex-1 text-xs text-stone-600">
                  Đã chọn ảnh bìa tùy chỉnh.
                </div>
                <button
                  type="button"
                  onClick={() => setCoverImage(undefined)}
                  className="text-xs text-rose-600 hover:underline"
                >
                  Dùng bìa màu
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {COVER_THEMES.map((theme) => (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setCoverTheme(theme.id)}
                    title={theme.label}
                    className={`h-14 rounded-xl bg-gradient-to-br ${theme.gradient} border-2 transition flex items-end p-1.5 ${
                      coverTheme === theme.id
                        ? 'border-amber-600 ring-2 ring-amber-500/30 scale-[1.03]'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <span className={`text-[10px] font-medium truncate ${theme.text}`}>
                      {theme.label.split(' ')[0]}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-stone-200/80">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-stone-600 hover:bg-stone-100 transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-stone-900 text-amber-50 hover:bg-stone-800 disabled:opacity-50 transition shadow-sm"
            >
              {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo và bắt đầu viết'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

