import React from 'react';
import { Flame, Volume2, VolumeX } from 'lucide-react';
import { DopamineState } from '../types/todo';
import { getComboMultiplier } from '../utils/dopamine';

interface HeaderBarProps {
  dopamine: DopamineState;
  isJarvisThinking: boolean;
  onToggleSound: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  dopamine,
  isJarvisThinking,
  onToggleSound,
}) => {
  const multiplier = getComboMultiplier(dopamine.comboCount);
  const xpPercent = Math.min(
    100,
    Math.round((dopamine.xpToday / Math.max(1, dopamine.dailyGoalXp)) * 100)
  );

  return (
    <header className="relative z-30 shrink-0 border-b border-[rgba(255,255,255,0.06)] bg-[rgba(3,3,3,0.85)] backdrop-blur-md">
      <div className="flex h-13 items-center justify-between gap-4 px-4 sm:px-6">
        {/* Left: Minimalist VAMP // OS brand */}
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono text-xs font-semibold tracking-[0.18em] text-[#FFFFFF] whitespace-nowrap">
            VAMP <span className="text-[#FF002B]">//</span> OS
          </span>
        </div>

        {/* Right: Streak, Multiplier, XP, Mute & Jarvis Online */}
        <div className="flex items-center gap-3 sm:gap-5 shrink-0 font-mono text-[11px] uppercase tracking-[0.08em]">
          {multiplier > 1 && (
            <span
              data-testid="combo-badge"
              className="hidden sm:inline-flex items-center text-[#FF002B] font-semibold tabular-nums"
            >
              x{multiplier.toFixed(1)}
            </span>
          )}

          <div
            className="flex items-center gap-1.5 text-[#A1A1AA] tabular-nums whitespace-nowrap"
            title="Dias seguidos executando tarefas"
          >
            <Flame
              className="h-3.5 w-3.5 text-[#FF002B]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
            <span className="text-[#FFFFFF] font-medium">{dopamine.streakDays}D</span>
            <span className="hidden md:inline text-[#71717A]">STREAK</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-[#71717A] tabular-nums whitespace-nowrap">
            <span className="text-[#FFFFFF] font-medium">{dopamine.xpToday}</span>
            <span>/ {dopamine.dailyGoalXp} XP</span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={dopamine.soundEnabled ? 'Silenciar efeitos sonoros' : 'Ativar efeitos sonoros'}
            title={dopamine.soundEnabled ? 'Som ligado' : 'Som desligado'}
            className="flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-[#71717A] transition-colors hover:border-[rgba(255,255,255,0.08)] hover:text-[#FFFFFF] cursor-pointer"
          >
            {dopamine.soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#52525B]" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>

          <div className="hidden sm:flex items-center gap-2 whitespace-nowrap text-[#E4E4E7]">
            <span
              className={`h-1.5 w-1.5 rounded-full bg-[#FF002B] ${
                isJarvisThinking ? 'animate-ping' : 'laser-dot-pulse'
              }`}
              aria-hidden="true"
            />
            <span className="text-[11px] tracking-[0.1em]">
              {isJarvisThinking ? 'JARVIS...' : 'JARVIS ONLINE'}
            </span>
          </div>
        </div>
      </div>

      {/* Razor-thin Dopamine XP Bar */}
      <div
        className="relative h-[2px] w-full overflow-hidden bg-[rgba(255,255,255,0.04)]"
        role="progressbar"
        aria-valuenow={xpPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Fluxo do dia: ${dopamine.xpToday} de ${dopamine.dailyGoalXp} XP (${xpPercent}%)`}
      >
        <div
          className="xp-shimmer relative h-full origin-left bg-gradient-to-r from-[#7F1D1D] via-[#B91C1C] to-[#FF002B] shadow-[0_0_12px_rgba(255,0,43,0.75)] transition-all duration-500 ease-out"
          style={{ width: `${xpPercent}%` }}
        />
      </div>
    </header>
  );
};
