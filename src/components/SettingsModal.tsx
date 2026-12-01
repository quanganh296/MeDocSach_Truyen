import React, { useState } from 'react';
import { Database, Download, Upload, X } from 'lucide-react';
import type { StudioDatabase } from '../../shared/types';
import { api } from '../api';

interface SettingsModalProps {
  onClose: () => void;
  onRestored: (db: StudioDatabase) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose, onRestored }) => {
  const [statusMsg, setStatusMsg] = useState('');

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<StudioDatabase>;
        const db = await api.restoreBackup(parsed);
        onRestored(db);
        setStatusMsg('Đã khôi phục toàn bộ tủ sách từ bản sao lưu.');
      } catch {
        setStatusMsg('Tệp sao lưu không hợp lệ.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 backdrop-blur-xs p-4">
      <div className="bg-[#fcfaf7] border border-stone-200 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-stone-200">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-800">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Sao lưu &amp; Khôi phục dữ liệu
              </h2>
              <p className="text-xs text-stone-500">
                Xuất hoặc nhập bản sao lưu toàn bộ tác phẩm của tài khoản hiện tại.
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

        <div className="p-6 space-y-5">
          {statusMsg && (
            <div className="px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
              {statusMsg}
            </div>
          )}

          <p className="text-xs text-stone-600 leading-relaxed">
            Dữ liệu sáng tác được tự động lưu trên trình duyệt (hoặc máy chủ cục bộ). Bạn nên tải
            bản sao lưu <code>.json</code> định kỳ để có thể chuyển sang thiết bị khác bất cứ lúc
            nào.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => void api.downloadBackup()}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 text-amber-50 text-xs font-semibold hover:bg-stone-800 transition"
            >
              <Download className="w-4 h-4" />
              Tải bản sao lưu (.json)
            </button>
            <label className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer transition">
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

          <div className="flex justify-end pt-3 border-t border-stone-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm text-stone-600 hover:bg-stone-100"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
