import React, { useState, useRef, useEffect } from 'react';
import { Send, Square, Sparkles, Image as ImageIcon, Sliders, Plus, Code } from 'lucide-react';
import { PersisModelId } from './ModelSelector';

interface ChatInputProps {
  onSend: (message: string, mode: 'chat' | 'image', dimensions?: { width: number; height: number }) => void;
  onStop: () => void;
  isLoading: boolean;
  disabled?: boolean;
  prefilledPrompt?: string;
  selectedModelId: PersisModelId;
  onSelectModel: (id: PersisModelId) => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSend,
  onStop,
  isLoading,
  disabled = false,
  prefilledPrompt = '',
  selectedModelId,
  onSelectModel,
}) => {
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<'chat' | 'image' | 'code'>('chat');
  const [aspectRatio, setAspectRatio] = useState<'square' | 'portrait' | 'landscape'>('square');
  const [showSettings, setShowSettings] = useState(false);
  const [showPlusMenu, setShowPlusMenu] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const plusMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefilledPrompt) {
      setInput(prefilledPrompt);
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.style.height = 'auto';
        textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
      }
    }
  }, [prefilledPrompt]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (plusMenuRef.current && !plusMenuRef.current.contains(e.target as Node)) {
        setShowPlusMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

    const actualMode = mode === 'image' ? 'image' : 'chat';
    onSend(trimmed, actualMode, dimensions);
    setInput('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleSelectMode = (newMode: 'chat' | 'image' | 'code') => {
    setMode(newMode);
    setShowPlusMenu(false);
    if (newMode === 'code') {
      onSelectModel('persis-fort');
    } else if (newMode === 'chat' && selectedModelId === 'persis-fort') {
      onSelectModel('persis-ride');
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-4 pb-2 pt-1 shrink-0 bg-transparent box-border min-w-0">
      <form
        onSubmit={handleSubmit}
        className={`relative flex items-end gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-3xl sm:rounded-full bg-gradient-to-r from-[#F2D5DE] via-[#F4DCCB] to-[#E9B9A7] border-2 border-white shadow-2xl backdrop-blur-md focus-within:ring-4 focus-within:ring-white/60 transition-all duration-300 ease-in-out box-border w-full min-w-0 ${
          isSending ? 'scale-[0.98] opacity-90' : 'scale-100 opacity-100'
        }`}
      >
        {/* Plus Button & Mode Popup Menu */}
        <div className="relative shrink-0 pb-0.5 pl-1" ref={plusMenuRef}>
          <button
            type="button"
            onClick={() => setShowPlusMenu(!showPlusMenu)}
            className="flex items-center justify-center w-10 h-10 rounded-full bg-white/40 hover:bg-white/60 text-[#9B286B] border border-white transition-all shadow-md cursor-pointer group"
            title="Open mode menu"
          >
            <Plus className={`w-5 h-5 transition-transform duration-300 ${showPlusMenu ? 'rotate-45' : 'group-hover:scale-110'}`} />
          </button>

          {showPlusMenu && (
            <div className="absolute left-0 bottom-full mb-2 w-52 rounded-2xl bg-[#3D1A4A]/95 border-2 border-white/60 shadow-2xl py-2 z-40 backdrop-blur-xl animate-fadeIn">
              <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white/70 border-b border-white/20 mb-1">
                Select Mode
              </div>
              {[
                { id: 'chat', label: 'Chat Mode', icon: <Sparkles className="w-4 h-4 text-white" />, desc: 'General AI Assistant' },
                { id: 'image', label: 'Create Image', icon: <ImageIcon className="w-4 h-4 text-white" />, desc: 'FLUX Image Generation' },
                { id: 'code', label: 'Write Code', icon: <Code className="w-4 h-4 text-white" />, desc: 'Persis Fort Technical' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectMode(m.id as any)}
                  className={`w-full text-left px-3 py-2 flex items-center gap-2.5 text-xs font-bold transition-colors cursor-pointer ${
                    mode === m.id ? 'bg-white/30 text-white' : 'text-white/80 hover:bg-white/20'
                  }`}
                >
                  <div className="w-7 h-7 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    {m.icon}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-white truncate">{m.label}</span>
                    <span className="text-[10px] text-white/70 font-medium truncate">{m.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Textarea & Subtle Mode Indicator */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex items-center gap-1.5 px-2 pb-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#9B286B]/90 bg-white/40 px-2 py-0.5 rounded-full backdrop-blur-sm border border-white/50">
              {mode === 'image' ? 'Create Image' : mode === 'code' ? 'Write Code' : 'Chat Mode'}
            </span>
          </div>
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              mode === 'image'
                ? 'Describe the image you want to create...'
                : mode === 'code'
                ? 'Describe the code you want to write...'
                : 'Message Persis...'
            }
            rows={1}
            disabled={disabled || isLoading || isSending}
            className="w-full bg-transparent text-[#9B286B] placeholder-[#C078A5] font-semibold text-sm sm:text-base focus:outline-none resize-none px-2 py-1.5 max-h-32 leading-normal overflow-y-auto min-w-0"
            style={{ fontSize: '16px', fontWeight: 650, color: '#9B286B', caretColor: '#9B286B' }}
          />
        </div>

        {/* Right side: Aspect ratio (if image) & Send/Stop button */}
        <div className="flex items-center gap-1.5 pb-0.5 pr-1 shrink-0">
          {mode === 'image' && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSettings(!showSettings)}
                className="flex items-center gap-1 px-2.5 py-2 rounded-full bg-white/40 hover:bg-white/60 text-xs font-bold text-[#9B286B] border border-white transition-all cursor-pointer shadow-sm"
                title="Aspect Ratio"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="hidden sm:inline capitalize">{aspectRatio}</span>
              </button>

              {showSettings && (
                <div className="absolute right-0 bottom-full mb-2 w-40 rounded-2xl bg-[#3D1A4A]/95 border border-white/40 shadow-2xl py-2 z-40 backdrop-blur-xl">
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

          {isLoading ? (
            <button
              type="button"
              onClick={onStop}
              className="flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#C48CB3] hover:bg-[#C48CB3]/80 text-white border-2 border-white transition-all shadow-lg group cursor-pointer"
              title="Stop generating"
            >
              <Square className="w-4 h-4 fill-current group-hover:scale-90 transition-transform" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || disabled || isLoading || isSending}
              className={`flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full transition-all duration-300 shadow-xl ${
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
