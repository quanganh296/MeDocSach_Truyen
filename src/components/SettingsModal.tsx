import React, { useState } from 'react';
import { CheckCircle2, Download, KeyRound, RefreshCw, Sparkles, Upload, X } from 'lucide-react';
import type { AIProvider, AppSettings, StudioDatabase } from '../../shared/types';
import { api, discoverGeminiImageModels } from '../api';

interface SettingsModalProps {
  settings: AppSettings;
  onClose: () => void;
  onSaved: (settings: AppSettings) => void;
  onRestored: (db: StudioDatabase) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onClose,
  onSaved,
  onRestored,
}) => {
  const [aiProvider, setAiProvider] = useState<AIProvider>(settings.aiProvider);
  const [geminiApiKey, setGeminiApiKey] = useState(settings.geminiApiKey ?? '');
  const [geminiModel, setGeminiModel] = useState(settings.geminiModel ?? '');
  const [availableGeminiModels, setAvailableGeminiModels] = useState<string[]>([]);
  const [checkingKey, setCheckingKey] = useState(false);
  const [keyCheckNote, setKeyCheckNote] = useState('');
  const [openaiApiKey, setOpenaiApiKey] = useState(settings.openaiApiKey ?? '');
  const [huggingfaceToken, setHuggingfaceToken] = useState(settings.huggingfaceToken ?? '');
  const [customSdUrl, setCustomSdUrl] = useState(settings.customSdUrl ?? 'http://127.0.0.1:7860');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const handleCheckGeminiKey = async () => {
    setCheckingKey(true);
    setKeyCheckNote('');
    try {
      const res = await discoverGeminiImageModels(geminiApiKey);
      const all = [...res.generateModels, ...res.imagenModels];
      setAvailableGeminiModels(all);
      if (all.length > 0) {
        setKeyCheckNote(`Khóa hợp lệ! Tìm thấy ${all.length} model vẽ ảnh: ${all.join(', ')}`);
      } else {
        setKeyCheckNote(
          `Khóa hợp lệ (${res.allCount} model văn bản), nhưng Google chưa mở model vẽ ảnh cho khóa này. Bạn có thể chọn Pollinations AI (Miễn phí) thay thế.`
        );
      }
    } catch (err) {
      setAvailableGeminiModels([]);
      setKeyCheckNote(err instanceof Error ? err.message : 'Không kiểm tra được khóa.');
    } finally {
      setCheckingKey(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg('');
    try {
      const updated = await api.updateSettings({
        aiProvider,
        geminiApiKey: geminiApiKey.trim(),
        geminiModel: geminiModel.trim(),
        openaiApiKey: openaiApiKey.trim(),
        huggingfaceToken: huggingfaceToken.trim(),
        customSdUrl: customSdUrl.trim(),
      });
      onSaved(updated);
      setStatusMsg('Đã lưu cài đặt thành công.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Lỗi khi lưu cài đặt.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as StudioDatabase;
        const db = await api.restoreBackup(parsed);
        onRestored(db);
        setStatusMsg('Đã khôi phục dữ liệu từ bản sao lưu.');
      } catch {
        setStatusMsg('Tệp sao lưu không hợp lệ.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 backdrop-blur-xs p-4">
      <div className="bg-[#fcfaf7] border border-stone-200 rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-stone-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Cài đặt AI vẽ nhân vật &amp; Dữ liệu
              </h2>
              <p className="text-xs text-stone-500">
                Chân dung Studio hoạt động ngay không cần khóa; mục này mở rộng thêm vẽ tranh AI.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-5">
          {statusMsg && (
            <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
              {statusMsg}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-2">
              Nhà cung cấp vẽ tranh AI nâng cao (tùy chọn)
            </label>
            <select
              value={aiProvider}
              onChange={(e) => setAiProvider(e.target.value as AIProvider)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:border-amber-700"
            >
              <option value="none">Chỉ dùng Bộ dựng Chân dung Studio (Tức thì, ngoại tuyến)</option>
              <option value="pollinations">Pollinations AI (Miễn phí, không cần khóa API)</option>
              <option value="gemini">Google Gemini / Imagen (Dùng Gemini API Key)</option>
              <option value="openai">OpenAI DALL-E 3 (Dùng OpenAI API Key)</option>
              <option value="huggingface">HuggingFace FLUX.1 (Dùng HF Access Token)</option>
              <option value="custom_sd">Stable Diffusion WebUI nội bộ (localhost)</option>
            </select>
          </div>

          {aiProvider === 'gemini' && (
            <div className="space-y-3 p-3.5 rounded-xl bg-stone-50 border border-stone-200/80">
              <div>
                <label className="flex items-center gap-1.5 text-sm font-medium text-stone-700 mb-1.5">
                  <KeyRound className="w-4 h-4 text-amber-700" />
                  Gemini API Key
                </label>
                <div className="flex gap-2">
                  <input
                    type="password"
                    value={geminiApiKey}
                    onChange={(e) => setGeminiApiKey(e.target.value)}
                    placeholder="AIza..."
                    className="flex-1 px-3.5 py-2 rounded-xl border border-stone-300 bg-white text-sm"
                  />
                  <button
                    type="button"
                    disabled={checkingKey || !geminiApiKey.trim()}
                    onClick={() => void handleCheckGeminiKey()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-700/40 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100 disabled:opacity-45 shrink-0"
                  >
                    {checkingKey ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    Kiểm tra khóa
                  </button>
                </div>
              </div>

              {keyCheckNote && (
                <div className="text-xs leading-relaxed px-3 py-2 rounded-lg bg-white border border-stone-200 text-stone-700">
                  {keyCheckNote}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-stone-600 mb-1">
                  Model vẽ ảnh Gemini (để trống = tự động chọn model khả dụng)
                </label>
                {availableGeminiModels.length > 0 ? (
                  <select
                    value={geminiModel}
                    onChange={(e) => setGeminiModel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs text-stone-900"
                  >
                    <option value="">Tự động chọn model mới nhất ({availableGeminiModels[0]})</option>
                    {availableGeminiModels.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={geminiModel}
                    onChange={(e) => setGeminiModel(e.target.value)}
                    placeholder="Tự động dò theo khóa API (khuyên dùng)"
                    className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs text-stone-900"
                  />
                )}
              </div>
            </div>
          )}

          {aiProvider === 'openai' && (
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-stone-700 mb-1.5">
                <KeyRound className="w-4 h-4 text-amber-700" />
                OpenAI API Key
              </label>
              <input
                type="password"
                value={openaiApiKey}
                onChange={(e) => setOpenaiApiKey(e.target.value)}
                placeholder="sk-..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm"
              />
            </div>
          )}

          {aiProvider === 'huggingface' && (
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-stone-700 mb-1.5">
                <KeyRound className="w-4 h-4 text-amber-700" />
                HuggingFace Token
              </label>
              <input
                type="password"
                value={huggingfaceToken}
                onChange={(e) => setHuggingfaceToken(e.target.value)}
                placeholder="hf_..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm"
              />
            </div>
          )}

          {aiProvider === 'custom_sd' && (
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1.5">
                Địa chỉ Stable Diffusion WebUI (đã bật --api)
              </label>
              <input
                type="text"
                value={customSdUrl}
                onChange={(e) => setCustomSdUrl(e.target.value)}
                placeholder="http://127.0.0.1:7860"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm"
              />
            </div>
          )}

          {/* Data Backup & Restore */}
          <div className="pt-4 border-t border-stone-200 space-y-3">
            <div className="text-sm font-medium text-stone-700">Sao lưu &amp; Khôi phục dữ liệu</div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void api.downloadBackup()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50"
              >
                <Download className="w-4 h-4" />
                Tải bản sao lưu (.json)
              </button>
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer">
                <Upload className="w-4 h-4" />
                Khôi phục từ tệp
                <input
                  type="file"
                  accept="application/json"
                  onChange={handleRestoreFile}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm text-stone-600 hover:bg-stone-100"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl text-sm font-semibold bg-stone-900 text-amber-50 hover:bg-stone-800 disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

