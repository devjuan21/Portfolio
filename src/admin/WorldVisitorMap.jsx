import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { geoNaturalEarth1, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import worldAtlas from 'world-atlas/countries-110m.json';
import {
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';

const MAP_W = 960;
const MAP_H = 480;
const MIN_ZOOM = 1;
const MAX_ZOOM = 6.5;

// ISO-2 -> ISO-3166 numeric IDs for Natural Earth countries-110m.json
const ISO2_TO_NUMERIC = {
  PH: '608', US: '840', CA: '124', MX: '484', BR: '076', AR: '032', CL: '152',
  CO: '170', PE: '604', VE: '862', GB: '826', IE: '372', FR: '250', DE: '276',
  ES: '724', PT: '620', IT: '380', NL: '528', BE: '056', CH: '756', AT: '040',
  PL: '616', SE: '752', NO: '578', FI: '246', DK: '208', CZ: '203', RO: '642',
  GR: '300', UA: '804', TR: '792', RU: '643', CN: '156', JP: '392', KR: '410',
  TW: '158', IN: '356', PK: '586', BD: '050', ID: '360', MY: '458', TH: '764',
  VN: '704', KH: '116', LA: '418', MM: '104', AU: '036', NZ: '554', ZA: '710',
  NG: '566', EG: '818', KE: '404', MA: '504', DZ: '012', SA: '682', AE: '784',
  QA: '634', IL: '376', IR: '364', IQ: '368', KZ: '398', NP: '524', LK: '144',
};

// Mainland / micro-state lon-lat overrides so markers sit cleanly on populated land
const LON_LAT_OVERRIDES = {
  US: [-98.5, 39.8],
  FR: [2.2, 46.2],
  NO: [8.5, 60.5],
  RU: [95.0, 61.5],
  ID: [113.9, -1.5],
  MY: [102.0, 4.2],
  PH: [121.8, 12.9],
  SG: [103.82, 1.35],
  HK: [114.17, 22.32],
  MO: [113.54, 22.19],
  BH: [50.55, 26.07],
  MT: [14.38, 35.94],
  LU: [6.13, 49.81],
  JM: [-77.3, 18.1],
};

// Quick region focus presets (zoom, center lon/lat)
const REGION_PRESETS = [
  { id: 'world', label: 'World', zoom: 1, lonLat: null },
  { id: 'na', label: 'N. America', zoom: 2.3, lonLat: [-98, 40] },
  { id: 'sa', label: 'S. America', zoom: 2.4, lonLat: [-60, -18] },
  { id: 'eu', label: 'Europe', zoom: 3.1, lonLat: [14, 51] },
  { id: 'af', label: 'Africa', zoom: 2.3, lonLat: [20, 4] },
  { id: 'as', label: 'Asia', zoom: 2.2, lonLat: [102, 26] },
  { id: 'oc', label: 'Oceania', zoom: 2.8, lonLat: [138, -24] },
];

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function formatRelativeTime(iso) {
  if (!iso) return '—';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return 'Just now';
  const sec = Math.floor(diffMs / 1000);
  if (sec < 60) return 'Just now';
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hrs = Math.floor(min / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function clampPan(tx, ty, zoom) {
  if (zoom <= 1) return { tx: 0, ty: 0 };
  const maxX = ((zoom - 1) * MAP_W) / 2;
  const maxY = ((zoom - 1) * MAP_H) / 2;
  return {
    tx: clamp(tx, -maxX, maxX),
    ty: clamp(ty, -maxY, maxY),
  };
}

export function WorldVisitorMap({
  locations = [],
  loading = false,
  error = '',
}) {
  const containerRef = useRef(null);
  const svgRef = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origTx: 0, origTy: 0 });

  const [view, setView] = useState({ zoom: 1, tx: 0, ty: 0 });
  const [activeRegion, setActiveRegion] = useState('world');
  const [hoveredLoc, setHoveredLoc] = useState(null);
  const [selectedLoc, setSelectedLoc] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Build Natural Earth projection and country paths once
  const { countriesGeo, projection, pathGen } = useMemo(() => {
    const fc = feature(worldAtlas, worldAtlas.objects.countries);
    // Filter Antarctica ('010') for a cleaner, more balanced analytics viewport
    const filtered = {
      ...fc,
      features: fc.features.filter((f) => String(f.id) !== '010'),
    };
    const proj = geoNaturalEarth1().fitExtent(
      [
        [16, 18],
        [MAP_W - 16, MAP_H - 18],
      ],
      filtered,
    );
    const pg = geoPath(proj);
    return { countriesGeo: filtered.features, projection: proj, pathGen: pg };
  }, []);

  // Index Natural Earth features by numeric id & lowercase name
  const featureLookup = useMemo(() => {
    const byId = new Map();
    const byName = new Map();
    countriesGeo.forEach((f) => {
      byId.set(String(f.id).padStart(3, '0'), f);
      if (f.properties?.name) {
        byName.set(f.properties.name.toLowerCase(), f);
      }
    });
    return { byId, byName };
  }, [countriesGeo]);

  // Map real visitor locations to Natural Earth features + projected coordinates
  const { plotted, visitedFeatureIds, summary } = useMemo(() => {
    const visitedIds = new Set();
    const maxVisits = Math.max(1, ...locations.map((l) => l.visits || 0));
    const list = [];

    let totalVisits = 0;
    let totalUnique = 0;
    let mostRecentIso = null;

    locations.forEach((loc) => {
      if (!loc || !loc.country || loc.country === 'Unknown') return;
      totalVisits += loc.visits || 0;
      totalUnique += loc.uniqueVisitors || 0;
      if (
        loc.lastActivityAt &&
        (!mostRecentIso || new Date(loc.lastActivityAt) > new Date(mostRecentIso))
      ) {
        mostRecentIso = loc.lastActivityAt;
      }

      const code = (loc.code || '').toUpperCase();
      const numId = ISO2_TO_NUMERIC[code];
      let matchedFeature = numId ? featureLookup.byId.get(numId) : null;
      if (!matchedFeature) {
        const lowerName = loc.country.toLowerCase();
        matchedFeature =
          featureLookup.byName.get(lowerName) ||
          (lowerName === 'united states'
            ? featureLookup.byName.get('united states of america')
            : null);
      }

      let coords = null;
      if (LON_LAT_OVERRIDES[code]) {
        coords = projection(LON_LAT_OVERRIDES[code]);
      } else if (matchedFeature) {
        const c = pathGen.centroid(matchedFeature);
        if (Number.isFinite(c[0]) && Number.isFinite(c[1])) {
          coords = c;
        }
      }

      if (matchedFeature) {
        visitedIds.add(String(matchedFeature.id));
      }

      if (coords) {
        const ratio = (loc.visits || 1) / maxVisits;
        list.push({
          ...loc,
          code: code || loc.country.slice(0, 2).toUpperCase(),
          featureId: matchedFeature ? String(matchedFeature.id) : null,
          x: coords[0],
          y: coords[1],
          r: 4.2 + ratio * 5.8,
        });
      }
    });

    const topCountry = list[0] || null;
    return {
      plotted: list,
      visitedFeatureIds: visitedIds,
      summary: {
        countriesCount: list.length,
        totalVisits,
        totalUnique,
        topCountry: topCountry ? topCountry.country : '—',
        topCountryVisits: topCountry ? topCountry.visits : 0,
        mostRecentIso,
      },
    };
  }, [featureLookup, locations, pathGen, projection]);

  const focusPoint = useCallback((x, y, targetZoom) => {
    const z = clamp(targetZoom, MIN_ZOOM, MAX_ZOOM);
    const rawTx = (MAP_W / 2 - x) * z;
    const rawTy = (MAP_H / 2 - y) * z;
    const clamped = clampPan(rawTx, rawTy, z);
    setView({ zoom: z, tx: clamped.tx, ty: clamped.ty });
  }, []);

  const handleRegionSelect = useCallback(
    (preset) => {
      setActiveRegion(preset.id);
      if (!preset.lonLat || preset.zoom === 1) {
        setView({ zoom: 1, tx: 0, ty: 0 });
        return;
      }
      const pt = projection(preset.lonLat);
      if (pt) focusPoint(pt[0], pt[1], preset.zoom);
    },
    [focusPoint, projection],
  );

  const handleZoomBy = useCallback((factor) => {
    setActiveRegion('');
    setView((prev) => {
      const nextZoom = clamp(prev.zoom * factor, MIN_ZOOM, MAX_ZOOM);
      const scaleRatio = nextZoom / prev.zoom;
      const clamped = clampPan(prev.tx * scaleRatio, prev.ty * scaleRatio, nextZoom);
      return { zoom: nextZoom, tx: clamped.tx, ty: clamped.ty };
    });
  }, []);

  const handleReset = useCallback(() => {
    setActiveRegion('world');
    setSelectedLoc(null);
    setView({ zoom: 1, tx: 0, ty: 0 });
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignore fullscreen denial
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Mouse / touch drag-to-pan
  const onPointerDown = (e) => {
    if (e.target.closest('button') || e.target.closest('[data-marker="true"]')) {
      return;
    }
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origTx: view.tx,
      origTy: view.ty,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!dragRef.current.active || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = MAP_W / Math.max(rect.width, 1);
    const scaleY = MAP_H / Math.max(rect.height, 1);
    const dx = (e.clientX - dragRef.current.startX) * scaleX;
    const dy = (e.clientY - dragRef.current.startY) * scaleY;
    setView((prev) => {
      const clamped = clampPan(
        dragRef.current.origTx + dx,
        dragRef.current.origTy + dy,
        prev.zoom,
      );
      return { ...prev, tx: clamped.tx, ty: clamped.ty };
    });
  };

  const onPointerUp = (e) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  // Wheel zoom (Ctrl/regular wheel inside map canvas)
  const onWheel = useCallback((e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.18 : 0.85;
    setActiveRegion('');
    setView((prev) => {
      const nextZoom = clamp(prev.zoom * factor, MIN_ZOOM, MAX_ZOOM);
      const ratio = nextZoom / prev.zoom;
      const clamped = clampPan(prev.tx * ratio, prev.ty * ratio, nextZoom);
      return { zoom: nextZoom, tx: clamped.tx, ty: clamped.ty };
    });
  }, []);

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [onWheel]);

  const handleMarkerClick = (loc) => {
    setSelectedLoc(loc);
    setActiveRegion('');
    focusPoint(loc.x, loc.y, Math.max(view.zoom, 3.2));
  };

  // Convert SVG coordinates to percentage position for crisp HTML tooltip overlay
  const getTooltipPosition = (loc) => {
    const sx = (loc.x - MAP_W / 2) * view.zoom + MAP_W / 2 + view.tx;
    const sy = (loc.y - MAP_H / 2) * view.zoom + MAP_H / 2 + view.ty;
    return {
      left: `${clamp((sx / MAP_W) * 100, 12, 88)}%`,
      top: `${clamp((sy / MAP_H) * 100, 14, 82)}%`,
    };
  };

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen ? 'geo-map-shell geo-map-shell--fullscreen' : 'geo-map-shell'
      }
    >
      {/* Header & Summary Statistics */}
      <div className="geo-map-header">
        <div>
          <h2 className="admin-panel-title">Geographic Visitor Map</h2>
          <p className="admin-panel-sub">
            Explore where visitors are accessing your portfolio.
          </p>
        </div>

        <div className="geo-map-stats" aria-label="Geographic summary statistics">
          <div className="geo-stat-item">
            <span className="geo-stat-label">Countries</span>
            <strong className="geo-stat-val">{summary.countriesCount}</strong>
          </div>
          <div className="geo-stat-item">
            <span className="geo-stat-label">Mapped Visits</span>
            <strong className="geo-stat-val">{summary.totalVisits}</strong>
          </div>
          <div className="geo-stat-item">
            <span className="geo-stat-label">Top Country</span>
            <strong className="geo-stat-val">{summary.topCountry}</strong>
          </div>
          <div className="geo-stat-item">
            <span className="geo-stat-label">Most Recent</span>
            <strong className="geo-stat-val">
              {formatRelativeTime(summary.mostRecentIso)}
            </strong>
          </div>
        </div>
      </div>

      {/* Interactive Map Canvas */}
      <div className="geo-map-canvas-wrap">
        {/* Top-left region quick-jump pills */}
        <div className="geo-region-bar" role="group" aria-label="Jump to region">
          {REGION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={
                activeRegion === preset.id
                  ? 'geo-region-btn geo-region-btn--active'
                  : 'geo-region-btn'
              }
              onClick={() => handleRegionSelect(preset)}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Top-right map zoom / reset / fullscreen controls */}
        <div className="geo-controls" role="group" aria-label="Map controls">
          <button
            type="button"
            className="geo-ctrl-btn"
            onClick={() => handleZoomBy(1.35)}
            disabled={view.zoom >= MAX_ZOOM}
            aria-label="Zoom in"
            title="Zoom in"
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            className="geo-ctrl-btn"
            onClick={() => handleZoomBy(0.74)}
            disabled={view.zoom <= MIN_ZOOM}
            aria-label="Zoom out"
            title="Zoom out"
          >
            <Minus size={14} />
          </button>
          <button
            type="button"
            className="geo-ctrl-btn"
            onClick={handleReset}
            aria-label="Reset world view"
            title="Reset world view"
          >
            <RotateCcw size={13} />
          </button>
          <button
            type="button"
            className="geo-ctrl-btn"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>

        <svg
          ref={svgRef}
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          className={
            view.zoom > 1 ? 'geo-map-svg geo-map-svg--grabbable' : 'geo-map-svg'
          }
          role="img"
          aria-label="Interactive Natural Earth world map displaying approximate visitor locations"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <g
            transform={`translate(${MAP_W / 2 + view.tx}, ${MAP_H / 2 + view.ty}) scale(${view.zoom}) translate(${-MAP_W / 2}, ${-MAP_H / 2})`}
            style={{ transition: dragRef.current.active ? 'none' : 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          >
            {/* Accurate Natural Earth Country Polygons */}
            {countriesGeo.map((f) => {
              const idStr = String(f.id);
              const isVisited = visitedFeatureIds.has(idStr);
              const matchedLoc = isVisited
                ? plotted.find((p) => p.featureId === idStr)
                : null;
              return (
                <path
                  key={idStr}
                  d={pathGen(f) || ''}
                  className={
                    isVisited
                      ? 'geo-country geo-country--visited'
                      : 'geo-country'
                  }
                  strokeWidth={0.65 / Math.sqrt(view.zoom)}
                  onClick={() => {
                    if (matchedLoc) {
                      handleMarkerClick(matchedLoc);
                    } else {
                      const c = pathGen.centroid(f);
                      if (Number.isFinite(c[0]) && Number.isFinite(c[1])) {
                        setActiveRegion('');
                        focusPoint(c[0], c[1], Math.max(view.zoom, 2.8));
                      }
                    }
                  }}
                />
              );
            })}

            {/* Real Visitor Location Markers */}
            {plotted.map((loc) => {
              const invScale = 1 / Math.pow(view.zoom, 0.62);
              const r = loc.r * invScale;
              const isActive = loc.activeCount > 0 || loc.recentCount > 0;
              const isSelected = selectedLoc?.country === loc.country;

              return (
                <g
                  key={loc.country}
                  data-marker="true"
                  className="geo-marker-group"
                  transform={`translate(${loc.x}, ${loc.y})`}
                  tabIndex={0}
                  role="button"
                  aria-label={`${loc.country}: ${loc.visits} visits, ${loc.uniqueVisitors} unique visitors`}
                  onMouseEnter={() => setHoveredLoc(loc)}
                  onMouseLeave={() => setHoveredLoc(null)}
                  onFocus={() => setHoveredLoc(loc)}
                  onBlur={() => setHoveredLoc(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMarkerClick(loc);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleMarkerClick(loc);
                    }
                  }}
                >
                  {isActive ? (
                    <circle
                      r={r * 1.9}
                      className="geo-marker-pulse"
                      fill="#10B981"
                    />
                  ) : null}
                  <circle
                    r={r + 2.2 * invScale}
                    fill="#10B981"
                    fillOpacity={isSelected ? 0.34 : 0.2}
                  />
                  <circle
                    r={r}
                    fill="#10B981"
                    stroke={isSelected ? '#ffffff' : 'var(--adm-bg)'}
                    strokeWidth={1.35 * invScale}
                  />
                </g>
              );
            })}
          </g>
        </svg>

        {/* Empty / Loading / Error Overlays */}
        {loading ? (
          <div className="geo-empty-overlay">
            <span>Loading approximate visitor locations...</span>
          </div>
        ) : error ? (
          <div className="geo-empty-overlay">
            <span>Unable to load map data right now.</span>
          </div>
        ) : plotted.length === 0 ? (
          <div className="geo-empty-overlay">
            <span>No approximate visitor locations recorded in this date range yet.</span>
          </div>
        ) : null}

        {/* Hover Tooltip */}
        {hoveredLoc ? (
          <div
            className="geo-tooltip"
            style={getTooltipPosition(hoveredLoc)}
            role="status"
          >
            <div className="geo-tooltip-title">
              <span>{hoveredLoc.country}</span>
              <span className="geo-tooltip-code">{hoveredLoc.code}</span>
            </div>
            {hoveredLoc.cities?.length ? (
              <p className="geo-tooltip-city">
                {hoveredLoc.cities
                  .slice(0, 2)
                  .map((c) => c.name)
                  .join(', ')}
              </p>
            ) : null}
            <div className="geo-tooltip-metrics">
              <span>Visits: <strong>{hoveredLoc.visits}</strong></span>
              <span>Unique: <strong>{hoveredLoc.uniqueVisitors}</strong></span>
              <span>Last: <strong>{formatRelativeTime(hoveredLoc.lastActivityAt)}</strong></span>
            </div>
          </div>
        ) : null}

        {/* Selected Location Detail Bar */}
        {selectedLoc ? (
          <div className="geo-selected-bar" role="region" aria-label="Selected location details">
            <div className="geo-selected-info">
              <span className="admin-live-dot" />
              <strong>{selectedLoc.country}</strong>
              <span className="geo-selected-sep">·</span>
              <span>{selectedLoc.visits} visit{selectedLoc.visits === 1 ? '' : 's'}</span>
              <span className="geo-selected-sep">·</span>
              <span>{selectedLoc.uniqueVisitors} unique</span>
              {selectedLoc.cities?.length ? (
                <>
                  <span className="geo-selected-sep">·</span>
                  <span>
                    Approx. cities:{' '}
                    {selectedLoc.cities
                      .slice(0, 3)
                      .map((c) => `${c.name} (${c.count})`)
                      .join(', ')}
                  </span>
                </>
              ) : null}
              <span className="geo-selected-sep">·</span>
              <span>Last active {formatRelativeTime(selectedLoc.lastActivityAt)}</span>
            </div>
            <button
              type="button"
              className="geo-ctrl-btn"
              onClick={() => setSelectedLoc(null)}
              aria-label="Close location details"
            >
              <X size={13} />
            </button>
          </div>
        ) : null}
      </div>

      {/* Legend & Privacy Footer */}
      <div className="geo-map-footer">
        <div className="geo-legend">
          <span className="geo-legend-item">
            <span className="geo-legend-dot geo-legend-dot--pulse" />
            Active / Recent
          </span>
          <span className="geo-legend-item">
            <span className="geo-legend-dot" />
            Marker size = visit volume
          </span>
          <span className="geo-legend-item">
            <span className="geo-legend-swatch" />
            Visited country
          </span>
        </div>

        <div className="geo-privacy-strip">
          <span>
            {summary.countriesCount} mapped countr{summary.countriesCount === 1 ? 'y' : 'ies'} · Derived from approximate IP geolocation only. Raw IPs and GPS coordinates are never collected or stored.
          </span>
          <span className="geo-nogps-pill">
            <ShieldCheck size={12} aria-hidden="true" />
            No GPS tracking
          </span>
        </div>
      </div>
    </div>
  );
}
