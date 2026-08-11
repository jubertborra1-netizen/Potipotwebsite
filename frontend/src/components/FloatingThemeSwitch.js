import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

/**
 * Bottom-right theme switch — pure sliding pill.
 * No text, no icons, no emojis. Just a track + a circular thumb that slides.
 */
const FloatingThemeSwitch = () => {
  const { isDark, toggle } = useTheme();
  return (
    <div className="theme-switch-fixed" data-testid="floating-theme-switch">
      <button
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className={`theme-switch ${isDark ? 'is-dark' : 'is-light'}`}
        onClick={toggle}
        data-testid="theme-switch-toggle"
      >
        <span className="theme-switch-thumb" aria-hidden="true" />
      </button>
    </div>
  );
};

export default FloatingThemeSwitch;
