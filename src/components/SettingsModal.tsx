import React, { useState, useEffect } from 'react';
import { X, Shield, Sliders, Activity, CheckCircle2, AlertTriangle } from 'lucide-react';
import { PERSIS_MODELS, PersisModelId } from './ModelSelector';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  systemInstruction: string;
  onSaveSystemInstruction: (instruction: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  systemInstruction,
  onSaveSystemInstruction,
}) => {
  const [instructionInput, setInstructionInput] = useState(systemInstruction);
  const [statuses, setStatuses] = useState<Record<string, string>>({});

  useEffect(() => {
    if (isOpen) {
      fetch('/api/providers/status')
        .then((res) => res.json())
        .then((data) => setStatuses(data))
        .catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSystemInstruction(instructionInput);
    onClose();
  };

  const getStatusBadge = (status?: string) => {
    if (status === 'Connected') {
      return (
        <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/80 text-white text-[10px] font-bold">
          <CheckCircle2 className="w-3 h-3" /> Ready
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/80 text-white text-[10px] font-bold">
        <AlertTriangle className="w-3 h-3" /> Setup Required
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#C48CB3]/60 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-3xl bg-gradient-to-br from-[#E8B8C9] via-[#F2D5DE] to-[#F4DCCB] border-2 border-white shadow-2xl p-6 text-white max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-white/40 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-white/30 text-white shadow font-bold">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-white">Persis AI Settings & Status</h2>
              <p className="text-xs text-white/90 font-semibold">Model readiness & custom instructions</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-2xl text-white hover:bg-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Model Status Dashboard */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-white">
              <Activity className="w-4 h-4 text-white" />
              <span>Model Status Dashboard</span>
            </div>
            <div className="grid grid-cols-1 gap-2.5">
              {Object.values(PERSIS_MODELS).map((m) => {
                const status = statuses[m.id];
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between p-3 rounded-2xl bg-white/20 border border-white/40 shadow-md"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-white/30">{m.icon}</div>
                      <div>
                        <div className="font-extrabold text-xs text-white">{m.name}</div>
                        <div className="text-[10px] text-white/90 font-semibold">{m.badge}</div>
                      </div>
                    </div>
                    <div>{getStatusBadge(status)}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-6 pt-2 border-t border-white/40">
            {/* System Instructions */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-white">
                Persis Default System Personality
              </label>
              <textarea
                value={instructionInput}
                onChange={(e) => setInstructionInput(e.target.value)}
                rows={3}
                className="w-full rounded-2xl bg-white/20 border border-white/50 p-3 text-xs text-white placeholder-white/80 font-semibold focus:outline-none focus:ring-2 focus:ring-white resize-none leading-relaxed"
                placeholder="Enter custom instructions for Persis..."
              />
              <p className="text-[10px] text-white/90 font-semibold">
                Customize how Persis responds across models.
              </p>
            </div>

            {/* Security Notice */}
            <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-white/20 border border-white/40 text-xs text-white font-semibold">
              <Shield className="w-4 h-4 text-white shrink-0" />
              <span>All backend credentials are stored securely server-side.</span>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/40">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-2xl text-xs font-bold text-white hover:bg-white/20 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-2xl bg-white text-[#8a426f] font-extrabold text-xs shadow-lg hover:bg-white/90 transition-all"
              >
                Save Preferences
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
