import { create } from 'zustand';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  type: ToastType;
  title?: string;
  message: string;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary';
}

interface InternalConfirm extends ConfirmOptions {
  resolve: (accepted: boolean) => void;
}

interface FeedbackState {
  toasts: ToastItem[];
  confirmDialog: InternalConfirm | null;
  showToast: (message: string, type?: ToastType, title?: string) => void;
  dismissToast: (id: string) => void;
  askConfirm: (options: ConfirmOptions) => Promise<boolean>;
  resolveConfirm: (accepted: boolean) => void;
}

export const useFeedbackStore = create<FeedbackState>((set, get) => ({
  toasts: [],
  confirmDialog: null,

  showToast: (message, type = 'info', title) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, type, title, message }],
    }));

    setTimeout(() => {
      get().dismissToast(id);
    }, 3600);
  },

  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  askConfirm: (options) => {
    return new Promise<boolean>((resolve) => {
      const prev = get().confirmDialog;
      if (prev) prev.resolve(false);
      set({
        confirmDialog: {
          ...options,
          resolve,
        },
      });
    });
  },

  resolveConfirm: (accepted) => {
    const current = get().confirmDialog;
    if (current) {
      current.resolve(accepted);
    }
    set({ confirmDialog: null });
  },
}));
