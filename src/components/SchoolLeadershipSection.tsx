import React from 'react';
import { Award } from 'lucide-react';
import { SCHOOL_NAME, SCHOOL_LEADERSHIP } from '../services/ptmService';

interface SchoolLeadershipSectionProps {
  variant?: 'hub' | 'orbital';
}

export const SchoolLeadershipSection: React.FC<SchoolLeadershipSectionProps> = ({
  variant = 'hub',
}) => {
  if (variant === 'orbital') {
    return (
      <section
        aria-label="School Leadership"
        data-testid="nexora-school-leadership-orbital"
        className="shrink-0 w-full px-3 sm:px-6 pb-2 pt-1 z-20"
      >
        <div
          className="max-w-5xl mx-auto px-3.5 py-1.5 rounded-2xl border backdrop-blur-md flex flex-wrap items-center justify-between gap-x-4 gap-y-1 shadow-[0_8px_24px_rgba(0,0,0,0.4)]"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--nexora-surface-deep) 90%, transparent)',
            borderColor: 'var(--nexora-border-strong)',
          }}
        >
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="w-6 h-6 rounded-lg border flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--nexora-main-deep)',
                borderColor: 'var(--nexora-border)',
                color: 'var(--nexora-accent)',
              }}
            >
              <Award className="w-3.5 h-3.5" />
            </div>
            <span
              className="font-hud font-extrabold text-[11px] sm:text-xs tracking-[0.14em] uppercase whitespace-nowrap"
              style={{ color: 'var(--nexora-accent)' }}
            >
              {SCHOOL_NAME}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 min-w-0">
            {SCHOOL_LEADERSHIP.map((member) => (
              <div
                key={member.designation}
                className="flex items-baseline gap-1.5 text-xs whitespace-nowrap"
              >
                <span
                  className="font-mono-code text-[10px] uppercase tracking-wider"
                  style={{ color: 'var(--nexora-text-muted)' }}
                >
                  {member.designation}:
                </span>
                <span
                  className="font-hud font-bold text-xs sm:text-[13px]"
                  style={{ color: 'var(--nexora-text-primary)' }}
                >
                  {member.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="School Leadership"
      data-testid="nexora-school-leadership-hub"
      className="p-4 sm:p-5 rounded-2xl border backdrop-blur-md jarvis-panel"
      style={{
        background: 'var(--nexora-glass-bg)',
        borderColor: 'var(--nexora-border-strong)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b" style={{ borderColor: 'var(--nexora-border)' }}>
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-xl border flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--nexora-main-deep)',
              borderColor: 'var(--nexora-border-strong)',
              color: 'var(--nexora-accent)',
            }}
          >
            <Award className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3
              className="font-hud font-extrabold text-sm sm:text-base tracking-[0.12em] uppercase truncate"
              style={{ color: 'var(--nexora-accent)' }}
            >
              {SCHOOL_NAME}
            </h3>
            <p
              className="text-[11px] font-mono-code uppercase tracking-wider"
              style={{ color: 'var(--nexora-text-muted)' }}
            >
              School Leadership
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {SCHOOL_LEADERSHIP.map((member) => (
          <div
            key={member.designation}
            className="px-4 py-3 rounded-xl border flex flex-col justify-center min-w-0"
            style={{
              backgroundColor: 'color-mix(in srgb, var(--nexora-surface-deep) 88%, transparent)',
              borderColor: 'var(--nexora-border)',
            }}
          >
            <span
              className="text-[11px] font-mono-code uppercase tracking-wider font-semibold"
              style={{ color: 'var(--nexora-secondary-light)' }}
            >
              {member.designation}
            </span>
            <span
              className="font-hud font-bold text-sm sm:text-base mt-0.5 break-words"
              style={{ color: 'var(--nexora-text-primary)' }}
            >
              {member.name}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
