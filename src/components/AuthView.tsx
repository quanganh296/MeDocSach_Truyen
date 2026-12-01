import React, { useState } from 'react';
import { Eye, EyeOff, Feather, Lock, LogIn, Sparkles, User, UserPlus, X } from 'lucide-react';
import type { UserPublic } from '../../shared/types';
import { api } from '../api';

interface AuthViewProps {
  isModal?: boolean;
  initialTab?: 'login' | 'register';
  onSuccess: (user: UserPublic) => void;
  onContinueAsGuest?: () => void;
  onClose?: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  isModal = false,
  initialTab = 'login',
  onSuccess,
  onContinueAsGuest,
  onClose,
}) => {
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (tab === 'register') {
      if (!displayName.trim()) {
        setError('Vui lòng nhập bút danh hoặc tên hiển thị.');
        return;
      }
      if (username.trim().length < 3) {
        setError('Tên đăng nhập hoặc email phải có ít nhất 3 ký tự.');
        return;
      }
      if (password.length < 6) {
        setError('Mật khẩu cần tối thiểu 6 ký tự.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Mật khẩu xác nhận không khớp.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res =
        tab === 'register'
          ? await api.register({
              username: username.trim(),
              displayName: displayName.trim(),
              password,
            })
          : await api.login({
              username: username.trim(),
              password,
            });
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể xác thực tài khoản.');
    } finally {
      setSubmitting(false);
    }
  };

  const card = (
    <div className="bg-[#fcfaf7] border border-stone-200/90 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
      {/* Header */}
      <div className="relative px-7 pt-7 pb-5 border-b border-stone-200/80 bg-gradient-to-br from-stone-900 via-stone-800 to-amber-950 text-amber-50">
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-amber-100/70 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-200">
            <Feather className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight">Mực &amp; Trang</h1>
            <p className="text-xs text-amber-100/75 mt-0.5">
              Không gian sáng tác truyện &amp; thiết kế nhân vật riêng tư
            </p>
          </div>
        </div>
      </div>

      {/* Mode Switch Tabs */}
      <div className="px-7 pt-5">
        <div className="grid grid-cols-2 bg-stone-200/70 p-1 rounded-xl text-sm font-medium">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError('');
            }}
            className={`py-2 rounded-lg transition flex items-center justify-center gap-1.5 ${
              tab === 'login'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <LogIn className="w-4 h-4" />
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError('');
            }}
            className={`py-2 rounded-lg transition flex items-center justify-center gap-1.5 ${
              tab === 'register'
                ? 'bg-white text-stone-900 shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            Đăng ký
          </button>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-7 pt-5 space-y-4">
        {error && (
          <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs leading-relaxed">
            {error}
          </div>
        )}

        {tab === 'register' && (
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">
              Bút danh / Tên tác giả <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <Sparkles className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Nhập bút danh của bạn..."
                autoComplete="name"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-600/25 focus:border-amber-700"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-stone-700 mb-1.5">
            Tên đăng nhập hoặc Email <span className="text-rose-600">*</span>
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ví dụ: tacgia01 hoặc email@domain.com"
              autoComplete="username"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-600/25 focus:border-amber-700"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-stone-700 mb-1.5">
            Mật khẩu <span className="text-rose-600">*</span>
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={tab === 'register' ? 'Tối thiểu 6 ký tự' : 'Nhập mật khẩu'}
              autoComplete={tab === 'register' ? 'new-password' : 'current-password'}
              className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-600/25 focus:border-amber-700"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {tab === 'register' && (
          <div>
            <label className="block text-xs font-medium text-stone-700 mb-1.5">
              Xác nhận mật khẩu <span className="text-rose-600">*</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Nhập lại mật khẩu"
                autoComplete="new-password"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-600/25 focus:border-amber-700"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 px-4 rounded-xl bg-stone-900 text-amber-50 text-sm font-semibold hover:bg-stone-800 disabled:opacity-50 transition shadow-sm"
        >
          {submitting
            ? 'Đang xử lý...'
            : tab === 'register'
              ? 'Tạo tài khoản tác giả'
              : 'Đăng nhập vào xưởng viết'}
        </button>

        {!isModal && onContinueAsGuest && (
          <div className="pt-3 border-t border-stone-200/80 text-center space-y-2">
            <button
              type="button"
              onClick={onContinueAsGuest}
              className="text-xs font-medium text-stone-500 hover:text-amber-800 transition underline underline-offset-4"
            >
              Tiếp tục không cần tài khoản (Chế độ khách)
            </button>
            <p className="text-[11px] text-stone-400 leading-relaxed">
              Mỗi tài khoản có tủ sách &amp; kho nhân vật tách biệt, luôn bắt đầu trống sạch.
            </p>
          </div>
        )}
      </form>
    </div>
  );

  if (isModal) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/60 backdrop-blur-xs p-4">
        {card}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#faf8f5] paper-texture flex items-center justify-center p-4">
      {card}
    </div>
  );
};

