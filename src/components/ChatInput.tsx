import React, { useState, useRef, useEffect } from 'react';
import { Send, Square, Sparkles } from 'lucide-react';

interface ChatInputProps {
  onSend: (message: string) => void;
  onStop: () => void;
  isLoading: boolean;
  disabled?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSend,
  onStop,
  isLoading,
  disabled = false,
}) => {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  }, [input]);

  useEffect(() => {
    if (!isLoading) {
      setIsSending(false);
    }
  }, [isLoading]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading || disabled || isSending) return;

    setIsSending(true);
    onSend(trimmed);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pb-2 pt-1 shrink-0 bg-transparent box-border">
      <form
        onSubmit={handleSubmit}
        className={`relative flex items-end gap-3 p-3 rounded-full bg-gradient-to-r from-[#F2D5DE] via-[#F4DCCB] to-[#E9B9A7] border-2 border-white shadow-2xl backdrop-blur-md focus-within:ring-4 focus-within:ring-white/60 transition-all duration-300 ease-in-out box-border ${
          isSending ? 'scale-[0.98] opacity-90' : 'scale-100 opacity-100'
        }`}
      >
        <div className="absolute -top-7 left-6 hidden md:flex items-center gap-1.5 text-xs text-white font-extrabold drop-shadow">
          <Sparkles className="w-3.5 h-3.5 text-white animate-spin" />
          <span>Ask Persis anything in English, Hindi, or Hinglish</span>
        </div>

        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message Persis..."
          rows={1}
          disabled={disabled || isLoading || isSending}
          className="flex-1 bg-transparent text-[#9B286B] placeholder-[#C078A5] font-semibold text-base focus:outline-none resize-none px-4 py-2 max-h-36 leading-normal overflow-y-auto"
          style={{ fontSize: '16px', fontWeight: 650, color: '#9B286B', caretColor: '#9B286B' }}
        />

        <div className="flex items-center gap-1.5 pb-0.5 pr-1 shrink-0">
          {isLoading ? (
            <button
              type="button"
              onClick={onStop}
              className="flex items-center justify-center w-11 h-11 rounded-full bg-[#C48CB3] hover:bg-[#C48CB3]/80 text-white border-2 border-white transition-all shadow-lg group cursor-pointer"
              title="Stop generating"
            >
              <Square className="w-4 h-4 fill-current group-hover:scale-90 transition-transform" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || disabled || isLoading || isSending}
              className={`flex items-center justify-center w-11 h-11 rounded-full transition-all duration-300 shadow-xl ${
                input.trim() && !disabled && !isLoading && !isSending
                  ? 'bg-white text-[#C48CB3] hover:scale-105 cursor-pointer font-bold'
                  : 'bg-white/40 text-white/70 cursor-not-allowed'
              }`}
              title="Send message"
            >
              {isSending ? (
                <div className="w-4 h-4 border-2 border-[#C48CB3] border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send className="w-4 h-4 text-[#C48CB3]" />
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
