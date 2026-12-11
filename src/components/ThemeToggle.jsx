import { Moon, Sun } from 'lucide-react';

export function ThemeToggle({ theme, onToggle }) {
  const isLight = theme === 'light';

  return (
    <button
      type="button"
      className="theme-toggle-btn"
      onClick={onToggle}
      aria-label={
        isLight
          ? 'Light mode active. Switch to Dark Mode'
          : 'Dark mode active. Switch to Light Mode'
      }
      aria-pressed={isLight}
      title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
    >
      <span className="theme-icon-stack" aria-hidden="true">
        <Sun
          size={18}
          className={
            isLight
              ? 'theme-icon theme-icon--active'
              : 'theme-icon theme-icon--sun-hidden'
          }
        />
        <Moon
          size={18}
          className={
            !isLight
              ? 'theme-icon theme-icon--active'
              : 'theme-icon theme-icon--moon-hidden'
          }
        />
      </span>
      <span className="sr-only">
        {isLight ? 'Current theme: Light Mode' : 'Current theme: Dark Mode'}
      </span>
    </button>
  );
}
