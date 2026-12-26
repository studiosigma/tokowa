import { create } from 'zustand';

export interface StoreNotification {
  id: string;
  store_id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface NotificationState {
  notifications: StoreNotification[];
  unreadCount: number;
  setNotifications: (notifications: StoreNotification[]) => void;
  markAsRead: (id: string) => void;
  addNotification: (notification: StoreNotification) => void;
  removeNotification: (id: string) => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  notifications: [],
  unreadCount: 0,
  setNotifications: (notifications) => set({ 
    notifications,
    unreadCount: notifications.filter(n => !n.is_read).length
  }),
  markAsRead: (id) => set((state) => {
    const updated = state.notifications.map(n => 
      n.id === id ? { ...n, is_read: true } : n
    );
    return {
      notifications: updated,
      unreadCount: updated.filter(n => !n.is_read).length
    };
  }),
  addNotification: (notification) => set((state) => {
    const newNotifications = [notification, ...state.notifications];
    return {
      notifications: newNotifications,
      unreadCount: newNotifications.filter(n => !n.is_read).length
    };
  }),
  removeNotification: (id) => set((state) => {
    const newNotifications = state.notifications.filter(n => n.id !== id);
    return {
      notifications: newNotifications,
      unreadCount: newNotifications.filter(n => !n.is_read).length
    };
  })
}));
