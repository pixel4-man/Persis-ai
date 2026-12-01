import React from 'react';
import { Logo } from './Logo';
import { Code2, Sparkles, FileText, Lightbulb } from 'lucide-react';

interface WelcomeScreenProps {
  onSelectSuggestion: (prompt: string) => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onSelectSuggestion }) => {
  const suggestions = [
    {
      icon: <Lightbulb className="w-5 h-5 text-white" />,
      title: 'Explain anything',
      prompt: 'Explain quantum computing and superposition in simple, engaging terms.',
    },
    {
      icon: <Code2 className="w-5 h-5 text-white" />,
      title: 'Write code',
      prompt: 'Write a robust React custom hook in TypeScript for debouncing input values with cancel support.',
    },
    {
      icon: <FileText className="w-5 h-5 text-white" />,
      title: 'Create content',
      prompt: 'Write a professional, persuasive email outreach template for pitching a new software product to enterprise clients.',
    },
    {
      icon: <Sparkles className="w-5 h-5 text-white" />,
      title: 'Brainstorm ideas',
      prompt: 'Brainstorm 5 innovative startup ideas combining AI and sustainable green energy.',
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center flex-1 w-full max-w-full px-4 py-6 text-center my-auto box-border overflow-hidden">
      <div className="mb-4 animate-pulse">
        <Logo size="lg" showWordmark={false} />
      </div>

      <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-8 drop-shadow-lg leading-tight px-2">
        How can I help you today?
      </h1>

      {/* Compact horizontal carousel with overflow-x-auto only */}
      <div className="w-full max-w-3xl overflow-x-auto pb-4 pt-1 px-1 scrollbar-none" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
        <div className="flex items-center gap-3.5 justify-start md:justify-center min-w-max md:min-w-0 px-2">
          {suggestions.map((item, idx) => (
            <button
              key={idx}
              onClick={() => onSelectSuggestion(item.prompt)}
              className="flex flex-col text-left p-4 rounded-3xl bg-gradient-to-br from-[#C48CB3]/90 to-[#E9B9A7]/90 hover:from-[#C48CB3] hover:to-[#E9B9A7] border-2 border-white/80 hover:border-white transition-all shadow-xl hover:shadow-2xl backdrop-blur-md group cursor-pointer w-60 sm:w-64 shrink-0"
            >
              <div className="w-9 h-9 rounded-2xl bg-white/30 flex items-center justify-center mb-2.5 group-hover:scale-110 transition-transform shadow-md">
                {item.icon}
              </div>
              <h3 className="font-bold text-sm text-white mb-1 drop-shadow-sm">{item.title}</h3>
              <p className="text-xs text-white/95 line-clamp-2 font-medium leading-relaxed">{item.prompt}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
