import React from 'react';
import { Logo } from './Logo';
import { PanelLeft, Plus } from 'lucide-react';

interface HeaderProps {
  onToggleSidebar: () => void;
  onNewChat: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onToggleSidebar,
  onNewChat,
}) => {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-[#E8B8C9]/85 border-b border-white/40 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleSidebar}
          className="p-2 rounded-2xl text-white hover:bg-white/20 transition-colors"
          title="Toggle Sidebar"
        >
          <PanelLeft className="w-5 h-5 text-white" />
        </button>

        <div className="hidden sm:block">
          <Logo size="sm" />
        </div>
      </div>

      <div className="flex sm:hidden">
        <Logo size="sm" showWordmark={true} />
      </div>

      {/* New Chat Quick Button */}
      <div className="flex items-center gap-2">
        <button
          onClick={onNewChat}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/20 border border-white/50 text-xs font-bold text-white hover:bg-white/30 transition-all shadow-sm"
        >
          <Plus className="w-4 h-4 text-white" />
          <span className="hidden sm:inline">New Chat</span>
        </button>
      </div>
    </header>
  );
};
