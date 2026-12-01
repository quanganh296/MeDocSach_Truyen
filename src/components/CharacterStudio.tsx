import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Edit3,
  Image as ImageIcon,
  Layers,
  Plus,
  RefreshCw,
  Save,
  Settings,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  User,
  Wand2,
  X,
} from 'lucide-react';
import type {
  Accessory,
  AgeGroup,
  AppSettings,
  ArtStyle,
  Atmosphere,
  BangsStyle,
  CharacterProfile,
  CharacterVisualTraits,
  Expression,
  EyeShape,
  FaceShape,
  FacialMark,
  FantasyFeature,
  Gender,
  HairStyle,
  OutfitStyle,
  PropItem,
  Work,
} from '../../shared/types';
import { api } from '../api';
import {
  COLOR_PALETTE,
  SKIN_TONES,
  buildAIArtPrompt,
  parseCharacterDescription,
} from '../engine/characterParser';
import { CharacterPortrait, exportSvgToPngDataUrl } from '../engine/CharacterPortrait';
import {
  ACCESSORY_LABELS,
  AGE_LABELS,
  ART_STYLE_LABELS,
  ART_STYLE_META,
  ATMOSPHERE_LABELS,
  BANGS_LABELS,
  EXPRESSION_LABELS,
  EYE_SHAPE_LABELS,
  FACE_SHAPE_LABELS,
  FACIAL_MARK_LABELS,
  FANTASY_FEATURE_LABELS,
  GENDER_LABELS,
  HAIR_STYLE_LABELS,
  OUTFIT_LABELS,
  PROP_LABELS,
} from '../engine/traitLabels';

interface CharacterStudioProps {
  works: Work[];
  characters: CharacterProfile[];
  settings: AppSettings;
  defaultWorkId?: string | null;
  initialEditCharacter?: CharacterProfile | null;
  onReturnToWork?: (workId: string) => void;
  onOpenSettings: () => void;
  onCharacterSaved: (character: CharacterProfile, isNew: boolean) => void;
  onCharacterDeleted: (characterId: string) => void;
}

export const CharacterStudio: React.FC<CharacterStudioProps> = ({
  works,
  characters,
  settings,
  defaultWorkId = null,
  initialEditCharacter = null,
  onReturnToWork,
  onOpenSettings,
  onCharacterSaved,
  onCharacterDeleted,
}) => {
  const [editingId, setEditingId] = useState<string | null>(initialEditCharacter?.id ?? null);
  const [description, setDescription] = useState(initialEditCharacter?.description ?? '');
  const [artStylePreference, setArtStylePreference] = useState<ArtStyle | 'auto'>(
    initialEditCharacter?.traits.artStyle ?? 'auto'
  );
  const [traits, setTraits] = useState<CharacterVisualTraits | null>(
    initialEditCharacter?.traits ?? null
  );
  const [name, setName] = useState(initialEditCharacter?.name ?? '');
  const [role, setRole] = useState(initialEditCharacter?.role ?? '');
  const [ageText, setAgeText] = useState(initialEditCharacter?.ageText ?? '');
  const [workId, setWorkId] = useState<string | null>(
    initialEditCharacter ? initialEditCharacter.workId : defaultWorkId
  );
  const [personality, setPersonality] = useState<string[]>(
    initialEditCharacter?.personality ?? []
  );
  const [newPersonalityTag, setNewPersonalityTag] = useState('');
  const [backstory, setBackstory] = useState(initialEditCharacter?.backstory ?? '');

  const [portraitMode, setPortraitMode] = useState<'studio' | 'ai' | 'upload'>(
    initialEditCharacter?.portraitMode ?? 'studio'
  );
  const [aiImageUrl, setAiImageUrl] = useState<string | undefined>(
    initialEditCharacter?.aiImageUrl
  );
  const [aiPrompt, setAiPrompt] = useState<string>(initialEditCharacter?.aiPrompt ?? '');

  const [showFineTune, setShowFineTune] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [filterWorkId, setFilterWorkId] = useState<string>('all');

  const svgRef = useRef<SVGSVGElement | null>(null);

  const filteredCharacters = useMemo(() => {
    if (filterWorkId === 'all') return characters;
    if (filterWorkId === 'unassigned') return characters.filter((c) => !c.workId);
    return characters.filter((c) => c.workId === filterWorkId);
  }, [characters, filterWorkId]);

  const handleGenerateFromDescription = (randomizeSeed = false) => {
    if (!description.trim()) {
      setFeedback({
        type: 'err',
        text: 'Hãy viết đoạn miêu tả nhân vật của bạn trước khi tạo hình.',
      });
      return;
    }
    setFeedback(null);
    const seed = randomizeSeed ? Math.floor(Math.random() * 999999) + 1 : undefined;
    const parsed = parseCharacterDescription(
      description,
      artStylePreference === 'auto' ? undefined : artStylePreference,
      seed
    );

    setTraits(parsed.traits);
    setAiPrompt(parsed.aiPrompt);
    if (!name.trim() && parsed.suggestedName) setName(parsed.suggestedName);
    if (!role.trim() && parsed.suggestedRole) setRole(parsed.suggestedRole);
    if (!ageText.trim() && parsed.suggestedAgeText) setAgeText(parsed.suggestedAgeText);
    if (parsed.personality.length > 0) {
      setPersonality((prev) => Array.from(new Set([...prev, ...parsed.personality])));
    }
    setPortraitMode('studio');
  };

  const updateTrait = <K extends keyof CharacterVisualTraits>(
    key: K,
    value: CharacterVisualTraits[K]
  ) => {
    setTraits((prev) => {
      if (!prev) return prev;
      const next = { ...prev, [key]: value };
      setAiPrompt(buildAIArtPrompt(next, description));
      return next;
    });
  };

  const toggleArrayTrait = <T extends string>(
    key: 'facialMarks' | 'fantasyFeatures' | 'accessories',
    item: T
  ) => {
    setTraits((prev) => {
      if (!prev) return prev;
      const list = prev[key] as unknown as T[];
      const nextList = list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
      const next = { ...prev, [key]: nextList } as CharacterVisualTraits;
      setAiPrompt(buildAIArtPrompt(next, description));
      return next;
    });
  };

  const handleGenerateAIArtwork = async () => {
    if (!traits) {
      handleGenerateFromDescription();
      return;
    }
    const promptToUse = aiPrompt.trim() || buildAIArtPrompt(traits, description);
    setGeneratingAI(true);
    setFeedback(null);
    try {
      const res = await api.generateAIImage({
        prompt: promptToUse,
        seed: traits.seed,
      });
      setAiImageUrl(res.imageUrl);
      setPortraitMode('ai');
      setFeedback({ type: 'ok', text: 'Đã vẽ tranh nhân vật bằng AI thành công!' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Không thể vẽ ảnh AI.',
      });
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleUploadPortrait = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const { imageUrl } = await api.uploadImage(String(reader.result), 'char');
        setAiImageUrl(imageUrl);
        setPortraitMode('upload');
      } catch (err) {
        setFeedback({
          type: 'err',
          text: err instanceof Error ? err.message : 'Không thể tải ảnh lên.',
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadPortrait = async () => {
    try {
      if (portraitMode !== 'studio' && aiImageUrl) {
        const a = document.createElement('a');
        a.href = aiImageUrl;
        a.download = `${(name || 'nhan-vat').toLowerCase().replace(/\s+/g, '-')}.png`;
        a.click();
        return;
      }
      if (!svgRef.current) return;
      const pngUrl = await exportSvgToPngDataUrl(svgRef.current);
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `${(name || 'nhan-vat').toLowerCase().replace(/\s+/g, '-')}.png`;
      a.click();
    } catch {
      setFeedback({ type: 'err', text: 'Không thể xuất ảnh PNG.' });
    }
  };

  const handleSaveCharacter = async () => {
    if (!traits) {
      setFeedback({
        type: 'err',
        text: 'Hãy bấm "Tạo nhân vật từ mô tả" trước khi lưu.',
      });
      return;
    }
    if (!name.trim()) {
      setFeedback({
        type: 'err',
        text: 'Hãy đặt tên cho nhân vật trước khi lưu.',
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        workId,
        name: name.trim(),
        role: role.trim(),
        ageText: ageText.trim(),
        description: description.trim(),
        traits,
        personality,
        backstory: backstory.trim(),
        portraitMode,
        aiImageUrl,
        aiPrompt,
      };
      if (editingId) {
        const updated = await api.updateCharacter(editingId, payload);
        onCharacterSaved(updated, false);
        setFeedback({ type: 'ok', text: `Đã cập nhật hồ sơ nhân vật "${updated.name}".` });
      } else {
        const created = await api.createCharacter(payload);
        onCharacterSaved(created, true);
        setEditingId(created.id);
        setFeedback({ type: 'ok', text: `Đã lưu nhân vật "${created.name}" vào kho.` });
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Lỗi khi lưu nhân vật.',
      });
    } finally {
      setSaving(false);
    }
  };

  const resetForge = () => {
    setEditingId(null);
    setDescription('');
    setArtStylePreference('auto');
    setTraits(null);
    setName('');
    setRole('');
    setAgeText('');
    setPersonality([]);
    setBackstory('');
    setPortraitMode('studio');
    setAiImageUrl(undefined);
    setAiPrompt('');
    setShowFineTune(false);
    setFeedback(null);
  };

  const loadCharacterIntoForge = (char: CharacterProfile) => {
    setEditingId(char.id);
    setDescription(char.description);
    setArtStylePreference(char.traits.artStyle);
    setTraits(char.traits);
    setName(char.name);
    setRole(char.role);
    setAgeText(char.ageText);
    setWorkId(char.workId);
    setPersonality(char.personality);
    setBackstory(char.backstory);
    setPortraitMode(char.portraitMode);
    setAiImageUrl(char.aiImageUrl);
    setAiPrompt(char.aiPrompt || buildAIArtPrompt(char.traits, char.description));
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteSavedCharacter = async (char: CharacterProfile) => {
    if (!window.confirm(`Xóa nhân vật "${char.name}"?`)) return;
    await api.deleteCharacter(char.id);
    onCharacterDeleted(char.id);
    if (editingId === char.id) resetForge();
  };

  const addCustomPersonality = () => {
    const clean = newPersonalityTag.trim();
    if (!clean) return;
    if (!personality.includes(clean)) {
      setPersonality([...personality, clean]);
    }
    setNewPersonalityTag('');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-stone-200/90">
        <div>
          {defaultWorkId && onReturnToWork && (
            <button
              type="button"
              onClick={() => onReturnToWork(defaultWorkId)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 hover:text-amber-950 mb-2"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Quay lại trang viết tác phẩm
            </button>
          )}
          <h1 className="font-display text-3xl font-semibold text-stone-900">
            Xưởng Tạo Hình Nhân Vật Từ Mô Tả
          </h1>
          <p className="text-sm text-stone-500 mt-1 max-w-2xl">
            Miêu tả ngoại hình, trang phục, thần thái hay bối cảnh nhân vật bằng lời văn tự nhiên —
            hệ thống sẽ phân tích đoạn miêu tả và dựng chân dung khớp từng chi tiết.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {editingId && (
            <button
              type="button"
              onClick={resetForge}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50"
            >
              <Plus className="w-4 h-4" />
              Tạo nhân vật mới
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-xs font-medium text-stone-700 hover:border-amber-700 transition"
          >
            <Settings className="w-4 h-4 text-amber-700" />
            Cài đặt AI vẽ tranh
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="opacity-60 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* MAIN TWO-COLUMN FORGE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: AUTHOR DESCRIPTION & PROFILE FORM */}
        <div className="lg:col-span-7 space-y-6">
          {/* Description Card */}
          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <label
                htmlFor="character-description-input"
                className="text-sm font-semibold text-stone-900 flex items-center gap-2"
              >
                <Wand2 className="w-4 h-4 text-amber-700" />
                Đoạn miêu tả nhân vật của tác giả
              </label>
              <span className="text-xs text-stone-400">Hỗ trợ tiếng Việt tự nhiên &amp; tiếng Anh</span>
            </div>

            <textarea
              id="character-description-input"
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Miêu tả nhân vật bạn tưởng tượng: giới tính, tuổi tác, kiểu tóc và màu tóc, màu mắt (có thể hai màu), biểu cảm thần thái, màu da, vết sẹo/tàn nhang/tai yêu tinh/sừng, trang phục và màu sắc, phụ kiện (kính, khuyên tai, trâm, vương miện), đạo cụ (kiếm, quyền trượng, quạt, hoa...), không gian bối cảnh (ánh trăng, hoa anh đào, lửa, tuyết, thủy mặc...)..."
              className="w-full p-4 rounded-xl border border-stone-300 bg-[#fcfbf9] text-stone-900 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-amber-600/25 focus:border-amber-700 transition"
            />

            {/* Rich Visual Art Style Selector Gallery (9 distinct styles!) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-stone-700">
                  Phong cách thiết kế nhân vật (9 phong cách)
                </div>
                <button
                  type="button"
                  onClick={() => setArtStylePreference('auto')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                    artStylePreference === 'auto'
                      ? 'bg-stone-900 text-amber-50 border-stone-900'
                      : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400'
                  }`}
                >
                  Tự động nhận diện theo mô tả
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ART_STYLE_META.map((style) => {
                  const isSelected =
                    artStylePreference === style.id ||
                    (artStylePreference === 'auto' && traits?.artStyle === style.id);
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => {
                        setArtStylePreference(style.id);
                        if (traits) updateTrait('artStyle', style.id);
                      }}
                      className={`group p-2.5 rounded-xl border text-left transition flex flex-col gap-1 ${
                        isSelected
                          ? 'border-amber-700 bg-amber-50/70 ring-1 ring-amber-600/30 shadow-2xs'
                          : 'border-stone-200 bg-white hover:border-stone-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-semibold text-stone-900">{style.name}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-gradient-to-r ${style.swatch}`}
                        >
                          {style.badge}
                        </span>
                      </div>
                      <span className="text-[11px] text-stone-500 leading-snug line-clamp-2">
                        {style.tagline}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => handleGenerateFromDescription(false)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-stone-900 text-amber-50 text-sm font-semibold hover:bg-stone-800 transition shadow-sm"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                Tạo nhân vật từ mô tả
              </button>

              {traits && (
                <>
                  <button
                    type="button"
                    onClick={() => handleGenerateFromDescription(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-stone-700 text-xs font-medium hover:bg-stone-50 transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Biến thể bối cảnh
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowFineTune((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-medium transition ${
                      showFineTune
                        ? 'border-amber-700 bg-amber-50 text-amber-900'
                        : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    Tinh chỉnh chi tiết
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Extracted Traits Summary */}
          {traits && (
            <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-stone-900 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-700" />
                  Đặc điểm đã trích xuất từ mô tả
                </h3>
                <div className="flex items-center gap-2">
                  {[
                    { label: `Da: ${traits.skinToneName}`, hex: traits.skinTone },
                    { label: `Tóc: ${traits.hairColorName}`, hex: traits.hairColor },
                    { label: `Mắt: ${traits.eyeColorName}`, hex: traits.eyeColor },
                    { label: `Trang phục: ${traits.outfitPrimaryColorName}`, hex: traits.outfitPrimaryColor },
                    { label: `Điểm nhấn: ${traits.outfitAccentColorName}`, hex: traits.outfitAccentColor },
                  ].map((sw) => (
                    <span
                      key={sw.label}
                      title={sw.label}
                      className="w-5 h-5 rounded-full border border-stone-300 shadow-2xs"
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-100">
                  <div className="text-stone-400">Giới tính &amp; Độ tuổi</div>
                  <div className="font-medium text-stone-800 mt-0.5">
                    {GENDER_LABELS[traits.gender]} · {AGE_LABELS[traits.ageGroup]}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-100">
                  <div className="text-stone-400">Tóc</div>
                  <div className="font-medium text-stone-800 mt-0.5">
                    {HAIR_STYLE_LABELS[traits.hairStyle]} ({traits.hairColorName})
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-100">
                  <div className="text-stone-400">Đôi mắt</div>
                  <div className="font-medium text-stone-800 mt-0.5">
                    {EYE_SHAPE_LABELS[traits.eyeShape]} · {traits.eyeColorName}
                    {traits.eyeColorSecondary ? ' (2 màu)' : ''}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-100">
                  <div className="text-stone-400">Thần thái</div>
                  <div className="font-medium text-stone-800 mt-0.5">
                    {EXPRESSION_LABELS[traits.expression]}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-100">
                  <div className="text-stone-400">Trang phục</div>
                  <div className="font-medium text-stone-800 mt-0.5">
                    {OUTFIT_LABELS[traits.outfitStyle]}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-100">
                  <div className="text-stone-400">Không gian / Đạo cụ</div>
                  <div className="font-medium text-stone-800 mt-0.5">
                    {ATMOSPHERE_LABELS[traits.atmosphere]}
                    {traits.propItem !== 'none' ? ` · ${PROP_LABELS[traits.propItem]}` : ''}
                  </div>
                </div>
              </div>

              {traits.extractedKeywords.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] text-stone-400 mr-1">Từ khóa nhận diện:</span>
                  {traits.extractedKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200/80 text-amber-900 text-[11px]"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Collapsible Manual Fine-Tune Panel */}
          {traits && showFineTune && (
            <div className="bg-white border border-amber-200 rounded-2xl p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-stone-900">
                  Tinh chỉnh ngoại hình trực tiếp
                </h3>
                <button
                  type="button"
                  onClick={() => setShowFineTune(false)}
                  className="text-xs text-stone-500 hover:text-stone-800"
                >
                  Thu gọn
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 text-xs">
                <label className="space-y-1">
                  <span className="text-stone-500">Giới tính</span>
                  <select
                    value={traits.gender}
                    onChange={(e) => updateTrait('gender', e.target.value as Gender)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-200 bg-white"
                  >
                    {(Object.keys(GENDER_LABELS) as Gender[]).map((k) => (
                      <option key={k} value={k}>{GENDER_LABELS[k]}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-stone-500">Độ tuổi</span>
                  <select
                    value={traits.ageGroup}
                    onChange={(e) => updateTrait('ageGroup', e.target.value as AgeGroup)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-200 bg-white"
                  >
                    {(Object.keys(AGE_LABELS) as AgeGroup[]).map((k) => (
                      <option key={k} value={k}>{AGE_LABELS[k]}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-stone-500">Khuôn mặt</span>
                  <select
                    value={traits.faceShape}
                    onChange={(e) => updateTrait('faceShape', e.target.value as FaceShape)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-200 bg-white"
                  >
                    {(Object.keys(FACE_SHAPE_LABELS) as FaceShape[]).map((k) => (
                      <option key={k} value={k}>{FACE_SHAPE_LABELS[k]}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-stone-500">Kiểu tóc</span>
                  <select
                    value={traits.hairStyle}
                    onChange={(e) => updateTrait('hairStyle', e.target.value as HairStyle)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-200 bg-white"
                  >
                    {(Object.keys(HAIR_STYLE_LABELS) as HairStyle[]).map((k) => (
                      <option key={k} value={k}>{HAIR_STYLE_LABELS[k]}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-stone-500">Tóc mái</span>
                  <select
                    value={traits.bangsStyle}
                    onChange={(e) => updateTrait('bangsStyle', e.target.value as BangsStyle)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-200 bg-white"
                  >
                    {(Object.keys(BANGS_LABELS) as BangsStyle[]).map((k) => (
                      <option key={k} value={k}>{BANGS_LABELS[k]}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-stone-500">Dáng mắt</span>
                  <select
                    value={traits.eyeShape}
                    onChange={(e) => updateTrait('eyeShape', e.target.value as EyeShape)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-200 bg-white"
                  >
                    {(Object.keys(EYE_SHAPE_LABELS) as EyeShape[]).map((k) => (
                      <option key={k} value={k}>{EYE_SHAPE_LABELS[k]}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-stone-500">Biểu cảm</span>
                  <select
                    value={traits.expression}
                    onChange={(e) => updateTrait('expression', e.target.value as Expression)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-200 bg-white"
                  >
                    {(Object.keys(EXPRESSION_LABELS) as Expression[]).map((k) => (
                      <option key={k} value={k}>{EXPRESSION_LABELS[k]}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-stone-500">Trang phục</span>
                  <select
                    value={traits.outfitStyle}
                    onChange={(e) => updateTrait('outfitStyle', e.target.value as OutfitStyle)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-200 bg-white"
                  >
                    {(Object.keys(OUTFIT_LABELS) as OutfitStyle[]).map((k) => (
                      <option key={k} value={k}>{OUTFIT_LABELS[k]}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-stone-500">Đạo cụ / Vũ khí</span>
                  <select
                    value={traits.propItem}
                    onChange={(e) => updateTrait('propItem', e.target.value as PropItem)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-200 bg-white"
                  >
                    {(Object.keys(PROP_LABELS) as PropItem[]).map((k) => (
                      <option key={k} value={k}>{PROP_LABELS[k]}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 sm:col-span-2 md:col-span-3">
                  <span className="text-stone-500">Bối cảnh &amp; Ánh sáng</span>
                  <select
                    value={traits.atmosphere}
                    onChange={(e) => updateTrait('atmosphere', e.target.value as Atmosphere)}
                    className="w-full px-2.5 py-2 rounded-lg border border-stone-200 bg-white"
                  >
                    {(Object.keys(ATMOSPHERE_LABELS) as Atmosphere[]).map((k) => (
                      <option key={k} value={k}>{ATMOSPHERE_LABELS[k]}</option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Color Swatch Pickers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-stone-100">
                <div>
                  <div className="text-stone-500 mb-1.5">Tông da</div>
                  <div className="flex flex-wrap gap-1.5">
                    {SKIN_TONES.map((st) => (
                      <button
                        key={st.hex}
                        type="button"
                        title={st.name}
                        onClick={() => {
                          updateTrait('skinTone', st.hex);
                          updateTrait('skinToneName', st.name);
                        }}
                        className={`w-6 h-6 rounded-full border-2 ${
                          traits.skinTone === st.hex ? 'border-amber-700 scale-110' : 'border-stone-200'
                        }`}
                        style={{ backgroundColor: st.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-stone-500 mb-1.5">Màu tóc</div>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_PALETTE.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.name}
                        onClick={() => {
                          updateTrait('hairColor', c.hex);
                          updateTrait('hairColorName', c.name);
                        }}
                        className={`w-6 h-6 rounded-full border-2 ${
                          traits.hairColor === c.hex ? 'border-amber-700 scale-110' : 'border-stone-200'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-stone-500 mb-1.5">Màu mắt</div>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_PALETTE.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.name}
                        onClick={() => {
                          updateTrait('eyeColor', c.hex);
                          updateTrait('eyeColorName', c.name);
                        }}
                        className={`w-6 h-6 rounded-full border-2 ${
                          traits.eyeColor === c.hex ? 'border-amber-700 scale-110' : 'border-stone-200'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-stone-500 mb-1.5">Màu trang phục chính &amp; viền</div>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5">
                      <span>Chính</span>
                      <input
                        type="color"
                        value={traits.outfitPrimaryColor}
                        onChange={(e) => updateTrait('outfitPrimaryColor', e.target.value)}
                        className="w-7 h-7 rounded cursor-pointer border-0"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <span>Viền / Điểm nhấn</span>
                      <input
                        type="color"
                        value={traits.outfitAccentColor}
                        onChange={(e) => updateTrait('outfitAccentColor', e.target.value)}
                        className="w-7 h-7 rounded cursor-pointer border-0"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Multi-select toggles: Facial Marks, Fantasy Features, Accessories */}
              <div className="space-y-3 pt-2 border-t border-stone-100 text-xs">
                <div>
                  <div className="text-stone-500 mb-1.5">Dấu ấn khuôn mặt</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(FACIAL_MARK_LABELS) as FacialMark[]).map((mk) => {
                      const active = traits.facialMarks.includes(mk);
                      return (
                        <button
                          key={mk}
                          type="button"
                          onClick={() => toggleArrayTrait('facialMarks', mk)}
                          className={`px-2.5 py-1 rounded-lg border transition ${
                            active
                              ? 'bg-amber-700 text-white border-amber-700'
                              : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-stone-400'
                          }`}
                        >
                          {FACIAL_MARK_LABELS[mk]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-stone-500 mb-1.5">Đặc điểm kỳ ảo</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(FANTASY_FEATURE_LABELS) as FantasyFeature[]).map((ff) => {
                      const active = traits.fantasyFeatures.includes(ff);
                      return (
                        <button
                          key={ff}
                          type="button"
                          onClick={() => toggleArrayTrait('fantasyFeatures', ff)}
                          className={`px-2.5 py-1 rounded-lg border transition ${
                            active
                              ? 'bg-amber-700 text-white border-amber-700'
                              : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-stone-400'
                          }`}
                        >
                          {FANTASY_FEATURE_LABELS[ff]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="text-stone-500 mb-1.5">Phụ kiện</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(Object.keys(ACCESSORY_LABELS) as Accessory[]).map((acc) => {
                      const active = traits.accessories.includes(acc);
                      return (
                        <button
                          key={acc}
                          type="button"
                          onClick={() => toggleArrayTrait('accessories', acc)}
                          className={`px-2.5 py-1 rounded-lg border transition ${
                            active
                              ? 'bg-amber-700 text-white border-amber-700'
                              : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-stone-400'
                          }`}
                        >
                          {ACCESSORY_LABELS[acc]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Save Character Profile Metadata Card */}
          <div className="bg-white border border-stone-200/90 rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-semibold text-stone-900">
              Hồ sơ lưu trữ nhân vật
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Tên nhân vật <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nhập tên nhân vật..."
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:border-amber-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Thuộc tác phẩm
                </label>
                <select
                  value={workId ?? ''}
                  onChange={(e) => setWorkId(e.target.value || null)}
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:border-amber-700"
                >
                  <option value="">Kho nhân vật chung (chưa gắn truyện)</option>
                  {works.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Vai trò</label>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Nhân vật chính, phản diện, đồng hành..."
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:border-amber-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">Độ tuổi</label>
                <input
                  type="text"
                  value={ageText}
                  onChange={(e) => setAgeText(e.target.value)}
                  placeholder="Ví dụ: 19 tuổi..."
                  className="w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:border-amber-700"
                />
              </div>
            </div>

            {/* Personality Tags */}
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1.5">
                Nét tính cách (tự trích xuất &amp; có thể thêm)
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {personality.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-100 text-stone-800 text-xs"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => setPersonality(personality.filter((t) => t !== tag))}
                      className="text-stone-400 hover:text-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPersonalityTag}
                  onChange={(e) => setNewPersonalityTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomPersonality();
                    }
                  }}
                  placeholder="Thêm nét tính cách rồi nhấn Enter..."
                  className="flex-1 px-3 py-1.5 rounded-xl border border-stone-200 text-xs focus:outline-none focus:border-amber-700"
                />
                <button
                  type="button"
                  onClick={addCustomPersonality}
                  className="px-3 py-1.5 rounded-xl border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  Thêm
                </button>
              </div>
            </div>

            {/* Backstory */}
            <div>
              <label className="block text-xs font-medium text-stone-600 mb-1">
                Tiểu sử / Ghi chú bổ sung (tùy chọn)
              </label>
              <textarea
                rows={3}
                value={backstory}
                onChange={(e) => setBackstory(e.target.value)}
                placeholder="Xuất thân, mục tiêu, bí mật hoặc mối quan hệ của nhân vật..."
                className="w-full px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-sm focus:outline-none focus:border-amber-700 resize-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleSaveCharacter}
                disabled={saving || !traits}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-700 text-white text-sm font-semibold hover:bg-amber-800 disabled:opacity-45 transition shadow-sm"
              >
                <Save className="w-4 h-4" />
                {saving
                  ? 'Đang lưu...'
                  : editingId
                    ? 'Cập nhật hồ sơ nhân vật'
                    : 'Lưu nhân vật vào kho'}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: LIVE CHARACTER PORTRAIT STAGE */}
        <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="bg-white border border-stone-200/90 rounded-2xl p-5 shadow-sm space-y-4">
            {/* Portrait Frame */}
            <div className="relative aspect-[600/760] w-full rounded-xl overflow-hidden bg-stone-100 border border-stone-200/90 flex items-center justify-center">
              {!traits ? (
                <div className="p-8 text-center space-y-3">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-stone-200/70 text-stone-400 flex items-center justify-center">
                    <User className="w-8 h-8 stroke-[1.5]" />
                  </div>
                  <div className="font-display text-lg font-medium text-stone-700">
                    Khung tranh nhân vật đang trống
                  </div>
                  <p className="text-xs text-stone-500 max-w-xs mx-auto leading-relaxed">
                    Viết đoạn miêu tả bên trái rồi bấm <strong>&ldquo;Tạo nhân vật từ mô tả&rdquo;</strong> để
                    trang tự động phác họa nhân vật theo đúng lời văn của bạn.
                  </p>
                </div>
              ) : portraitMode !== 'studio' && aiImageUrl ? (
                <img
                  src={aiImageUrl}
                  alt={name || 'Chân dung nhân vật'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <CharacterPortrait traits={traits} svgRef={svgRef} className="w-full h-full" />
              )}

              {generatingAI && (
                <div className="absolute inset-0 bg-stone-950/65 backdrop-blur-xs flex flex-col items-center justify-center text-white gap-3 p-6 text-center">
                  <RefreshCw className="w-8 h-8 animate-spin text-amber-400" />
                  <div className="text-sm font-medium">Đang vẽ tranh AI từ mô tả của bạn...</div>
                  <div className="text-xs text-stone-300">Quá trình có thể mất 5–20 giây</div>
                </div>
              )}
            </div>

            {/* Portrait Mode Switcher & Export Tools */}
            {traits && (
              <div className="space-y-3">
                {/* Instant Quick-Switch Style Strip right beneath portrait */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {ART_STYLE_META.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setArtStylePreference(s.id);
                        updateTrait('artStyle', s.id);
                        setPortraitMode('studio');
                      }}
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
                        traits.artStyle === s.id && portraitMode === 'studio'
                          ? 'bg-stone-900 text-amber-50 border-stone-900'
                          : 'bg-stone-50 text-stone-600 border-stone-200 hover:border-amber-700'
                      }`}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-lg border border-stone-200 p-0.5 text-xs">
                    <button
                      type="button"
                      onClick={() => setPortraitMode('studio')}
                      className={`px-2.5 py-1 rounded-md transition ${
                        portraitMode === 'studio'
                          ? 'bg-stone-900 text-white font-medium'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      Chân dung Studio
                    </button>
                    {aiImageUrl && (
                      <button
                        type="button"
                        onClick={() => setPortraitMode('ai')}
                        className={`px-2.5 py-1 rounded-md transition ${
                          portraitMode !== 'studio'
                            ? 'bg-stone-900 text-white font-medium'
                            : 'text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        Ảnh AI / Tải lên
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleDownloadPortrait}
                      title="Tải ảnh chân dung PNG"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50"
                    >
                      <Download className="w-3.5 h-3.5" />
                      PNG
                    </button>
                    <label
                      title="Tải ảnh minh họa riêng"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Tải ảnh
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadPortrait}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Optional AI Image Generation Bridge */}
                <div className="p-3.5 rounded-xl bg-stone-50 border border-stone-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-stone-700 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-amber-700" />
                      Vẽ tranh AI nâng cao (Tùy chọn)
                    </span>
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="text-[11px] text-amber-800 hover:underline"
                    >
                      {settings.aiProvider === 'none'
                        ? 'Cấu hình AI'
                        : `Đang dùng: ${settings.aiProvider}`}
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    className="w-full p-2 rounded-lg border border-stone-200 bg-white text-[11px] text-stone-600 leading-relaxed focus:outline-none focus:border-amber-700"
                    title="Câu lệnh hình ảnh tự động chuyển ngữ từ mô tả của bạn"
                  />

                  <button
                    type="button"
                    disabled={generatingAI}
                    onClick={() => {
                      if (settings.aiProvider === 'none') {
                        onOpenSettings();
                      } else {
                        void handleGenerateAIArtwork();
                      }
                    }}
                    className="w-full py-2 px-3 rounded-lg bg-white border border-amber-700/40 text-amber-900 text-xs font-semibold hover:bg-amber-50 transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {settings.aiProvider === 'none'
                      ? 'Chọn nguồn AI (Pollinations / Gemini / OpenAI...)'
                      : 'Vẽ tranh AI từ mô tả này'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SAVED CHARACTER VAULT */}
      <section className="pt-8 border-t border-stone-200/90 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              Kho nhân vật đã lưu ({characters.length})
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Các nhân vật bạn tạo sẽ xuất hiện tại đây và có thể gắn vào bất kỳ truyện hay tiểu
              thuyết nào.
            </p>
          </div>

          {characters.length > 0 && (
            <select
              value={filterWorkId}
              onChange={(e) => setFilterWorkId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-stone-200 bg-white text-xs text-stone-700"
            >
              <option value="all">Tất cả nhân vật</option>
              <option value="unassigned">Chưa gắn tác phẩm</option>
              {works.map((w) => (
                <option key={w.id} value={w.id}>
                  Tác phẩm: {w.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* STRICT EMPTY STATE FOR CHARACTER VAULT */}
        {characters.length === 0 ? (
          <div className="py-12 px-6 rounded-2xl border border-dashed border-stone-300 bg-white/50 text-center text-sm text-stone-500">
            Chưa có nhân vật nào được lưu. Hãy miêu tả nhân vật đầu tiên ở khung phía trên để tạo
            hình và lưu lại.
          </div>
        ) : filteredCharacters.length === 0 ? (
          <div className="py-10 text-center text-sm text-stone-500">
            Không có nhân vật nào trong bộ lọc này.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {filteredCharacters.map((char) => {
              const linkedWork = works.find((w) => w.id === char.workId);
              const isSelected = editingId === char.id;
              return (
                <div
                  key={char.id}
                  className={`bg-white border rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition flex flex-col ${
                    isSelected ? 'border-amber-700 ring-2 ring-amber-600/20' : 'border-stone-200/90'
                  }`}
                >
                  <div
                    onClick={() => loadCharacterIntoForge(char)}
                    className="aspect-[600/720] bg-stone-900 cursor-pointer relative overflow-hidden"
                  >
                    {char.portraitMode !== 'studio' && char.aiImageUrl ? (
                      <img
                        src={char.aiImageUrl}
                        alt={char.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <CharacterPortrait traits={char.traits} className="w-full h-full" />
                    )}
                    {isSelected && (
                      <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-700 text-white text-[11px] font-medium">
                        <Check className="w-3 h-3" />
                        Đang chỉnh sửa
                      </span>
                    )}
                  </div>

                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="font-semibold text-stone-900 truncate">{char.name}</div>
                      <div className="text-xs text-stone-500 truncate mt-0.5">
                        {char.role || 'Nhân vật'} {char.ageText ? `· ${char.ageText}` : ''}
                      </div>
                      {linkedWork && (
                        <div className="text-[11px] text-amber-800 mt-1 truncate">
                          Truyện: {linkedWork.title}
                        </div>
                      )}
                      {char.description && (
                        <p className="text-xs text-stone-500 line-clamp-2 mt-2 leading-relaxed">
                          {char.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-stone-100">
                      <button
                        type="button"
                        onClick={() => loadCharacterIntoForge(char)}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-stone-100 text-stone-800 text-xs font-medium hover:bg-stone-200 transition"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        Mở chỉnh sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSavedCharacter(char)}
                        title="Xóa nhân vật"
                        className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

