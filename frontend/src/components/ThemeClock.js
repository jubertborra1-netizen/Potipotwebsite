import React from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { Sun, Moon } from 'lucide-react';

/**
 * Aesthetic PH time clock. Shows current Manila time with animated seconds ring
 * and a blinking colon. No mode-toggle here (that lives in FloatingThemeSwitch).
 */
const ThemeClock = ({ compact = false }) => {
  const { phTime, isDark } = useTheme();
  const secondsPct = (phTime.second / 60) * 100;

  return (
    <div
      className={`theme-clock ${isDark ? 'is-night' : 'is-day'}`}
      title="Current time in Manila, Philippines"
      data-testid="theme-clock"
    >
      <div className="theme-clock-icon" aria-hidden="true">
        {isDark ? <Moon size={14} strokeWidth={2.2} /> : <Sun size={14} strokeWidth={2.2} />}
        <span className="theme-clock-seconds" style={{ '--pct': `${secondsPct}%` }} />
      </div>
      <span className="theme-clock-time">
        <span>{phTime.hhmm.split(':')[0]}</span>
        <span className="theme-clock-colon">:</span>
        <span>{phTime.hhmm.split(':')[1]}</span>
      </span>
      <span className="theme-clock-ampm">{phTime.ampm}</span>
      {!compact && <span className="theme-clock-zone">PHT</span>}
    </div>
  );
};

export default ThemeClock;
