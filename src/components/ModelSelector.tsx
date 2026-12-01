import React, { useState, useEffect } from 'react';
import { ChevronDown, Sparkles, Wand2, Cpu, Globe } from 'lucide-react';

export type PersisModelId = 'persis-ride' | 'persis-wings' | 'persis-fort' | 'persis-infinity';

export interface PersisModelConfig {
  id: PersisModelId;
  name: string;
  badge: string;
  icon: React.ReactNode;
  systemInstruction: string;
}

export const PERSIS_MODELS: Record<PersisModelId, PersisModelConfig> = {
  'persis-ride': {
    id: 'persis-ride',
    name: 'Persis Ride',
    badge: 'General & Q&A',
    icon: <Sparkles className="w-3.5 h-3.5 text-white" />,
    systemInstruction: "You are Persis Ride, an intelligent, helpful and friendly general-purpose AI assistant. You can explain concepts, answer questions, and help users with everyday tasks. Match the user's language and communication style (supports English, Hindi, Hinglish, etc.).",
  },
  'persis-wings': {
    id: 'persis-wings',
    name: 'Persis Wings',
    badge: 'Creative & Writing',
    icon: <Wand2 className="w-3.5 h-3.5 text-white" />,
    systemInstruction: "You are Persis Wings, a creative and imaginative AI assistant. You specialize in creative writing, storytelling, brainstorming, content creation, and expressive explanations. Inspire the user with creative flair and engaging prose.",
  },
  'persis-fort': {
    id: 'persis-fort',
    name: 'Persis Fort',
    badge: 'Coding & Logic',
    icon: <Cpu className="w-3.5 h-3.5 text-white" />,
    systemInstruction: "You are Persis Fort (Persis 9.0), an expert technical AI assistant. You specialize in computer programming, software debugging, architecture, logical reasoning, and precise code solutions. Give accurate, clean, and well-commented code.",
  },
  'persis-infinity': {
    id: 'persis-infinity',
    name: 'Persis Infinity',
    badge: 'Advanced & Local',
    icon: <Globe className="w-3.5 h-3.5 text-white" />,
    systemInstruction: "You are Persis Infinity, an advanced multilingual AI assistant. You assist with general conversations, coding, explanations, and creative assistance.",
  },
};

interface ModelSelectorProps {
  selectedModelId: PersisModelId;
  onSelectModel: (id: PersisModelId) => void;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  selectedModelId,
  onSelectModel,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const currentModel = PERSIS_MODELS[selectedModelId] || PERSIS_MODELS['persis-ride'];

  useEffect(() => {
    fetch('/api/providers/status')
      .then((res) => res.json())
      .then((data) => setStatuses(data))
      .catch(() => {});
  }, []);

  return (
    <div className="relative w-full max-w-4xl mx-auto px-4 pb-1 pt-1 flex justify-start">
      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#C48CB3]/90 to-[#E9B9A7]/90 hover:from-[#C48CB3] hover:to-[#E9B9A7] border-2 border-white/80 text-xs font-bold text-white shadow-lg backdrop-blur-md transition-all cursor-pointer"
          style={{ fontWeight: 750 }}
        >
          {currentModel.icon}
          <span>{currentModel.name}</span>
          <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-semibold">{currentModel.badge}</span>
          <ChevronDown className="w-3.5 h-3.5 text-white opacity-90" />
        </button>

        {isOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsOpen(false)}
            />
            <div className="absolute left-0 bottom-full mb-2 w-72 rounded-3xl bg-[#C48CB3]/95 border-2 border-white/60 shadow-2xl py-2 z-50 backdrop-blur-xl">
              <div className="px-4 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white border-b border-white/30 mb-1">
                Select Persis AI Model
              </div>
              {Object.values(PERSIS_MODELS).map((m) => {
                const status = statuses[m.id];
                const isReady = !status || status === 'Connected';
                return (
                  <button
                    key={m.id}
                    onClick={() => {
                      onSelectModel(m.id);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2.5 text-xs flex flex-col gap-0.5 transition-colors ${
                      selectedModelId === m.id ? 'bg-white/30 text-white font-bold border-l-4 border-white' : 'text-white/90 hover:bg-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <div className="flex items-center gap-2">
                        {m.icon}
                        <span className="text-white font-extrabold">{m.name}</span>
                      </div>
                      <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold ${
                        isReady ? 'bg-emerald-500/80 text-white' : 'bg-amber-500/80 text-white'
                      }`}>
                        {isReady ? 'Ready' : 'Config needed'}
                      </span>
                    </div>
                    <span className="text-[10px] text-white/90 pl-5 font-semibold">{m.badge}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
