import React from 'react';
import { AlertCircle, X } from 'lucide-react';

interface ErrorToastProps {
  message: string | null;
  onClose: () => void;
  onRetry?: () => void;
}

export const ErrorToast: React.FC<ErrorToastProps> = ({ message, onClose, onRetry }) => {
  if (!message) return null;

  return (
    <div className="fixed bottom-24 right-6 z-50 max-w-md animate-bounce-short">
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-[#C48CB3]/95 border border-white/40 text-white shadow-2xl backdrop-blur-md">
        <AlertCircle className="w-5 h-5 text-white shrink-0 mt-0.5" />
        <div className="flex-1 text-sm leading-relaxed text-white font-medium">{message}</div>
        <div className="flex items-center gap-2">
          {onRetry && (
            <button
              onClick={onRetry}
              className="px-2.5 py-1 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-semibold transition-colors"
            >
              Retry
            </button>
          )}
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/20"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
