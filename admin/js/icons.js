// ESMAIRO Hub — Minimal SVG icon helper (built with DOM namespace API, no innerHTML)

const SVG_NS = 'http://www.w3.org/2000/svg';

const PATHS = {
  dashboard: [
    ['rect', { x:3, y:3, width:7, height:7, rx:1.5 }],
    ['rect', { x:14, y:3, width:7, height:7, rx:1.5 }],
    ['rect', { x:3, y:14, width:7, height:7, rx:1.5 }],
    ['rect', { x:14, y:14, width:7, height:7, rx:1.5 }],
  ],
  key: [
    ['circle', { cx:8, cy:8, r:3.6 }],
    ['path', { d:'M10.7 10.7 20 20M16 16l2-2M13.4 13.4l2-2' }],
  ],
  history: [['circle',{cx:12,cy:12,r:9}],['path',{d:'M12 7v5.3l3.6 2.1'}]],
  settings: [['circle',{cx:12,cy:12,r:3.2}],['path',{d:'M12 2v3M12 19v3M3.34 7l2.6 1.5M18.06 15.5l2.6 1.5M3.34 17l2.6-1.5M18.06 8.5l2.6-1.5'}]],
  logout: [['path',{d:'M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 8l-4 4 4 4M6 12h9'}]],
  refresh: [['path',{d:'M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4'}]],
  plus: [
    ['line', { x1: 12, y1: 5, x2: 12, y2: 19 }],
    ['line', { x1: 5, y1: 12, x2: 19, y2: 12 }],
  ],
  search: [['circle',{cx:11,cy:11,r:6.5}],['path',{d:'m20 20-4.2-4.2'}]],
  menu: [
    ['line', { x1: 4, y1: 7, x2: 20, y2: 7 }],
    ['line', { x1: 4, y1: 12, x2: 20, y2: 12 }],
    ['line', { x1: 4, y1: 17, x2: 20, y2: 17 }],
  ],
  close: [
    ['line', { x1: 18, y1: 6, x2: 6, y2: 18 }],
    ['line', { x1: 6, y1: 6, x2: 18, y2: 18 }],
  ],
  check: [['path',{d:'M4 12.5l5 5L20 6.5'}]],
  checkCircle: [['circle',{cx:12,cy:12,r:9}],['path',{d:'M8 12.4l2.6 2.6L16 9.6'}]],
  alertTriangle: [['path',{d:'M12 4 21 20H3ZM12 9v5M12 17h.01'}]],
  xCircle: [['circle',{cx:12,cy:12,r:9}],['path',{d:'M9.2 9.2l5.6 5.6M14.8 9.2l-5.6 5.6'}]],
  pause: [['rect',{x:6,y:5,width:4,height:14,rx:1}],['rect',{x:14,y:5,width:4,height:14,rx:1}]],
  play: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['polygon', { points: '10 8.5 16 12 10 15.5 10 8.5' }],
  ],
  infinity: [
    ['path', { d: 'M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z' }],
  ],
  clock: [['circle',{cx:12,cy:12,r:8.6}],['path',{d:'M12 7.4V12l3 1.8'}]],
  shield: [['path',{d:'M12 3 20 6v6c0 4.6-3.2 7.8-8 9-4.8-1.2-8-4.4-8-9V6ZM9 12l2 2 4-4'}]],
  lock: [['rect',{x:5,y:10.5,width:14,height:10,rx:2}],['path',{d:'M8.2 10.5V7.8a3.8 3.8 0 0 1 7.6 0v2.7'}]],
  eye: [
    ['path', { d: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z' }],
    ['circle', { cx: 12, cy: 12, r: 3 }],
  ],
  eyeOff: [
    ['path', { d: 'M17.94 17.94A10.07 10.07 0 0 1 12 20c-6.5 0-10-8-10-8a18.45 18.45 0 0 1 5.06-5.94' }],
    ['path', { d: 'M9.9 4.24A9.12 9.12 0 0 1 12 4c6.5 0 10 8 10 8a18.5 18.5 0 0 1-2.16 3.19' }],
    ['line', { x1: 1, y1: 1, x2: 23, y2: 23 }],
  ],
  copy: [
    ['rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }],
    ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }],
  ],
  download: [['path',{d:'M12 4v11M8 11l4 4 4-4M5 20h14'}]],
  trash: [
    ['polyline', { points: '3 6 5 6 21 6' }],
    ['path', { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' }],
    ['path', { d: 'M10 11v6' }],
    ['path', { d: 'M14 11v6' }],
    ['path', { d: 'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2' }],
  ],
  edit: [
    ['path', { d: 'M12 20h9' }],
    ['path', { d: 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z' }],
  ],
  sun: [
    ['circle', { cx: 12, cy: 12, r: 4 }],
    ['path', { d: 'M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41' }],
  ],
  moon: [['path',{d:'M20 14.5A8 8 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z'}]],
  info: [
    ['circle', { cx: 12, cy: 12, r: 9 }],
    ['line', { x1: 12, y1: 16, x2: 12, y2: 12 }],
    ['line', { x1: 12, y1: 8, x2: 12.01, y2: 8 }],
  ],
  sparkles: [['path',{d:'M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2zM19 16v5M16.5 18.5h5'}]],
  creditCard: [
    ['rect', { x: 2, y: 5, width: 20, height: 14, rx: 2 }],
    ['line', { x1: 2, y1: 10, x2: 22, y2: 10 }],
  ],
  chevronLeft: [['path',{d:'m14.5 6-6 6 6 6'}]],
  chevronRight: [['path',{d:'m9.5 6 6 6-6 6'}]],
  activity: [['polyline',{points:'3 12 7 12 10 5 14 19 17 12 21 12'}]],
  server: [
    ['rect', { x: 2, y: 3, width: 20, height: 8, rx: 2 }],
    ['rect', { x: 2, y: 13, width: 20, height: 8, rx: 2 }],
    ['line', { x1: 6, y1: 7, x2: 6.01, y2: 7 }],
    ['line', { x1: 6, y1: 17, x2: 6.01, y2: 17 }],
  ],
  calendar: [
    ['rect', { x: 3, y: 4, width: 18, height: 18, rx: 2 }],
    ['line', { x1: 16, y1: 2, x2: 16, y2: 6 }],
    ['line', { x1: 8, y1: 2, x2: 8, y2: 6 }],
    ['line', { x1: 3, y1: 10, x2: 21, y2: 10 }],
  ],
  externalLink: [['path', { d: 'M13 4h7v7M20 4l-9 9M19 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5' }]],
  user: [
    ['circle', { cx: 12, cy: 8, r: 4 }],
    ['path', { d: 'M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1' }],
  ],
};

export function icon(name, extraClass = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.9');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', `icon icon-${name}${extraClass ? ` ${extraClass}` : ''}`);

  const shapes = PATHS[name] || PATHS.info;
  for (const [tag, attrs] of shapes) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    svg.appendChild(el);
  }
  return svg;
}
