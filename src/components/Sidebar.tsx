import React, { useState } from 'react';
import { Conversation } from '../types';
import { Plus, Settings, PanelLeftClose, Search, FolderKanban, Code, Layers, Link as LinkIcon, Mic, ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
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
  const [searchQuery, setSearchQuery] = useState('');
  const [showAllRecents, setShowAllRecents] = useState(false);

  const filteredConversations = conversations.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const visibleConversations = showAllRecents
    ? filteredConversations
    : filteredConversations.slice(0, 7);

  const hasMore = filteredConversations.length > 7;

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          onClick={onToggle}
          className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm transition-opacity"
        />
      )}

      {/* Sidebar Container - Exact Claude Mobile Sidebar Replication */}
      <aside
        className={`fixed md:static inset-y-0 left-0 z-50 flex flex-col w-72 bg-[#111111] border-r border-zinc-800 shadow-2xl transition-transform duration-300 transform text-zinc-100 ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 md:w-0 md:overflow-hidden'
        }`}
      >
        {/* Top Header: Persis AI Serif Branding */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 shrink-0">
          <h1 className="font-serif text-2xl font-normal tracking-tight text-white">Persis AI</h1>
          <button
            onClick={onToggle}
            className="md:hidden p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            title="Close Sidebar"
          >
            <PanelLeftClose className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-6">
          {/* Main Navigation */}
          <div className="space-y-1">
            {[
              { label: 'Projects', icon: <FolderKanban className="w-5 h-5 text-zinc-300" />, action: onNewChat },
              { label: 'Code', icon: <Code className="w-5 h-5 text-zinc-300" />, action: onNewChat },
              { label: 'Artifacts', icon: <Layers className="w-5 h-5 text-zinc-300" />, action: onNewChat },
            ].map((item, idx) => (
              <button
                key={idx}
                onClick={item.action}
                className="w-full flex items-center gap-3.5 px-3 py-3 rounded-xl text-sm font-bold text-zinc-100 hover:bg-zinc-800/80 transition-colors cursor-pointer text-left"
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {/* Recents */}
          <div className="space-y-1">
            <div className="px-3 py-1.5 text-sm font-bold text-zinc-200">
              Recents
            </div>

            {searchQuery && (
              <div className="px-3 pb-2">
                <input
                  type="text"
                  placeholder="Filter recents..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none"
                  autoFocus
                />
              </div>
            )}

            {filteredConversations.length === 0 ? (
              <div className="px-3 py-3 text-xs text-zinc-500 font-medium">
                No recent conversations
              </div>
            ) : (
              <>
                {visibleConversations.map((conv) => {
                  const isActive = conv.id === currentConversationId;
                  return (
                    <div
                      key={conv.id}
                      onClick={() => onSelectConversation(conv.id)}
                      className={`group relative flex items-center justify-between px-3.5 py-3 rounded-2xl text-sm transition-all cursor-pointer ${
                        isActive
                          ? 'bg-zinc-700/80 text-white font-bold shadow-sm'
                          : 'text-zinc-300 hover:bg-zinc-800/60 hover:text-white font-normal'
                      }`}
                    >
                      <span className="truncate pr-2">{conv.title}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteConversation(conv.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-red-400 transition-opacity"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}

                {hasMore && (
                  <button
                    onClick={() => setShowAllRecents(!showAllRecents)}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-bold text-zinc-300 hover:text-white hover:bg-zinc-800/60 rounded-xl transition-colors cursor-pointer mt-1"
                  >
                    <span>{showAllRecents ? 'Show Less' : 'More'}</span>
                    {showAllRecents ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                )}
              </>
            )}
          </div>

          {/* More Section */}
          <div className="space-y-1 pt-2">
            <div className="px-3 py-1 text-sm font-bold text-zinc-200">
              More
            </div>
            <button
              onClick={onNewChat}
              className="w-full flex items-center gap-3.5 px-3 py-3 rounded-xl text-sm font-bold text-zinc-100 hover:bg-zinc-800/80 transition-colors cursor-pointer text-left"
            >
              <LinkIcon className="w-5 h-5 text-zinc-300" />
              <span>Connectors</span>
            </button>
          </div>
        </div>

        {/* Fixed Bottom Toolbar (Settings icon, Search field, New Chat icon, Voice icon) */}
        <div className="px-3 py-3 border-t border-zinc-800 shrink-0 bg-[#111111]" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}>
          <div className="flex items-center gap-2">
            {/* Settings Icon */}
            <button
              onClick={onOpenSettings}
              className="p-2.5 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
              title="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>

            {/* Wide Rounded Search Field */}
            <div className="flex-1 relative flex items-center">
              <Search className="absolute left-3.5 w-4 h-4 text-zinc-400" />
              <input
                type="text"
                placeholder="Search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-800 rounded-full pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-zinc-400 focus:outline-none focus:border-zinc-600 transition-all font-medium"
              />
            </div>

            {/* White Circular New Chat Button */}
            <button
              onClick={onNewChat}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-white text-black hover:bg-zinc-200 transition-all shadow-md cursor-pointer shrink-0"
              title="New Chat"
            >
              <Plus className="w-5 h-5 stroke-[2.5]" />
            </button>

            {/* Circular Voice Button */}
            <button
              onClick={() => {
                if (!user) onSignIn();
                else alert('Voice assistant listening mode ready.');
              }}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-all cursor-pointer shrink-0"
              title="Voice Assistant"
            >
              <Mic className="w-5 h-5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
