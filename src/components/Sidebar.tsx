import React, { useState } from 'react';
import { Conversation } from '../types';
import { Logo } from './Logo';
import { Plus, MessageSquare, Trash2, Edit2, Check, X, Settings, PanelLeftClose, LogOut, LogIn } from 'lucide-react';
import { User } from 'firebase/auth';

interface SidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  conversations: Conversation[];
  currentConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
  onRenameConversation: (id: string, newTitle: string) => void;
  onClearAll: () => void;
  onOpenSettings: () => void;
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  onToggle,
  conversations,
  currentConversationId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onRenameConversation,
  onClearAll,
  onOpenSettings,
  user,
  onSignIn,
  onSignOut,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const startEditing = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditTitle(conv.title);
  };

  const saveEdit = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (editTitle.trim()) {
      onRenameConversation(id, editTitle.trim());
    }
    setEditingId(null);
  };

  const cancelEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onToggle}
          className="fixed inset-0 bg-[#C48CB3]/40 z-40 md:hidden backdrop-blur-sm transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 flex flex-col w-72 bg-[#E8B8C9]/95 backdrop-blur-xl border-r border-white/40 transition-transform duration-300 transform text-white ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 md:w-0 md:overflow-hidden'
        }`}
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/30">
          <Logo size="sm" />
          <div className="flex items-center gap-1">
            <button
              onClick={onToggle}
              className="md:hidden p-2 rounded-xl text-white hover:bg-white/20 transition-colors"
              title="Close Sidebar"
            >
              <PanelLeftClose className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* New Chat Button */}
        <div className="p-3">
          <button
            onClick={onNewChat}
            className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-2xl bg-gradient-to-r from-white to-[#F2D5DE] text-[#C48CB3] font-bold text-sm shadow-lg hover:opacity-95 hover:scale-[1.02] transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#C48CB3]" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          {conversations.length === 0 ? (
            <div className="text-center py-8 text-xs text-white/80 font-medium">
              No recent conversations
            </div>
          ) : (
            conversations.map((conv) => {
              const isActive = conv.id === currentConversationId;
              const isEditing = conv.id === editingId;

              return (
                <div
                  key={conv.id}
                  onClick={() => onSelectConversation(conv.id)}
                  className={`group relative flex items-center justify-between px-3 py-3 rounded-2xl text-sm transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white/30 text-white border border-white/50 shadow-md font-semibold'
                      : 'text-white/90 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 overflow-hidden flex-1 pr-2">
                    <MessageSquare className="w-4 h-4 shrink-0 text-white" />
                    {isEditing ? (
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white/30 text-white px-2 py-0.5 rounded text-xs w-full focus:outline-none border border-white/50"
                        autoFocus
                      />
                    ) : (
                      <span className="truncate">{conv.title}</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    {isEditing ? (
                      <>
                        <button
                          onClick={(e) => saveEdit(conv.id, e)}
                          className="p-1 text-white hover:bg-white/20 rounded"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={cancelEdit}
                          className="p-1 text-white hover:bg-white/20 rounded"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={(e) => startEditing(conv, e)}
                          className="p-1 hover:text-white text-white/80 transition-colors"
                          title="Rename chat"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteConversation(conv.id);
                          }}
                          className="p-1 hover:text-white text-white/80 transition-colors"
                          title="Delete chat"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-white/30 space-y-2">
          {/* User Profile / Auth */}
          {user ? (
            <div className="flex items-center justify-between p-2 rounded-2xl bg-white/20 border border-white/30 mb-2">
              <div className="flex items-center gap-2.5 overflow-hidden">
                {user.photoURL ? (
                  <img src={user.photoURL} alt="User" className="w-8 h-8 rounded-full border border-white shrink-0 object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-white/40 flex items-center justify-center font-bold text-xs shrink-0">
                    {user.displayName?.[0] || 'U'}
                  </div>
                )}
                <div className="flex flex-col overflow-hidden">
                  <span className="text-xs font-bold truncate text-white">{user.displayName || 'User'}</span>
                  <span className="text-[10px] truncate text-white/80">{user.email}</span>
                </div>
              </div>
              <button
                onClick={onSignOut}
                className="p-2 rounded-xl text-white hover:bg-white/20 transition-colors shrink-0"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onSignIn}
              className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-2xl bg-white text-[#C48CB3] font-bold text-xs shadow-md hover:bg-white/90 transition-all cursor-pointer mb-2"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in with Google</span>
            </button>
          )}

          <div className="flex items-center justify-between">
            <button
              onClick={onOpenSettings}
              className="flex items-center gap-2 px-3 py-2.5 rounded-2xl text-xs font-semibold text-white hover:bg-white/20 transition-colors w-full"
            >
              <Settings className="w-4 h-4 text-white" />
              <span>Settings & Preferences</span>
            </button>
          </div>

          {conversations.length > 0 && (
            <button
              onClick={onClearAll}
              className="flex items-center gap-2 px-3 py-2.5 rounded-2xl text-xs font-semibold text-white/90 hover:text-white hover:bg-rose-500/20 transition-colors w-full"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear All Conversations</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};
