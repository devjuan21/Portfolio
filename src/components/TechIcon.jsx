export function TechIcon({ id, size = 36 }) {
  switch (id) {
    case 'html5':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path fill="#E34F26" d="M9 6h30l-2.7 31.2L24 41l-12.3-3.8L9 6z" />
          <path fill="#EF652A" d="M24 9v29l9.9-3 2.2-26H24z" />
          <path
            fill="#FFFFFF"
            d="M15.6 15h16.8l-.4 4.2H20l.4 4.1h11.3l-1 10.7L24 36l-6.7-2-.4-5h4.2l.2 2.4 2.7.8 2.7-.8.4-4.2H16.5L15.6 15z"
          />
        </svg>
      );

    case 'css3':
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <path fill="#1572B6" d="M9 6h30l-2.7 31.2L24 41l-12.3-3.8L9 6z" />
          <path fill="#33A9DC" d="M24 9v29l9.9-3 2.2-26H24z" />
          <path
            fill="#FFFFFF"
            d="M15.8 15h16.4l-.4 4.2H16.2l-.4-4.2zm.7 7.6h15l-.4 4.1H16.9l-.4-4.1zm1 7.6h4.2l.3 2.5 2 .6 2-.6.3-2.5h4.2l-.6 5.6L24 38l-5.9-2.2-.6-5.6z"
          />
        </svg>
      );

    case 'javascript':
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <rect x="6" y="6" width="36" height="36" rx="6" fill="#F7DF1E" />
          <path
            fill="#141414"
            d="M20.6 34.4c0 2.5-1.5 3.8-3.9 3.8-1.8 0-3.1-.8-3.8-2l2.6-1.6c.4.7.9 1.1 1.6 1.1.8 0 1.2-.4 1.2-1.5V23.4h3.3v11zm6.4 3.8c-2.6 0-4.3-1.2-5.2-2.9l2.6-1.5c.6.9 1.4 1.5 2.7 1.5 1.2 0 1.9-.6 1.9-1.4 0-1-.8-1.3-2.2-1.9l-.8-.3c-2.2-.9-3.6-2.1-3.6-4.5 0-2.2 1.7-3.9 4.4-3.9 1.9 0 3.3.7 4.3 2.4l-2.4 1.5c-.5-.9-1.1-1.2-1.9-1.2-.9 0-1.4.5-1.4 1.2 0 .9.5 1.2 1.8 1.8l.8.3c2.5 1.1 4 2.2 4 4.7 0 2.7-2.1 4.2-5 4.2z"
          />
        </svg>
      );

    case 'react':
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <circle cx="24" cy="24" r="3.4" fill="#61DAFB" />
          <g fill="none" stroke="#61DAFB" strokeWidth="2.2">
            <ellipse cx="24" cy="24" rx="18" ry="7" />
            <ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(60 24 24)" />
            <ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(120 24 24)" />
          </g>
        </svg>
      );

    case 'php':
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <ellipse cx="24" cy="24" rx="20" ry="11.5" fill="#777BB4" />
          <text
            x="24"
            y="28"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Space Grotesk, sans-serif"
            fontWeight="700"
            fontSize="13.5"
            letterSpacing="-0.5"
          >
            php
          </text>
        </svg>
      );

    case 'mysql':
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <ellipse cx="24" cy="12" rx="14" ry="5" fill="#4479A1" />
          <path
            fill="none"
            stroke="#4479A1"
            strokeWidth="2.6"
            d="M10 12v24c0 2.8 6.3 5 14 5s14-2.2 14-5V12"
          />
          <path
            fill="none"
            stroke="#F29111"
            strokeWidth="2.4"
            strokeLinecap="round"
            d="M10 20c0 2.8 6.3 5 14 5s14-2.2 14-5M10 28c0 2.8 6.3 5 14 5s14-2.2 14-5"
          />
        </svg>
      );

    case 'nodejs':
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <path
            fill="#339933"
            d="M24 5l16.5 9.5v19L24 43 7.5 33.5v-19L24 5z"
          />
          <text
            x="24"
            y="28.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Space Grotesk, sans-serif"
            fontWeight="700"
            fontSize="12.5"
          >
            JS
          </text>
        </svg>
      );

    case 'supabase':
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <path
            fill="#3ECF8E"
            d="M27.3 41.2c-1 1.2-3 .5-3-1.1V26.8h14.4c2.6 0 4 3 2.3 5L27.3 41.2z"
          />
          <path
            fill="#249361"
            d="M20.7 6.8c1-1.2 3-.5 3 1.1v13.3H9.3c-2.6 0-4-3-2.3-5L20.7 6.8z"
          />
        </svg>
      );

    case 'firebase':
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <path
            fill="#FFA000"
            d="M11 35.5L15.4 8.2c.2-1.2 1.8-1.5 2.4-.4l4.7 8.8L11 35.5z"
          />
          <path
            fill="#F57C00"
            d="M11 35.5l14.6-15.2 4.3-8.1c.6-1.1 2.2-.9 2.5.3L37 35.5 24 42.5l-13-7z"
          />
          <path
            fill="#FFCA28"
            d="M11 35.5l11.5-18.9 5.9 5.5 8.6 13.4-13 7-13-7z"
          />
        </svg>
      );

    case 'arduino':
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <path
            fill="none"
            stroke="#00979D"
            strokeWidth="3.2"
            strokeLinecap="round"
            d="M15.5 16.5c-4.4 0-8 3.4-8 7.5s3.6 7.5 8 7.5c4.8 0 7.2-4.2 8.5-7.5 1.3-3.3 3.7-7.5 8.5-7.5 4.4 0 8 3.4 8 7.5s-3.6 7.5-8 7.5c-4.8 0-7.2-4.2-8.5-7.5-1.3-3.3-3.7-7.5-8.5-7.5z"
          />
          <path stroke="#00979D" strokeWidth="2.4" strokeLinecap="round" d="M12.5 24h6" />
          <path stroke="#00979D" strokeWidth="2.4" strokeLinecap="round" d="M29.5 24h6M32.5 21v6" />
        </svg>
      );

    case 'git':
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <rect
            x="10"
            y="10"
            width="28"
            height="28"
            rx="4.5"
            fill="#F05032"
            transform="rotate(45 24 24)"
          />
          <path
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            d="M19 14l10 10M24 19v12"
          />
          <circle cx="24" cy="19" r="3" fill="#FFFFFF" />
          <circle cx="24" cy="31" r="3" fill="#FFFFFF" />
          <circle cx="30" cy="25" r="3" fill="#FFFFFF" />
        </svg>
      );

    case 'github':
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <path
            fill="currentColor"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M24 6C14.06 6 6 14.06 6 24c0 7.96 5.16 14.7 12.31 17.08.9.17 1.23-.39 1.23-.87 0-.43-.02-1.85-.02-3.36-4.52.83-5.7-1.11-6.06-2.13-.2-.52-1.08-2.13-1.85-2.56-.63-.34-1.53-1.18-.02-1.2 1.42-.02 2.44 1.31 2.78 1.85 1.63 2.73 4.23 1.96 5.27 1.49.16-1.17.63-1.96 1.15-2.41-4.01-.45-8.21-2-8.21-8.91 0-1.96.7-3.58 1.85-4.84-.18-.45-.81-2.3.18-4.78 0 0 1.51-.48 4.95 1.85a17.1 17.1 0 0 1 9 0c3.44-2.34 4.95-1.85 4.95-1.85.99 2.48.36 4.33.18 4.78 1.15 1.26 1.85 2.86 1.85 4.84 0 6.93-4.22 8.46-8.24 8.91.65.56 1.22 1.64 1.22 3.33 0 2.41-.02 4.35-.02 4.95 0 .48.33 1.05 1.24.87A18.01 18.01 0 0 0 42 24c0-9.94-8.06-18-18-18z"
          />
        </svg>
      );

    case 'vscode':
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <path
            fill="#007ACC"
            d="M33.8 6.5L19.4 19.7 11.4 13.6 8 15.4v17.2l3.4 1.8 8-6.1 14.4 13.2L40 38.4V9.6l-6.2-3.1zM33 16.4v15.2l-9.6-7.6L33 16.4z"
          />
        </svg>
      );

    case 'cpp':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path fill="#00599C" d="M24 5l16.5 9.5v19L24 43 7.5 33.5v-19L24 5z" />
          <path fill="#004482" d="M24 24l16.5 9.5L24 43 7.5 33.5 24 24z" />
          <path
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.6"
            strokeLinecap="round"
            d="M27.2 18.2a8 8 0 1 0 0 11.6"
          />
          <path stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" d="M29.5 24h5M32 21.5v5M36.5 24h5M39 21.5v5" />
        </svg>
      );

    case 'esp32':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <rect x="12" y="12" width="24" height="24" rx="4" fill="#E7352C" />
          <path
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            d="M18 29a9 9 0 0 1 12 0M20.5 24.5a5.5 5.5 0 0 1 7 0"
          />
          <circle cx="24" cy="29.5" r="2" fill="#FFFFFF" />
          <path
            stroke="#A1A1AA"
            strokeWidth="2"
            strokeLinecap="round"
            d="M17 7v5M24 7v5M31 7v5M17 36v5M24 36v5M31 36v5M7 17h5M7 24h5M7 31h5M36 17h5M36 24h5M36 31h5"
          />
        </svg>
      );

    case 'cursor':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path fill="#F5F5F3" d="M24 6l16 9.2v17.6L24 42 8 32.8V15.2L24 6z" />
          <path fill="#27272A" d="M24 6v18l16-8.8L24 6z" />
          <path fill="#52525B" d="M24 24v18l16-9.2V15.2L24 24z" />
          <path fill="#18181B" d="M24 24L8 15.2v17.6L24 42V24z" />
          <path fill="#FFFFFF" d="M24 14l9.5 16.5-6.2-1.8L24 34.5V14z" />
        </svg>
      );

    case 'canva':
      return (
        <img
          src="/images/skills/canva-logo.svg"
          alt="Canva logo"
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          draggable={false}
          className="echo-skill-logo-img"
        />
      );

    case 'figma':
    default:
      return (
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <path
            fill="#F24E1E"
            d="M17.5 6h6.5v12h-6.5a6 6 0 1 1 0-12z"
          />
          <path
            fill="#FF7262"
            d="M24 6h6.5a6 6 0 1 1 0 12H24V6z"
          />
          <path
            fill="#A259FF"
            d="M17.5 18H24v12h-6.5a6 6 0 1 1 0-12z"
          />
          <path
            fill="#0ACF83"
            d="M17.5 30H24v6a6 6 0 1 1-6.5-6z"
          />
          <circle cx="30" cy="24" r="6" fill="#1ABCFE" />
        </svg>
      );
  }
}
