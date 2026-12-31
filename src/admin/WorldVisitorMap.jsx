import { useState } from 'react';

// Approximate country centroids [lon, lat] for visual map markers only (never stored in DB)
const COUNTRY_CENTROIDS = {
  PH: [121.8, 12.9],
  US: [-98.5, 39.8],
  CA: [-106.3, 56.1],
  GB: [-2.5, 54.0],
  DE: [10.4, 51.2],
  FR: [2.2, 46.2],
  ES: [-3.7, 40.4],
  IT: [12.6, 41.9],
  NL: [5.3, 52.1],
  AU: [133.8, -25.3],
  NZ: [174.9, -40.9],
  JP: [138.3, 36.2],
  KR: [127.8, 35.9],
  SG: [103.8, 1.35],
  MY: [101.9, 4.2],
  ID: [113.9, -0.8],
  TH: [100.9, 15.9],
  VN: [108.3, 14.1],
  IN: [78.9, 20.6],
  CN: [104.2, 35.9],
  TW: [120.9, 23.7],
  AE: [53.8, 23.4],
  SA: [45.1, 23.9],
  BR: [-51.9, -14.2],
  MX: [-102.5, 23.6],
  AR: [-63.6, -38.4],
  ZA: [22.9, -30.6],
  NG: [8.7, 9.1],
  SE: [18.6, 60.1],
  NO: [8.5, 60.5],
  CH: [8.2, 46.8],
  PL: [19.1, 51.9],
  IE: [-8.2, 53.4],
};

function project([lon, lat]) {
  const x = ((lon + 180) / 360) * 720;
  const y = ((90 - lat) / 180) * 340;
  return [x, y];
}

// Simplified minimalist continent silhouettes in equirectangular 720x340 space
const CONTINENT_PATHS = [
  // North America
  'M60,55 L180,38 L225,70 L205,125 L165,155 L140,175 L112,162 L88,125 Z',
  // South America
  'M178,185 L228,198 L248,238 L224,298 L195,318 L182,272 L170,222 Z',
  // Europe
  'M325,52 L405,46 L422,82 L385,108 L335,104 L320,80 Z',
  // Africa
  'M328,118 L398,116 L432,160 L414,235 L376,272 L348,225 L322,165 Z',
  // Asia
  'M412,48 L595,42 L642,88 L612,155 L548,185 L475,172 L428,128 Z',
  // SE Asia / Maritime
  'M545,172 L585,178 L598,205 L560,212 L536,192 Z',
  // Australia
  'M565,228 L642,222 L658,268 L612,286 L568,266 Z',
];

export function WorldVisitorMap({ countries = [] }) {
  const [hovered, setHovered] = useState(null);
  const maxCount = Math.max(1, ...countries.map((c) => c.count));

  const plotted = countries
    .filter((c) => c.code && COUNTRY_CENTROIDS[c.code.toUpperCase()])
    .map((c) => {
      const [cx, cy] = project(COUNTRY_CENTROIDS[c.code.toUpperCase()]);
      const ratio = c.count / maxCount;
      return {
        ...c,
        cx,
        cy,
        r: 4.5 + ratio * 7.5,
      };
    });

  return (
    <div className="admin-map-wrap">
      <svg
        viewBox="0 0 720 340"
        className="admin-map-svg"
        role="img"
        aria-label="Approximate geographic distribution of portfolio visitors"
      >
        {/* Subtle latitude / longitude gridlines */}
        {[85, 170, 255].map((y) => (
          <line
            key={`lat-${y}`}
            x1="0"
            y1={y}
            x2="720"
            y2={y}
            stroke="var(--adm-border)"
            strokeWidth="0.7"
            strokeDasharray="3 4"
          />
        ))}
        {[180, 360, 540].map((x) => (
          <line
            key={`lon-${x}`}
            x1={x}
            y1="0"
            x2={x}
            y2="340"
            stroke="var(--adm-border)"
            strokeWidth="0.7"
            strokeDasharray="3 4"
          />
        ))}

        {/* Solid minimalist landmasses */}
        {CONTINENT_PATHS.map((d, idx) => (
          <path
            key={idx}
            d={d}
            fill="var(--adm-surface-alt)"
            stroke="var(--adm-border-strong)"
            strokeWidth="0.9"
          />
        ))}

        {/* Country-level approximate markers */}
        {plotted.map((pt) => (
          <g
            key={pt.code}
            onMouseEnter={() => setHovered(pt)}
            onMouseLeave={() => setHovered(null)}
            style={{ cursor: 'pointer' }}
          >
            <circle
              cx={pt.cx}
              cy={pt.cy}
              r={pt.r + 4}
              fill="#10B981"
              fillOpacity="0.22"
            />
            <circle
              cx={pt.cx}
              cy={pt.cy}
              r={pt.r}
              fill="#10B981"
              stroke="var(--adm-bg)"
              strokeWidth="1.5"
            />
          </g>
        ))}
      </svg>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '0.55rem',
          fontSize: '0.74rem',
          color: 'var(--adm-muted)',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <span>
          {hovered
            ? `${hovered.country} (${hovered.code}): ${hovered.count} visit${hovered.count === 1 ? '' : 's'}`
            : `${plotted.length} mapped countr${plotted.length === 1 ? 'y' : 'ies'} · Approximate IP-level regions only`}
        </span>
        <span>No GPS / no coordinates stored</span>
      </div>
    </div>
  );
}
