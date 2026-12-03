import React, { useState, useRef, useEffect } from 'react';
import { Send, Square, Sparkles, Image as ImageIcon, Sliders } from 'lucide-react';

interface ChatInputProps {
  onSend: (message: string, mode: 'chat' | 'image', dimensions?: { width: number; height: number }) => void;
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
  const [mode, setMode] = useState<'chat' | 'image'>('chat');
  const [aspectRatio, setAspectRatio] = useState<'square' | 'portrait' | 'landscape'>('square');
  const [showSettings, setShowSettings] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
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
    let dimensions = { width: 1024, height: 1024 };
    if (aspectRatio === 'portrait') dimensions = { width: 768, height: 1024 };
    if (aspectRatio === 'landscape') dimensions = { width: 1024, height: 768 };

    onSend(trimmed, mode, dimensions);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pb-2 pt-1 shrink-0 bg-transparent box-border">
      {/* Mode Selector Tabs */}
      <div className="flex items-center justify-between mb-2 px-2">
        <div className="flex items-center gap-1.5 bg-black/20 p-1 rounded-2xl backdrop-blur-md border border-white/30">
          <button
            type="button"
            onClick={() => setMode('chat')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mode === 'chat' ? 'bg-white text-[#9B286B] shadow-md' : 'text-white/80 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Chat</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('image')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              mode === 'image' ? 'bg-white text-[#9B286B] shadow-md' : 'text-white/80 hover:text-white'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Create Image</span>
          </button>
        </div>

        {mode === 'image' && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSettings(!showSettings)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold text-white backdrop-blur-md border border-white/30 transition-all cursor-pointer"
            >
              <Sliders className="w-3 h-3" />
              <span className="capitalize">{aspectRatio}</span>
            </button>

            {showSettings && (
              <div className="absolute right-0 bottom-full mb-2 w-44 rounded-2xl bg-[#3D1A4A]/95 border border-white/40 shadow-2xl py-2 z-40 backdrop-blur-xl">
                <div className="px-3 py-1 text-[10px] font-extrabold uppercase text-white/70 border-b border-white/20 mb-1">
                  Aspect Ratio
                </div>
                {[
                  { id: 'square', label: 'Square (1:1)' },
                  { id: 'portrait', label: 'Portrait (3:4)' },
                  { id: 'landscape', label: 'Landscape (16:9)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setAspectRatio(opt.id as any);
                      setShowSettings(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-xs font-bold transition-colors ${
                      aspectRatio === opt.id ? 'bg-white/30 text-white' : 'text-white/80 hover:bg-white/20'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className={`relative flex items-end gap-3 p-3 rounded-full bg-gradient-to-r from-[#F2D5DE] via-[#F4DCCB] to-[#E9B9A7] border-2 border-white shadow-2xl backdrop-blur-md focus-within:ring-4 focus-within:ring-white/60 transition-all duration-300 ease-in-out box-border ${
          isSending ? 'scale-[0.98] opacity-90' : 'scale-100 opacity-100'
        }`}
      >
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={mode === 'image' ? 'Describe the image you want to create...' : 'Message Persis...'}
          rows={1}
          disabled={disabled || isLoading || isSending}
          className="flex-1 bg-transparent text-[#9B286B] placeholder-[#C078A5] font-semibold text-base focus:outline-none resize-none px-4 py-2.5 max-h-32 leading-normal overflow-y-auto"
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
              title={mode === 'image' ? 'Create image' : 'Send message'}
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
