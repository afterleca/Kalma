import React, { useEffect } from 'react';
import { Heart, ShoppingCart, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'cart' | 'wishlist' | 'info';
  title: string;
  subtitle?: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onDismiss();
    }, 3200);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-fade-in font-mono">
      <div className="glossy-obsidian-panel rounded-2xl flex items-center gap-3 px-4 py-3 text-white text-xs max-w-sm">
        <div className="relative z-10 w-7 h-7 rounded-xl bg-white text-black flex items-center justify-center shrink-0">
          {toast.type === 'cart' && <ShoppingCart className="w-3.5 h-3.5" />}
          {toast.type === 'wishlist' && <Heart className="w-3.5 h-3.5 fill-current" />}
          {toast.type === 'info' && <Info className="w-3.5 h-3.5" />}
        </div>
        <div className="relative z-10 flex-1 min-w-0">
          <div className="font-bold text-white uppercase text-xs">{toast.title}</div>
          {toast.subtitle && (
            <div className="text-[10px] text-[#9fb2a8] uppercase truncate">{toast.subtitle}</div>
          )}
        </div>
        <button
          onClick={onDismiss}
          className="relative z-10 text-[#8da397] hover:text-white p-1 cursor-pointer"
          aria-label="Dismiss notice"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
