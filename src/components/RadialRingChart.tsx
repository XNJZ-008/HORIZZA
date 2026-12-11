import React from 'react';

interface RadialRingChartProps {
  connectedModelsCount: number;
  totalModelsCount: number;
  activeToolsCount: number;
  totalToolsCount: number;
}

export function RadialRingChart({
  connectedModelsCount,
  totalModelsCount,
  activeToolsCount,
  totalToolsCount,
}: RadialRingChartProps) {
  const totalTicks = 48;
  const activeRatio = Math.max(
    0.15,
    Math.min(1, activeToolsCount / Math.max(1, totalToolsCount)),
  );
  const litTicks = Math.round(totalTicks * activeRatio);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-36 h-36 flex items-center justify-center">
        <svg viewBox="0 0 140 140" className="w-full h-full" role="img" aria-label="Workspace tool readiness radial indicator">
          {Array.from({ length: totalTicks }).map((_, idx) => {
            const angle = (idx / totalTicks) * Math.PI * 2 - Math.PI / 2;
            const innerR = 44;
            const outerR = idx % 4 === 0 ? 60 : 56;
            const x1 = 70 + Math.cos(angle) * innerR;
            const y1 = 70 + Math.sin(angle) * innerR;
            const x2 = 70 + Math.cos(angle) * outerR;
            const y2 = 70 + Math.sin(angle) * outerR;
            const isLit = idx < litTicks;
            return (
              <line
                key={idx}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={isLit ? 'var(--hz-accent)' : 'var(--hz-border-strong)'}
                strokeWidth={idx % 4 === 0 ? 2.2 : 1.5}
                strokeLinecap="round"
                opacity={isLit ? 0.95 : 0.45}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-display text-xl font-semibold tabular-nums text-[var(--hz-text)]">
            {activeToolsCount}/{totalToolsCount}
          </span>
          <span className="text-[11px] text-[var(--hz-text-muted)]">Tools active</span>
        </div>
      </div>

      <div className="w-full mt-3 space-y-2 text-xs">
        <div className="flex items-center justify-between text-[var(--hz-text-secondary)]">
          <span>Connected APIs</span>
          <span className="font-mono tabular-nums text-[var(--hz-text)]">
            {connectedModelsCount}/{totalModelsCount}
          </span>
        </div>
        <div className="flex items-center justify-between text-[var(--hz-text-secondary)]">
          <span>Active Workspace Tools</span>
          <span className="font-mono tabular-nums text-[var(--hz-text)]">
            {activeToolsCount}/{totalToolsCount}
          </span>
        </div>
      </div>
    </div>
  );
}
