"use client";

import { useState } from 'react';
import { Bell, X, CheckCircle2 } from 'lucide-react';
import { useNotificationStore } from '../store/useNotificationStore';
import { createClient } from '../lib/supabase/client';
import { isMockMode } from '../lib/env';

export default function NotificationBell() {
  const [isOpen, setIsOpen] = useState(false);
  const { notifications, unreadCount, markAsRead } = useNotificationStore();
  const supabase = createClient();

  const handleMarkAsRead = async (id: string, is_read: boolean) => {
    if (is_read) return;

    // Optimistic update
    markAsRead(id);

    if (!isMockMode()) {
      await supabase
        .from('store_notifications')
        .update({ is_read: true })
        .eq('id', id);
    }
  };

  return (
    <>
      {/* Bell Button */}
      <button 
        onClick={() => setIsOpen(true)}
        className="relative p-2.5 text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
      >
        <Bell className="w-6 h-6" />
        {unreadCount > 0 && (
          <span className="absolute top-2 right-2.5 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-white animate-pulse" />
        )}
      </button>

      {/* Slide-over Panel */}
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end">
          <div 
            className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setIsOpen(false)}
          />
          <div className="relative w-full max-w-sm bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-primary-100 text-primary-600 rounded-xl flex items-center justify-center">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-gray-900">Notifikasi</h3>
                  <p className="text-xs font-medium text-gray-500">{unreadCount} belum dibaca</p>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="p-2 text-gray-400 hover:bg-gray-200 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {notifications.length === 0 ? (
                <div className="text-center py-10">
                  <Bell className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">Belum ada notifikasi.</p>
                </div>
              ) : (
                notifications.map((notif) => (
                  <div 
                    key={notif.id}
                    onClick={() => handleMarkAsRead(notif.id, notif.is_read)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer ${notif.is_read ? 'bg-white border-gray-100 opacity-70' : 'bg-primary-50/50 border-primary-100 shadow-sm'}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <h4 className={`text-sm font-bold ${notif.is_read ? 'text-gray-700' : 'text-gray-900'}`}>
                        {notif.title}
                      </h4>
                      {!notif.is_read && <div className="w-2 h-2 bg-primary-500 rounded-full shrink-0 mt-1.5" />}
                      {notif.is_read && <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />}
                    </div>
                    <p className={`text-xs mt-2 whitespace-pre-wrap ${notif.is_read ? 'text-gray-500' : 'text-gray-600 font-medium'}`}>
                      {notif.message}
                    </p>
                    <p className="text-[10px] text-gray-400 mt-3">
                      {new Date(notif.created_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
