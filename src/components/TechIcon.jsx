const LOCAL_BRAND_LOGOS = {
  html5: { src: '/images/skills/html5.svg', alt: 'HTML5 logo' },
  css3: { src: '/images/skills/css3.svg', alt: 'CSS3 logo' },
  javascript: { src: '/images/skills/javascript.svg', alt: 'JavaScript logo' },
  react: { src: '/images/skills/react.svg', alt: 'React logo' },
  php: { src: '/images/skills/php.svg', alt: 'PHP logo' },
  mysql: { src: '/images/skills/mysql.svg', alt: 'MySQL logo' },
  supabase: { src: '/images/skills/supabase.svg', alt: 'Supabase logo' },
  firebase: { src: '/images/skills/firebase.svg', alt: 'Firebase logo' },
  python: { src: '/images/skills/python.svg', alt: 'Python logo' },
  cpp: { src: '/images/skills/cplusplus.svg', alt: 'C++ logo' },
  arduino: { src: '/images/skills/arduino.svg', alt: 'Arduino logo' },
  git: { src: '/images/skills/git.svg', alt: 'Git logo' },
  vscode: { src: '/images/skills/vscode.svg', alt: 'Visual Studio Code logo' },
  figma: { src: '/images/skills/figma.svg', alt: 'Figma logo' },
  canva: { src: '/images/skills/canva-logo.svg', alt: 'Canva logo' },
};

export function TechIcon({ id, size = 36 }) {
  // Authentic GitHub Octocat mark using currentColor for crisp dark & light mode contrast
  if (id === 'github') {
    return (
      <svg
        viewBox="0 0 98 96"
        width={size}
        height={size}
        role="img"
        aria-label="GitHub logo"
      >
        <path
          fill="currentColor"
          fillRule="evenodd"
          clipRule="evenodd"
          d="M48.854 0C21.839 0 0 22 0 49.217c0 21.756 13.993 40.172 33.405 46.69 2.427.49 3.316-1.059 3.316-2.362 0-1.141-.08-5.052-.08-9.127-13.59 2.934-16.42-5.867-16.42-5.867-2.184-5.704-5.42-7.17-5.42-7.17-4.448-3.015.324-3.015.324-3.015 4.934.326 7.523 5.052 7.523 5.052 4.367 7.496 11.404 5.378 14.235 4.074.404-3.178 1.699-5.378 3.074-6.6-10.839-1.141-22.243-5.378-22.243-24.283 0-5.378 1.94-9.778 5.014-13.2-.485-1.222-2.184-6.275.486-13.038 0 0 4.125-1.304 13.426 5.052a46.97 46.97 0 0 1 12.214-1.63c4.125 0 8.33.571 12.213 1.63 9.302-6.356 13.427-5.052 13.427-5.052 2.67 6.763.97 11.816.485 13.038 3.155 3.422 5.015 7.822 5.015 13.2 0 18.905-11.404 23.06-22.324 24.283 1.78 1.548 3.316 4.481 3.316 9.126 0 6.6-.08 11.897-.08 13.526 0 1.304.89 2.853 3.316 2.364 19.412-6.52 33.405-24.935 33.405-46.691C97.707 22 75.788 0 48.854 0z"
        />
      </svg>
    );
  }

  const asset = LOCAL_BRAND_LOGOS[id];
  if (!asset) return null;

  return (
    <img
      src={asset.src}
      alt={asset.alt}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      draggable={false}
      className="echo-skill-logo-img"
    />
  );
}
