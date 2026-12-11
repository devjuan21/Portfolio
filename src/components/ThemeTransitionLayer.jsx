export function ThemeTransitionLayer({ transition }) {
  if (!transition) return null;

  const isToLight = transition.targetTheme === 'light';
  const dirClass = isToLight ? 'theme-slide--ltr' : 'theme-slide--rtl';

  return (
    <div className={`theme-slide-overlay ${dirClass}`} aria-hidden="true">
      <div
        key={`ribbon-${transition.id}`}
        className={
          isToLight
            ? 'theme-slide-ribbon theme-slide-ribbon--light'
            : 'theme-slide-ribbon theme-slide-ribbon--dark'
        }
      />
      <div
        key={`panel-${transition.id}`}
        className={
          isToLight
            ? 'theme-slide-panel theme-slide-panel--light'
            : 'theme-slide-panel theme-slide-panel--dark'
        }
      />
    </div>
  );
}
