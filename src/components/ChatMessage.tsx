import React, { useState, useRef, useEffect } from 'react';
import { Message } from '../types';
import { Copy, Check, RotateCw, User, Terminal, Edit3, Download } from 'lucide-react';

interface ChatMessageProps {
  message: Message;
  onRegenerate?: () => void;
  onEditAndResend?: (newContent: string) => void;
  isLatestAssistantMessage?: boolean;
}

const LOGO_PATH = '/assets/aistudio/file_00000000818882119ac313309242e2e9_7c6a0e4f.png';

export const ChatMessage: React.FC<ChatMessageProps> = ({
  message,
  onRegenerate,
  onEditAndResend,
  isLatestAssistantMessage,
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);

  const menuRef = useRef<HTMLDivElement>(null);
  const pressTimerRef = useRef<any>(null);

  const isUser = message.role === 'user';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.imageUrl ? (message.imagePrompt || message.content) : message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      setShowMenu(false);
    } catch (err) {
      console.error('Failed to copy text:', err);
    }
  };

  const handleSaveEdit = () => {
    if (editContent.trim() && onEditAndResend) {
      onEditAndResend(editContent.trim());
      setIsEditing(false);
      setShowMenu(false);
    }
  };

  const handleTouchStart = () => {
    pressTimerRef.current = setTimeout(() => {
      setShowMenu(true);
    }, 500);
  };

  const handleTouchEnd = () => {
    if (pressTimerRef.current) {
      clearTimeout(pressTimerRef.current);
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setShowMenu(true);
  };

  const renderFormattedContent = (content: string) => {
    const parts = content.split(/(```[\s\S]*?```)/g);

    return parts.map((part, index) => {
      if (part.startsWith('```') && part.endsWith('```')) {
        const lines = part.slice(3, -3).trim().split('\n');
        let language = '';
        let code = part.slice(3, -3).trim();

        if (lines[0] && !lines[0].includes(' ') && lines[0].length < 20) {
          language = lines[0];
          code = lines.slice(1).join('\n');
        }

        return (
          <div key={index} className="my-3 rounded-2xl overflow-x-auto border border-white/40 bg-[#3D1A4A]/90 shadow-lg max-w-full">
            <div className="flex items-center justify-between px-4 py-1.5 bg-black/30 border-b border-white/20 text-xs text-white font-medium">
              <div className="flex items-center gap-1.5 font-mono">
                <Terminal className="w-3.5 h-3.5 text-white" />
                <span>{language || 'code'}</span>
              </div>
              <button
                onClick={() => navigator.clipboard.writeText(code)}
                className="flex items-center gap-1 hover:text-white/90 transition-colors shrink-0"
              >
                <Copy className="w-3 h-3" />
                <span>Copy code</span>
              </button>
            </div>
            <pre className="p-4 text-xs font-mono text-white overflow-x-auto leading-relaxed max-w-full">
              <code>{code}</code>
            </pre>
          </div>
        );
      }

      const paragraphs = part.split('\n\n');
      return (
        <div key={index} className="space-y-2 min-w-0 overflow-hidden">
          {paragraphs.map((para, pIdx) => {
            if (para.trim().startsWith('- ') || para.trim().startsWith('* ')) {
              const items = para.split('\n').filter(Boolean);
              return (
                <ul key={pIdx} className="list-disc pl-5 space-y-1 my-2 text-white overflow-hidden">
                  {items.map((item, iIdx) => (
                    <li key={iIdx} className="leading-relaxed text-white text-readable overflow-wrap-anywhere break-words min-w-0">
                      {item.replace(/^[-\*]\s+/, '')}
                    </li>
                  ))}
                </ul>
              );
            }
            return (
              <p key={pIdx} className="leading-relaxed whitespace-pre-wrap text-white text-readable overflow-wrap-anywhere break-words min-w-0">
                {para}
              </p>
            );
          })}
        </div>
      );
    });
  };

  const formattedTime = new Date(message.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className={`flex items-start gap-3 px-4 py-3 md:px-6 w-full min-w-0 overflow-hidden relative ${
        isUser ? 'flex-row-reverse justify-start' : 'flex-row justify-start'
      }`}
    >
      {/* Avatar */}
      <div className="shrink-0 pt-1">
        {isUser ? (
          <div className="w-10 h-10 rounded-2xl bg-[#C48CB3] border-2 border-white flex items-center justify-center shadow-md text-white">
            <User className="w-5 h-5 text-white" />
          </div>
        ) : (
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-md bg-gradient-to-br from-[#F4DCCB] to-[#E9B9A7]">
            <img src={LOGO_PATH} alt="Persis AI" className="w-full h-full object-cover" />
          </div>
        )}
      </div>

      {/* Message Bubble & Content Container */}
      <div className={`flex flex-col max-w-[85%] md:max-w-[75%] min-w-0 overflow-hidden ${isUser ? 'items-end' : 'items-start'}`}>
        <div className="flex items-center gap-2 mb-1 px-1">
          <span className="font-bold text-xs text-white drop-shadow-sm">
            {isUser ? 'You' : 'Persis AI'}
          </span>
          <span className="text-[10px] text-white/90 font-medium">{formattedTime}</span>
        </div>

        <div
          onContextMenu={handleContextMenu}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className={`relative p-4 md:p-5 rounded-3xl shadow-xl backdrop-blur-md transition-all max-w-full min-w-0 overflow-hidden select-none cursor-pointer ${
            isUser
              ? 'bg-gradient-to-br from-[#C48CB3] to-[#A35D8B] border-2 border-white/60 text-white rounded-tr-sm shadow-[#C48CB3]/30'
              : 'bg-gradient-to-br from-[#7B3F88] via-[#5C2B6A] to-[#3D1A4A] border-2 border-white/70 text-white rounded-tl-sm shadow-[#5C2B6A]/50'
          }`}
          style={{ overflowWrap: 'anywhere', wordBreak: 'break-word', minWidth: 0 }}
          title="Right-click or press & hold for actions"
        >
          {isEditing ? (
            <div className="space-y-3 w-full min-w-0">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full bg-black/20 border border-white/50 rounded-2xl p-3 text-sm text-white placeholder-white/70 focus:outline-none resize-none font-medium min-w-0"
                rows={3}
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="px-4 py-1.5 rounded-xl bg-white text-[#8a426f] text-xs font-bold shadow hover:bg-white/90 transition-colors"
                >
                  Save & Resend
                </button>
              </div>
            </div>
          ) : (
            <div className="text-sm text-white persis-prose font-medium min-w-0 overflow-hidden">
              {renderFormattedContent(message.content)}
              {message.imageUrl && (
                <div className="mt-3 space-y-3">
                  <div className="rounded-2xl overflow-hidden border-2 border-white/40 shadow-lg bg-black/30 max-w-sm sm:max-w-md">
                    <img src={message.imageUrl} alt={message.imagePrompt || 'Generated AI Image'} className="w-full h-auto object-cover" />
                  </div>
                  <div className="flex items-center gap-2 flex-wrap pt-1">
                    <a
                      href={message.imageUrl}
                      download="persis-ai-generated-image.jpg"
                      className="px-3 py-1.5 rounded-xl bg-white text-[#8a426f] text-xs font-bold shadow hover:bg-white/90 transition-colors flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Image</span>
                    </a>
                    <button
                      onClick={() => navigator.clipboard.writeText(message.imagePrompt || message.content)}
                      className="px-3 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-bold text-white transition-colors flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Prompt</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {copied && (
            <div className="absolute top-2 right-2 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-md font-bold">
              Copied!
            </div>
          )}

          {/* Floating Context Menu on long press / right click */}
          {showMenu && (
            <div
              ref={menuRef}
              className="absolute z-30 bottom-full mb-2 left-0 bg-[#3D1A4A] border-2 border-white/70 rounded-2xl shadow-2xl py-2 px-1 min-w-[140px] flex flex-col gap-1 backdrop-blur-xl animate-fadeIn"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={handleCopy}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-white hover:bg-white/25 transition-colors text-left"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>

              {isUser && onEditAndResend && (
                <button
                  onClick={() => {
                    setIsEditing(true);
                    setShowMenu(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-white hover:bg-white/25 transition-colors text-left"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              )}

              {!isUser && onRegenerate && isLatestAssistantMessage && (
                <button
                  onClick={() => {
                    onRegenerate();
                    setShowMenu(false);
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-white hover:bg-white/25 transition-colors text-left"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Regenerate</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
