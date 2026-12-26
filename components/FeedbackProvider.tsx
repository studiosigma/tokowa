"use client";

import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useFeedbackStore, ToastType } from '../store/useFeedbackStore';

const toastStyles: Record<
  ToastType,
  { container: string; iconBg: string; iconColor: string; Icon: typeof Info }
> = {
  success: {
    container: 'bg-white border-green-200 text-gray-900',
    iconBg: 'bg-green-50',
    iconColor: 'text-green-600',
    Icon: CheckCircle2,
  },
  error: {
    container: 'bg-white border-red-200 text-gray-900',
    iconBg: 'bg-red-50',
    iconColor: 'text-red-600',
    Icon: AlertCircle,
  },
  warning: {
    container: 'bg-white border-amber-200 text-gray-900',
    iconBg: 'bg-amber-50',
    iconColor: 'text-amber-600',
    Icon: AlertTriangle,
  },
  info: {
    container: 'bg-white border-blue-200 text-gray-900',
    iconBg: 'bg-blue-50',
    iconColor: 'text-blue-600',
    Icon: Info,
  },
};

export default function FeedbackProvider() {
  const [mounted, setMounted] = useState(false);
  const { toasts, dismissToast, confirmDialog, resolveConfirm } = useFeedbackStore();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <>
      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed top-4 right-4 left-4 sm:left-auto sm:w-96 z-[200] flex flex-col gap-2.5 pointer-events-none"
        >
          {toasts.map((toast) => {
            const style = toastStyles[toast.type];
            const Icon = style.Icon;

            return (
              <div
                key={toast.id}
                className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-2xl border shadow-xl backdrop-blur-md animate-in slide-in-from-top-3 fade-in duration-200 ${style.container}`}
              >
                <div className={`p-1.5 rounded-xl shrink-0 ${style.iconBg}`}>
                  <Icon className={`w-4 h-4 ${style.iconColor}`} />
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                  {toast.title && (
                    <p className="text-xs font-extrabold text-gray-900 mb-0.5">{toast.title}</p>
                  )}
                  <p className="text-xs font-semibold text-gray-600 leading-relaxed break-words">
                    {toast.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="p-1 text-gray-400 hover:text-gray-700 rounded-lg transition-colors shrink-0"
                  aria-label="Tutup notifikasi"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmDialog && (
        <div className="fixed inset-0 z-[210] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm animate-in fade-in duration-150"
            onClick={() => resolveConfirm(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-gray-100 animate-in zoom-in-95 fade-in duration-150 space-y-5"
          >
            <div className="flex items-start gap-3.5">
              <div
                className={`p-2.5 rounded-2xl shrink-0 ${
                  confirmDialog.variant === 'danger'
                    ? 'bg-red-50 text-red-600'
                    : 'bg-primary-50 text-primary-600'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-gray-900">{confirmDialog.title}</h3>
                <p className="text-sm text-gray-600 font-medium mt-1.5 leading-relaxed whitespace-pre-line">
                  {confirmDialog.message}
                </p>
              </div>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => resolveConfirm(false)}
                className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl font-bold text-sm transition-colors"
              >
                {confirmDialog.cancelText || 'Batal'}
              </button>
              <button
                type="button"
                onClick={() => resolveConfirm(true)}
                className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-sm text-white transition-all active:scale-95 shadow-md ${
                  confirmDialog.variant === 'danger'
                    ? 'bg-red-600 hover:bg-red-700 shadow-red-600/20'
                    : 'bg-primary-600 hover:bg-primary-700 shadow-primary-600/20'
                }`}
              >
                {confirmDialog.confirmText || 'Ya, Lanjutkan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
