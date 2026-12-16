export const CERT_EASE_ENTER = [0.22, 1, 0.36, 1];
export const CERT_EASE_EXIT = [0.4, 0, 0.2, 1];

export const CERT_TIMINGS = {
  folderOpen: 0.75,
  folderClose: 0.65,
  certPopOut: 0.75,
  previewOpen: 0.7,
  previewClose: 0.7,
  navSlide: 0.35,
  staggerStep: 0.09,
};

const CLOSED_POSES = [
  { x: '-1%', y: '-1%', rotate: -0.8, scale: 0.95 },
  { x: '1%', y: '0%', rotate: 0.6, scale: 0.95 },
  { x: '0%', y: '-3%', rotate: 0, scale: 0.93 },
];

const CLOSED_HOVER_POSES = [
  { x: '-1.5%', y: '-7%', rotate: -1.4, scale: 0.96 },
  { x: '1.5%', y: '-4%', rotate: 1.4, scale: 0.96 },
  { x: '0%', y: '-6%', rotate: 0, scale: 0.94 },
];

const OPEN_POSES = {
  desktop: [
    { x: '-54%', y: '-80%', rotate: -3, scale: 0.98 },
    { x: '54%', y: '-80%', rotate: 3, scale: 0.98 },
    { x: '0%', y: '-88%', rotate: 0, scale: 0.96 },
  ],
  tablet: [
    { x: '-34%', y: '-76%', rotate: -3, scale: 0.86 },
    { x: '34%', y: '-76%', rotate: 3, scale: 0.86 },
    { x: '0%', y: '-84%', rotate: 0, scale: 0.84 },
  ],
  mobile: [
    { x: '-14%', y: '-76%', rotate: -3, scale: 0.74 },
    { x: '14%', y: '-70%', rotate: 3, scale: 0.74 },
    { x: '0%', y: '-80%', rotate: 0, scale: 0.72 },
  ],
};

const OPEN_HOVER_POSES = {
  desktop: [
    { x: '-54%', y: '-84%', rotate: 0, scale: 1.03 },
    { x: '54%', y: '-84%', rotate: 0, scale: 1.03 },
    { x: '0%', y: '-92%', rotate: 0, scale: 1.01 },
  ],
  tablet: [
    { x: '-34%', y: '-82%', rotate: 0, scale: 0.92 },
    { x: '34%', y: '-82%', rotate: 0, scale: 0.92 },
    { x: '0%', y: '-89%', rotate: 0, scale: 0.9 },
  ],
  mobile: [
    { x: '-14%', y: '-81%', rotate: 0, scale: 0.8 },
    { x: '14%', y: '-75%', rotate: 0, scale: 0.8 },
    { x: '0%', y: '-85%', rotate: 0, scale: 0.78 },
  ],
};

export function getSheetPose(slotIndex, isExpanded, breakpoint = 'desktop') {
  const safeIndex = Math.min(Math.max(slotIndex, 0), 2);
  if (!isExpanded) {
    return CLOSED_POSES[safeIndex];
  }
  const group = OPEN_POSES[breakpoint] || OPEN_POSES.desktop;
  return group[safeIndex];
}

export function getSheetHoverPose(slotIndex, isExpanded, breakpoint = 'desktop') {
  const safeIndex = Math.min(Math.max(slotIndex, 0), 2);
  if (!isExpanded) {
    return CLOSED_HOVER_POSES[safeIndex];
  }
  const group = OPEN_HOVER_POSES[breakpoint] || OPEN_HOVER_POSES.desktop;
  return group[safeIndex];
}
