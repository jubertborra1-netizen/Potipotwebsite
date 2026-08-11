import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

/**
 * Potipot Gateway Resort - Official Brand Mark
 * Responsive by default: 40px on mobile, 44px on sm, 48px on lg.
 * Pass `size` (number) to override with a fixed pixel size.
 */
const Logo = ({ size, className = '', ariaLabel = 'Potipot Gateway Resort' }) => {
  const { isDark } = useTheme();

  const fixed = typeof size === 'number';
  const dimStyle = fixed ? { width: size, height: size } : {};

  const style = {
    ...dimStyle,
    borderRadius: '50%',
    display: 'inline-block',
    position: 'relative',
    flexShrink: 0,
    boxShadow: isDark
      ? '0 0 0 2px rgba(251, 191, 36, 0.35), 0 4px 12px rgba(0, 0, 0, 0.4)'
      : '0 0 0 2px rgba(2, 132, 199, 0.25), 0 4px 12px rgba(2, 132, 199, 0.15)',
    transition: 'box-shadow 0.4s ease',
  };

  const responsiveSizeCls = fixed
    ? ''
    : 'w-10 h-10 sm:w-11 sm:h-11 lg:w-12 lg:h-12';

  return (
    <span
      className={`${responsiveSizeCls} ${className}`.trim()}
      style={style}
      role="img"
      aria-label={ariaLabel}
      data-testid="brand-logo"
    >
      <img
        src="/brand/logo.jpg"
        alt={ariaLabel}
        className="w-full h-full rounded-full object-cover block select-none"
        loading="eager"
        draggable="false"
      />
    </span>
  );
};

export default Logo;
