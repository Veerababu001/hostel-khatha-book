import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BedDouble, Building2, Check, ChevronDown, IndianRupee, X } from 'lucide-react';
import './HostelElevation.css';

// Saved per hostel in the database (V14), so these ids must stay the same.
export const ELEVATION_DESIGNS = [
  { id: 'courtyard', name: 'Warm courtyard', description: 'Golden walls, framed windows, side balconies and trees' },
  { id: 'brick', name: 'Brick walk-up', description: 'Red brick, stone cornice, fire escape and shopfront' },
  { id: 'modern', name: 'Modern residence', description: 'Cream walls, wood-panel bay, glass balconies, open ground floor' },
];

const THEMES = {
  courtyard: {
    wallL: '#F0BE6A', wallR: '#D79D4C', frame: '#7A3A2B', sill: '#8A4433', iron: '#4A2A22',
    glassTop: '#E1EAEE', glassBottom: '#7D8E99', plinth: '#8A4433', cornice: '#A9AEB3', roofRim: '#CDD1D5',
    roof: '#E6E9EB', base: '#BCC0C4', baseLine: '#A4A9AE', door: '#D99A45',
  },
  brick: {
    wallL: '#AE5641', wallR: '#8C4331', mortar: '#E0C7B8', frame: '#2B2927', sill: '#E3D8C3', iron: '#1E2022',
    glassTop: '#CBD7DC', glassBottom: '#556470', cornice: '#DED3BC', roofRim: '#62666A', roof: '#44474A',
    base: '#BEBCB7', baseLine: '#A8A6A1', awning: '#1F3D7A', shop: '#27333B', door: '#4A3328',
  },
  modern: {
    wallL: '#F1EDE6', wallR: '#D5CFC6', frame: '#2F3336', glassTop: '#DFE8ED', glassBottom: '#7B8D98',
    wood: '#A95C2F', woodLine: '#7E4220', strip: '#57534F', slab: '#F7F5F1', ground: '#76736E', column: '#ECE8E1',
    balcony: '#CFE4EC', cornice: '#E9E5DE', roofRim: '#E4E0D9', roof: '#C3C6C8', base: '#C6C8C9',
    baseLine: '#B0B3B4', stair: '#5B5F63', garage: '#9C9C99',
  },
};

// Isometric drawing: x runs along the left face, y along the right face, z is height (all in metres-ish units).
const K = 24;
const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;
const BAY = 2.4;
const MARGIN = 0.7;
const GROUND_H = 3.6;
const FLOOR_H = 3.0;
const PARAPET = 0.55;

const pts = (list) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const target = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  const mix = (c) => Math.round(c + (target - c) * p);
  return `rgb(${mix(n >> 16)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
}

function buildScene({ design, floorCount, cols, rcols, label, uid }) {
  const T = THEMES[design];
  const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  const extend = (x, y) => {
    bounds.minX = Math.min(bounds.minX, x); bounds.maxX = Math.max(bounds.maxX, x);
    bounds.minY = Math.min(bounds.minY, y); bounds.maxY = Math.max(bounds.maxY, y);
  };
  const P = (x, y, z) => {
    const p = [(x - y) * COS * K, (x + y) * SIN * K - z * K];
    extend(p[0], p[1]);
    return p;
  };

  const W = cols * BAY + 2 * MARGIN;
  const D = rcols * BAY + 2 * MARGIN;
  const zAt = (i) => (i <= 0 ? 0 : GROUND_H + (i - 1) * FLOOR_H);
  const zTop = (i) => zAt(i) + (i === 0 ? GROUND_H : FLOOR_H);
  const H = zTop(floorCount - 1);
  const bayCenters = (count) => Array.from({ length: count }, (_, i) => MARGIN + BAY * (i + 0.5));
  const leftBays = bayCenters(cols);
  const rightBays = bayCenters(rcols);

  let n = 0;
  const key = () => `e${n++}`;
  const layers = { base: [], walls: [], details: [], roof: [], front: [] };
  const protrusions = [];

  // A point on the left face (y = D) or the right face (x = W); `off` pushes it out of the wall.
  const on = (side, u, z, off = 0) => (side === 'L' ? P(u, D + off, z) : P(W + off, D - u, z));
  const quad = (side, u0, u1, z0, z1, off = 0) => [on(side, u0, z0, off), on(side, u1, z0, off), on(side, u1, z1, off), on(side, u0, z1, off)];
  const poly = (list, p, props) => list.push(<polygon key={key()} points={pts(p)} {...props} />);
  const line = (list, a, b, props) => list.push(<line key={key()} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} strokeLinecap="round" {...props} />);
  // Solid block: draws the three faces a viewer sees (front-left, front-right, top).
  const box = (list, x0, x1, y0, y1, z0, z1, color, o = {}) => {
    poly(list, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], { fill: o.fl || color });
    poly(list, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], { fill: o.fr || shade(color, -0.2) });
    if (!o.noTop) poly(list, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], { fill: o.ft || shade(color, 0.2) });
  };
  const slabBox = (side, u0, u1, z0, z1, depth) => (side === 'L' ? [u0, u1, D, D + depth, z0, z1] : [W, W + depth, D - u1, D - u0, z0, z1]);
  const slab = (list, side, u0, u1, z0, z1, depth, color, o) => box(list, ...slabBox(side, u0, u1, z0, z1, depth), color, o);
  // Things standing out of a wall are drawn back to front.
  const protrude = (side, u0, u1, depth, build) => {
    const list = [];
    build(list);
    const sortKey = side === 'L' ? u1 + D + depth : W + depth + D - u0;
    protrusions.push({ sortKey, el: <g key={key()}>{list}</g> });
  };

  const windowOn = (list, side, uc, z0, w, h, o = {}) => {
    const u0 = uc - w / 2;
    const u1 = uc + w / 2;
    const f = 0.12;
    poly(list, quad(side, u0 - f, u1 + f, z0 - f, z0 + h + f), { fill: o.frame || T.frame });
    poly(list, quad(side, u0, u1, z0, z0 + h), { fill: `url(#${uid}-glass${side})` });
    poly(list, quad(side, u0 + 0.06, u0 + w * 0.42, z0 + h * 0.55, z0 + h - 0.06), { fill: '#ffffff', opacity: 0.24 });
    if (o.mullion !== false) {
      line(list, on(side, uc, z0), on(side, uc, z0 + h), { stroke: o.frame || T.frame, strokeWidth: 1.6 });
      line(list, on(side, u0, z0 + h * 0.66), on(side, u1, z0 + h * 0.66), { stroke: o.frame || T.frame, strokeWidth: 1.3 });
    }
  };
  const sillAndLintel = (side, uc, z0, w, h, color, lintel) => {
    protrude(side, uc - w / 2 - 0.2, uc + w / 2 + 0.2, 0.2, (list) => {
      slab(list, side, uc - w / 2 - 0.2, uc + w / 2 + 0.2, z0 - 0.3, z0 - 0.12, 0.2, color);
      if (lintel) slab(list, side, uc - w / 2 - 0.16, uc + w / 2 + 0.16, z0 + h + 0.12, z0 + h + 0.34, 0.12, color);
    });
  };
  const endU = (side, u0, u1) => (side === 'L' ? u1 : u0);
  const balcony = (side, uc, z, width, depth, kind) => {
    const u0 = uc - width / 2;
    const u1 = uc + width / 2;
    protrude(side, u0, u1, depth, (list) => {
      slab(list, side, u0, u1, z, z + 0.18, depth, kind === 'glass' ? T.slab : T.sill);
      const base = z + 0.18;
      const top = base + 0.95;
      const e = endU(side, u0, u1);
      if (kind === 'glass') {
        const glass = { fill: T.balcony, fillOpacity: 0.72, stroke: '#8FA9B4', strokeOpacity: 0.9, strokeWidth: 1 };
        poly(list, [on(side, e, base, 0), on(side, e, base, depth), on(side, e, top, depth), on(side, e, top, 0)], glass);
        poly(list, quad(side, u0, u1, base, top, depth), glass);
        line(list, on(side, u0, top, depth), on(side, u1, top, depth), { stroke: '#ffffff', strokeWidth: 1.4, strokeOpacity: 0.9 });
      } else {
        const iron = { stroke: T.iron, strokeWidth: 1.1 };
        for (let s = 0.12; s < depth; s += 0.24) line(list, on(side, e, base, s), on(side, e, top, s), iron);
        for (let u = u0 + 0.12; u < u1; u += 0.24) line(list, on(side, u, base, depth), on(side, u, top, depth), iron);
        line(list, on(side, e, top, 0), on(side, e, top, depth), { ...iron, strokeWidth: 1.8 });
        line(list, on(side, u0, top, depth), on(side, u1, top, depth), { ...iron, strokeWidth: 1.8 });
      }
    });
  };
  const tree = (x, y, s = 1) => {
    const g = P(x, y, 0);
    const c = P(x, y, 2.7 * s);
    const list = layers.front;
    list.push(<ellipse key={key()} cx={g[0] + 6} cy={g[1] + 2} rx={1.25 * K * s} ry={0.55 * K * s} fill="#1c2520" opacity="0.2" />);
    line(list, g, P(x, y, 1.9 * s), { stroke: '#6B4A2F', strokeWidth: 3.2 * s });
    const blobs = [[0, 0.1, 1], [-0.6, 0.35, 0.72], [0.62, 0.3, 0.74], [0, -0.55, 0.8], [-0.4, -0.35, 0.62], [0.42, -0.38, 0.6]];
    blobs.forEach(([dx, dy, r]) => {
      const cx = c[0] + dx * K * s;
      const cy = c[1] + dy * K * s;
      const radius = r * 0.92 * K * s;
      extend(cx - radius, cy - radius); extend(cx + radius, cy + radius);
      list.push(<circle key={key()} cx={cx} cy={cy} r={radius} fill={`url(#${uid}-leaf)`} />);
    });
  };

  /* ---------- ground ---------- */
  const pad = design === 'brick' ? 1.5 : 2.4;
  box(layers.base, -pad, W + pad + 0.4, -pad, D + pad + 0.4, -0.45, 0, T.base, { ft: T.base });
  poly(layers.base, [P(-pad, -pad, 0), P(W + pad + 0.4, -pad, 0), P(W + pad + 0.4, D + pad + 0.4, 0), P(-pad, D + pad + 0.4, 0)], { fill: `url(#${uid}-tiles)` });
  poly(layers.base, [P(-0.5, -0.5, 0), P(W + 1.6, -0.5, 0), P(W + 1.6, D + 1.4, 0), P(-0.5, D + 1.4, 0)], { fill: '#1c2026', opacity: 0.28, filter: `url(#${uid}-blur)` });

  /* ---------- walls ---------- */
  poly(layers.walls, quad('L', 0, W, 0, H), { fill: T.wallL });
  poly(layers.walls, quad('R', 0, D, 0, H), { fill: T.wallR });
  if (design === 'brick') {
    poly(layers.walls, quad('L', 0, W, 0, H), { fill: `url(#${uid}-brickL)` });
    poly(layers.walls, quad('R', 0, D, 0, H), { fill: `url(#${uid}-brickR)` });
  }
  if (design === 'modern') {
    poly(layers.walls, quad('L', 0, W, 0, GROUND_H), { fill: T.ground });
    poly(layers.walls, quad('R', 0, D, 0, GROUND_H), { fill: shade(T.ground, -0.18) });
  }

  /* ---------- design details ---------- */
  if (design === 'courtyard') {
    const mid = Math.floor(cols / 2);
    slab(layers.details, 'L', -0.08, W + 0.08, 0, 0.6, 0.08, T.plinth);
    box(layers.details, W, W + 0.08, -0.08, D, 0, 0.6, T.plinth, { fl: shade(T.plinth, -0.05) });
    for (let i = 0; i < floorCount; i += 1) {
      const z0 = zAt(i);
      if (i === 0) {
        leftBays.forEach((uc, j) => {
          if (j !== mid) { windowOn(layers.details, 'L', uc, 1.15, 1.15, 1.45); sillAndLintel('L', uc, 1.15, 1.15, 1.45, T.sill); return; }
          poly(layers.details, quad('L', uc - 0.78, uc + 0.78, 0.44, 2.95), { fill: T.frame });
          poly(layers.details, quad('L', uc - 0.62, uc + 0.62, 0.44, 2.8), { fill: T.door });
          line(layers.details, on('L', uc, 0.44), on('L', uc, 2.8), { stroke: shade(T.door, -0.3), strokeWidth: 1.2 });
          [0.9, 1.7].forEach((z) => line(layers.details, on('L', uc - 0.5, z), on('L', uc + 0.5, z), { stroke: shade(T.door, -0.25), strokeWidth: 1 }));
          protrude('L', uc - 1.05, uc + 1.05, 1.1, (list) => {
            slab(list, 'L', uc - 1.05, uc + 1.05, 0, 0.22, 1.1, '#9EA3A8');
            slab(list, 'L', uc - 1.05, uc + 1.05, 0.22, 0.44, 0.55, '#AEB3B8');
            slab(list, 'L', uc - 1.0, uc + 1.0, 3.05, 3.2, 0.85, T.frame);
          });
        });
        rightBays.forEach((uc) => windowOn(layers.details, 'R', uc, 0.75, 1.5, 2.3));
      } else {
        leftBays.forEach((uc) => { windowOn(layers.details, 'L', uc, z0 + 0.8, 1.15, 1.55); sillAndLintel('L', uc, z0 + 0.8, 1.15, 1.55, T.sill); });
        rightBays.forEach((uc) => { windowOn(layers.details, 'R', uc, z0 + 0.5, 1.25, 2.0); balcony('R', uc, z0 + 0.3, 1.9, 0.75, 'iron'); });
      }
    }
  }

  if (design === 'brick') {
    const escStart = cols >= 4 ? 1 : 0;
    const eu0 = MARGIN + BAY * escStart + 0.15;
    const eu1 = MARGIN + BAY * (escStart + 2) - 0.15;
    for (let i = 0; i < floorCount; i += 1) {
      const z0 = zAt(i);
      if (i === 0) {
        const shopEnd = MARGIN + BAY * (cols - 1) - 0.15;
        poly(layers.details, quad('L', MARGIN - 0.1, shopEnd + 0.1, 0.25, 2.75), { fill: '#1d2328' });
        poly(layers.details, quad('L', MARGIN, shopEnd, 0.35, 2.65), { fill: T.shop });
        poly(layers.details, quad('L', MARGIN + 0.1, MARGIN + 0.9, 1.6, 2.55), { fill: '#ffffff', opacity: 0.12 });
        for (let u = MARGIN + BAY; u < shopEnd - 0.2; u += BAY) line(layers.details, on('L', u, 0.35), on('L', u, 2.65), { stroke: '#11161a', strokeWidth: 2 });
        // awning with the hostel name
        const a0 = MARGIN - 0.2;
        const a1 = shopEnd + 0.2;
        protrude('L', a0, a1, 1.3, (list) => {
          poly(list, [on('L', a0, 3.15, 0), on('L', a1, 3.15, 0), on('L', a1, 2.45, 1.3), on('L', a0, 2.45, 1.3)], { fill: shade(T.awning, 0.12) });
          poly(list, [on('L', a1, 3.15, 0), on('L', a1, 2.45, 1.3), on('L', a1, 1.9, 1.3)], { fill: shade(T.awning, -0.25) });
          poly(list, quad('L', a0, a1, 1.9, 2.45, 1.3), { fill: T.awning });
          // shrink the hostel name to fit the awning instead of cutting it
          const text = label.toUpperCase().slice(0, 28);
          const room = (a1 - a0 - 0.6) * K;
          const fontSize = clamp(room / (text.length * 0.72), 5, 10);
          const o = on('L', a0 + 0.3, 2.04, 1.3);
          list.push(<text key={key()} transform={`matrix(${COS} ${SIN} 0 1 ${o[0].toFixed(1)} ${o[1].toFixed(1)})`} fill="#ffffff" fontSize={fontSize.toFixed(1)} fontWeight="700" letterSpacing="0.6">{text}</text>);
        });
        const du = leftBays[cols - 1];
        poly(layers.details, quad('L', du - 0.72, du + 0.72, 0.3, 2.95), { fill: T.sill });
        poly(layers.details, quad('L', du - 0.55, du + 0.55, 0.3, 2.8), { fill: T.door });
        poly(layers.details, quad('L', du - 0.4, du + 0.4, 1.7, 2.6), { fill: `url(#${uid}-glassL)`, opacity: 0.8 });
        protrude('L', du - 0.9, du + 0.9, 0.8, (list) => slab(list, 'L', du - 0.9, du + 0.9, 0, 0.3, 0.8, '#A9A7A2'));
        rightBays.forEach((uc) => { windowOn(layers.details, 'R', uc, 1.2, 0.95, 1.5); sillAndLintel('R', uc, 1.2, 0.95, 1.5, T.sill, true); });
      } else {
        leftBays.forEach((uc) => { windowOn(layers.details, 'L', uc, z0 + 0.75, 0.95, 1.65); sillAndLintel('L', uc, z0 + 0.75, 0.95, 1.65, T.sill, true); });
        rightBays.forEach((uc) => { windowOn(layers.details, 'R', uc, z0 + 0.75, 0.95, 1.65); sillAndLintel('R', uc, z0 + 0.75, 0.95, 1.65, T.sill, true); });
        // fire escape landing, railing and zig-zag ladder to the floor below
        const zl = z0 - 0.05;
        const lower = i === 1 ? 1.4 : zAt(i - 1) - 0.05;
        const leftToRight = i % 2 === 0;
        protrude('L', eu0, eu1, 1.15, (list) => {
          const iron = { stroke: T.iron, strokeWidth: 1.2 };
          const sa = leftToRight ? eu0 + 0.3 : eu1 - 0.3;
          const sb = leftToRight ? eu1 - 1.1 : eu0 + 1.1;
          [0.35, 0.8].forEach((d) => line(list, on('L', sa, lower, d), on('L', sb, zl, d), { ...iron, strokeWidth: 1.6 }));
          for (let t = 0.1; t < 1; t += 0.1) {
            const u = sa + (sb - sa) * t;
            const z = lower + (zl - lower) * t;
            line(list, on('L', u, z, 0.35), on('L', u, z, 0.8), { ...iron, strokeWidth: 0.9 });
          }
          slab(list, 'L', eu0, eu1, zl - 0.12, zl, 1.15, T.iron);
          const top = zl + 0.95;
          for (let s = 0.15; s < 1.15; s += 0.25) line(list, on('L', eu1, zl, s), on('L', eu1, top, s), iron);
          for (let u = eu0 + 0.15; u < eu1; u += 0.25) line(list, on('L', u, zl, 1.15), on('L', u, top, 1.15), iron);
          line(list, on('L', eu0, top, 1.15), on('L', eu1, top, 1.15), { ...iron, strokeWidth: 2 });
          line(list, on('L', eu1, top, 0), on('L', eu1, top, 1.15), { ...iron, strokeWidth: 2 });
          line(list, on('L', eu0, top, 0), on('L', eu0, top, 1.15), { ...iron, strokeWidth: 2 });
        });
      }
    }
  }

  if (design === 'modern') {
    const wb = Math.floor(cols / 2);
    const bal = new Set([wb - 1, wb + 1].filter((j) => j >= 0 && j < cols));
    const w0 = MARGIN + BAY * wb + 0.1;
    const w1 = MARGIN + BAY * (wb + 1) - 0.1;
    const s0 = D - MARGIN - BAY + 0.1;
    if (floorCount > 1) {
      poly(layers.details, quad('L', w0, w1, GROUND_H, H), { fill: T.wood });
      poly(layers.details, quad('L', w0, w1, GROUND_H, H), { fill: `url(#${uid}-woodL)` });
      poly(layers.details, quad('R', s0, D - 0.1, GROUND_H, H), { fill: T.strip });
    }
    // ground floor: glass entrance, garage doors and columns holding the floors above
    windowOn(layers.details, 'L', leftBays[wb], 0.15, 1.7, 2.7, { frame: '#3a3d40' });
    rightBays.forEach((uc) => {
      poly(layers.details, quad('R', uc - 0.95, uc + 0.95, 0, 2.5), { fill: T.garage });
      for (let z = 0.3; z < 2.5; z += 0.3) line(layers.details, on('R', uc - 0.95, z), on('R', uc + 0.95, z), { stroke: shade(T.garage, -0.22), strokeWidth: 0.8 });
    });
    for (let j = 0; j <= cols; j += 1) {
      const u = j === 0 ? 0.25 : j === cols ? W - 0.25 : MARGIN + BAY * j;
      protrude('L', u - 0.22, u + 0.22, 0.3, (list) => box(list, u - 0.22, u + 0.22, D - 0.14, D + 0.3, 0, GROUND_H, T.column));
    }
    for (let j = 1; j <= rcols; j += 1) {
      const u = j === rcols ? D - 0.25 : MARGIN + BAY * j;
      protrude('R', u - 0.22, u + 0.22, 0.3, (list) => box(list, W - 0.14, W + 0.3, D - u - 0.22, D - u + 0.22, 0, GROUND_H, T.column));
    }
    slab(layers.details, 'L', -0.12, W + 0.12, GROUND_H - 0.18, GROUND_H + 0.06, 0.18, T.slab);
    box(layers.details, W, W + 0.18, -0.12, D, GROUND_H - 0.18, GROUND_H + 0.06, T.slab);
    for (let i = 1; i < floorCount; i += 1) {
      const z0 = zAt(i);
      leftBays.forEach((uc, j) => {
        if (j === wb) {
          windowOn(layers.details, 'L', uc - 0.2, z0 + 0.75, 1.15, 1.55);
          windowOn(layers.details, 'L', uc + 0.75, z0 + 1.35, 0.36, 0.5, { mullion: false });
          slab(layers.details, 'L', w0 - 0.05, w1 + 0.05, z0 - 0.07, z0 + 0.07, 0.1, T.slab);
        } else if (bal.has(j)) {
          windowOn(layers.details, 'L', uc, z0 + 0.3, 1.3, 2.3);
          balcony('L', uc, z0 + 0.1, 2.0, 0.85, 'glass');
        } else {
          windowOn(layers.details, 'L', uc - 0.25, z0 + 0.8, 1.15, 1.55);
          windowOn(layers.details, 'L', uc + 0.75, z0 + 1.4, 0.38, 0.45, { mullion: false });
        }
      });
      rightBays.forEach((uc, j) => {
        if (j === rcols - 1) windowOn(layers.details, 'R', uc, z0 + 0.7, 1.2, 1.7, { frame: '#24272a' });
        else windowOn(layers.details, 'R', uc, z0 + 0.8, 1.2, 1.55);
      });
    }
  }

  // light falls from the left: soft top-to-bottom shading and a bright front corner
  poly(layers.details, quad('L', 0, W, 0, H), { fill: `url(#${uid}-shade)` });
  poly(layers.details, quad('R', 0, D, 0, H), { fill: `url(#${uid}-shade)` });
  line(layers.details, on('L', W, 0), on('L', W, H), { stroke: '#ffffff', strokeOpacity: 0.35, strokeWidth: 1.2 });

  /* ---------- roof ---------- */
  const c = design === 'brick' ? 0.25 : 0.12;
  const rimTop = H + PARAPET + (design === 'brick' ? 0.15 : 0);
  box(layers.roof, -c, W + c, -c, D + c, H - (design === 'brick' ? 0.45 : 0.3), rimTop, T.cornice, { ft: T.roofRim });
  if (design === 'brick') {
    line(layers.roof, on('L', -c, H - 0.1, c), on('L', W + c, H - 0.1, c), { stroke: shade(T.cornice, -0.3), strokeWidth: 1.2 });
    line(layers.roof, on('R', -c, H - 0.1, c), on('R', D + c, H - 0.1, c), { stroke: shade(T.cornice, -0.35), strokeWidth: 1.2 });
  }
  const inset = 0.35;
  const roofInner = [];
  poly(roofInner, [P(inset, inset, H), P(W - inset, inset, H), P(W - inset, D - inset, H), P(inset, D - inset, H)], { fill: T.roof });
  poly(roofInner, [P(inset, inset, H), P(inset, D - inset, H), P(inset, D - inset, rimTop), P(inset, inset, rimTop)], { fill: shade(T.roofRim, -0.12) });
  poly(roofInner, [P(inset, inset, H), P(W - inset, inset, H), P(W - inset, inset, rimTop), P(inset, inset, rimTop)], { fill: shade(T.roofRim, -0.04) });
  layers.roof.push(<g key={key()} clipPath={`url(#${uid}-roofclip)`}>{roofInner}</g>);
  const roofClip = [P(inset, inset, rimTop), P(W - inset, inset, rimTop), P(W - inset, D - inset, rimTop), P(inset, D - inset, rimTop)];
  if (design === 'modern') {
    box(layers.roof, 0.8, 3.6, 0.8, 3.4, H, H + 2.3, T.stair);
  } else {
    box(layers.roof, 1.2, 2.2, 1.0, 1.8, H, H + 0.85, '#9aa0a5');
    box(layers.roof, 3.0, 4.2, 1.0, 1.9, H, H + 0.7, '#9aa0a5');
    if (design === 'brick') box(layers.roof, W - 3.2, W - 1.6, 1.0, 2.4, H, H + 1.6, '#5b4636');
  }

  /* ---------- trees ---------- */
  if (design === 'courtyard') {
    tree(-1.4, D + 0.9, 1.2);
    tree(W + 1.8, D * 0.3, 1.2);
    tree(W + 1.3, D + 1.7, 1.1);
  }
  if (design === 'modern') {
    tree(W + 1.4, D + 1.2, 0.7);
    tree(-1.0, D + 1.0, 0.65);
  }

  /* ---------- floor hover areas ---------- */
  const bands = Array.from({ length: floorCount }, (_, i) => {
    const z0 = zAt(i);
    const z1 = zTop(i);
    const l = quad('L', 0, W, z0, z1, 0.02);
    const r = quad('R', 0, D, z0, z1, 0.02);
    return { index: i, d: `M${pts(l)}Z M${pts(r)}Z`, cy: on('L', W, (z0 + z1) / 2)[1] };
  });

  protrusions.sort((a, b) => a.sortKey - b.sortKey);
  const padding = 14;
  const viewBox = {
    x: bounds.minX - padding, y: bounds.minY - padding,
    w: bounds.maxX - bounds.minX + padding * 2, h: bounds.maxY - bounds.minY + padding * 2,
  };
  const edges = { left: -D * COS * K, right: W * COS * K };
  return { T, layers, protrusions: protrusions.map((p) => p.el), bands, viewBox, roofClip, edges };
}

function SceneDefs({ uid, T, roofClip }) {
  const brick = (id, matrix) => (
    <pattern id={id} patternUnits="userSpaceOnUse" width={0.95 * K} height={0.64 * K} patternTransform={matrix}>
      <rect x="1" y="1" width={0.4 * K} height={0.3 * K} fill="#000" opacity="0.07" />
      <rect x={0.5 * K} y={0.34 * K} width={0.36 * K} height={0.28 * K} fill="#fff" opacity="0.05" />
      <path d={`M0 ${0.32 * K}H${0.95 * K}M0 ${0.64 * K}H${0.95 * K}M1 0V${0.32 * K}M${0.48 * K} ${0.32 * K}V${0.64 * K}`} stroke={T.mortar || '#ddd'} strokeWidth="1" opacity="0.5" />
    </pattern>
  );
  return (
    <defs>
      <linearGradient id={`${uid}-glassL`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={T.glassTop} /><stop offset="1" stopColor={T.glassBottom} /></linearGradient>
      <linearGradient id={`${uid}-glassR`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={shade(T.glassTop, -0.1)} /><stop offset="1" stopColor={shade(T.glassBottom, -0.15)} /></linearGradient>
      <linearGradient id={`${uid}-shade`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.1" /><stop offset="0.65" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.14" /></linearGradient>
      <radialGradient id={`${uid}-leaf`} cx="0.35" cy="0.3" r="0.75"><stop offset="0" stopColor="#A8DA70" /><stop offset="0.6" stopColor="#5FAE45" /><stop offset="1" stopColor="#367A33" /></radialGradient>
      <pattern id={`${uid}-tiles`} patternUnits="userSpaceOnUse" width={1.2 * K} height={1.2 * K} patternTransform={`matrix(${COS} ${SIN} ${-COS} ${SIN} 0 0)`}>
        <path d={`M0 0H${1.2 * K}M0 0V${1.2 * K}`} stroke={T.baseLine} strokeWidth="1.2" />
      </pattern>
      {brick(`${uid}-brickL`, `matrix(${COS} ${SIN} 0 1 0 0)`)}
      {brick(`${uid}-brickR`, `matrix(${COS} ${-SIN} 0 1 0 0)`)}
      <pattern id={`${uid}-woodL`} patternUnits="userSpaceOnUse" width={K * 4} height={0.22 * K} patternTransform={`matrix(${COS} ${SIN} 0 1 0 0)`}>
        <path d={`M0 ${0.22 * K - 0.5}H${K * 4}`} stroke={T.woodLine || '#000'} strokeWidth="1" opacity="0.55" />
      </pattern>
      <filter id={`${uid}-blur`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" /></filter>
      <clipPath id={`${uid}-roofclip`}><polygon points={pts(roofClip)} /></clipPath>
    </defs>
  );
}

function useSceneId() {
  return `hkb${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
}

// Small, non-interactive drawing used in the design picker.
function BuildingThumb({ design }) {
  const uid = useSceneId();
  const scene = useMemo(() => buildScene({ design, floorCount: 3, cols: 3, rcols: 2, label: 'Hostel', uid }), [design, uid]);
  const { viewBox: v } = scene;
  return (
    <svg className="hkb-elev-thumb" viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`} aria-hidden="true">
      <SceneDefs uid={uid} T={scene.T} roofClip={scene.roofClip} />
      {scene.layers.base}{scene.layers.walls}{scene.layers.details}{scene.protrusions}{scene.layers.roof}{scene.layers.front}
    </svg>
  );
}

export function ElevationDesignPicker({ design, onChange }) {
  const [open, setOpen] = useState(false);
  const selected = ELEVATION_DESIGNS.find((option) => option.id === design) || ELEVATION_DESIGNS[0];

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => { if (event.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <div className="hkb-elev-picker">
      <button className="hkb-elev-picker-trigger" type="button" aria-expanded={open} aria-label={`Building design: ${selected.name}. Change design`} onClick={() => setOpen((value) => !value)}>
        <BuildingThumb design={selected.id} />
        <span><small>Design</small><strong>{selected.name}</strong></span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      {open && (
        <div className="hkb-elev-picker-popover" role="dialog" aria-label="Choose building design">
          <header><strong>Choose a building design</strong><button type="button" aria-label="Close design choices" onClick={() => setOpen(false)}><X size={16} /></button></header>
          <div>
            {ELEVATION_DESIGNS.map((option) => (
              <button key={option.id} type="button" aria-pressed={selected.id === option.id} className={`hkb-elev-option${selected.id === option.id ? ' is-selected' : ''}`} onClick={() => { onChange(option.id); setOpen(false); }}>
                <BuildingThumb design={option.id} />
                <span><strong>{option.name}</strong><small>{option.description}</small></span>
                {selected.id === option.id && <Check size={17} aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCallout({ kind, label, value, detail, position }) {
  const Icon = kind === 'dues' ? IndianRupee : BedDouble;
  return (
    <aside className={`hkb-elev-callout ${kind}`} style={position || undefined} aria-live="polite">
      <span className="hkb-elev-callout-icon"><Icon size={17} /></span>
      <small>{label}</small>
      <strong>{value}</strong>
      <em>{detail}</em>
    </aside>
  );
}

export default function HostelElevation({ hostel, floors, rooms, roomBeds, admissions, design, selectedFloorKey, onDesignChange, onFloorSelect }) {
  const [previewFloorId, setPreviewFloorId] = useState('');
  const [svgBox, setSvgBox] = useState(null);
  const stageRef = useRef(null);
  const svgRef = useRef(null);
  const uid = useSceneId();
  const selectedDesign = THEMES[design] ? design : 'courtyard';

  const floorKey = (floor) => `${floor.floorNumber}-${floor.floorName}`;
  const orderedFloors = useMemo(() => [...floors].sort((a, b) => Number(a.floorNumber) - Number(b.floorNumber)), [floors]);
  const roomsPerFloor = useMemo(() => orderedFloors.map((floor) => rooms.filter((room) => room.floorNumber === floor.floorNumber && room.floorName === floor.floorName).length), [orderedFloors, rooms]);
  const maxRooms = Math.max(0, ...roomsPerFloor);
  const cols = clamp(maxRooms || 3, 3, selectedDesign === 'brick' ? 5 : 6);
  const rcols = clamp(Math.round(cols * 0.6), 2, 4);
  const hasFloors = orderedFloors.length > 0;
  const floorCount = hasFloors ? orderedFloors.length : 3;
  const scene = useMemo(
    () => buildScene({ design: selectedDesign, floorCount, cols, rcols, label: hostel.hostelName || 'Hostel', uid }),
    [selectedDesign, floorCount, cols, rcols, hostel.hostelName, uid],
  );

  const activeFloor = orderedFloors.find((floor) => floorKey(floor) === previewFloorId)
    || orderedFloors.find((floor) => floorKey(floor) === selectedFloorKey)
    || null;
  const activeIndex = activeFloor ? orderedFloors.indexOf(activeFloor) : -1;
  const activeRooms = rooms.filter((room) => room.floorNumber === activeFloor?.floorNumber && room.floorName === activeFloor?.floorName);
  const activeBeds = activeRooms.flatMap((room) => roomBeds[room.roomId] || []);
  const bedIds = new Set(activeBeds.map((bed) => String(bed.bedId)));
  const dues = admissions.reduce((total, admission) => total + (bedIds.has(String(admission.bedId)) && ['ACTIVE', 'VACATING'].includes(admission.status) ? Number(admission.outstandingDue || 0) : 0), 0);
  const available = activeBeds.filter((bed) => bed.status === 'AVAILABLE').length;

  // Keep the callouts level with the floor being looked at.
  useLayoutEffect(() => {
    const measure = () => {
      if (!stageRef.current || !svgRef.current) return;
      const stage = stageRef.current.getBoundingClientRect();
      const svg = svgRef.current.getBoundingClientRect();
      setSvgBox({ top: svg.top - stage.top, left: svg.left - stage.left, width: svg.width, height: svg.height, stageWidth: stage.width });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (stageRef.current) observer.observe(stageRef.current);
    return () => observer.disconnect();
  }, [scene]);

  const { viewBox: v } = scene;
  const activeBand = activeIndex >= 0 ? scene.bands[activeIndex] : null;
  // Map drawing coordinates to stage pixels (the SVG keeps its aspect ratio and is centred).
  let duesPos = null;
  let freePos = null;
  if (activeBand && svgBox) {
    const s = Math.min(svgBox.width / v.w, svgBox.height / v.h);
    const ox = svgBox.left + (svgBox.width - v.w * s) / 2;
    const oy = svgBox.top + (svgBox.height - v.h * s) / 2;
    const top = oy + (activeBand.cy - v.y) * s;
    const gap = 44;
    const cardWidth = svgBox.stageWidth < 1100 ? 176 : 200;
    const leftEdge = ox + (scene.edges.left - v.x) * s;
    const rightEdge = ox + (scene.edges.right - v.x) * s;
    duesPos = { top, left: Math.max(6, leftEdge - gap - cardWidth) };
    freePos = { top, left: Math.min(svgBox.stageWidth - cardWidth - 6, rightEdge + gap) };
  }

  const selectFloor = (floor) => { setPreviewFloorId(floorKey(floor)); onFloorSelect(floor); };

  return (
    <section className="hkb-elev">
      <header className="hkb-elev-header">
        <div>
          <span className="hkb-elev-kicker">BUILDING VIEW</span>
          <h2>{hostel.hostelName}</h2>
          <p>{hasFloors ? 'Hover a floor to see its dues and free beds. Click it to open the floor plan.' : 'Add rooms to see this hostel’s floors here.'}</p>
        </div>
        <div className="hkb-elev-actions">
          <span className="hkb-elev-count"><Building2 size={15} aria-hidden="true" />{orderedFloors.length} {orderedFloors.length === 1 ? 'floor' : 'floors'}</span>
          <ElevationDesignPicker design={selectedDesign} onChange={onDesignChange} />
        </div>
      </header>
      <div className={`hkb-elev-stage${activeFloor ? ' has-active' : ''}`} ref={stageRef}>
        <div className="hkb-elev-chip" aria-live="polite"><small>FLOOR</small><strong>{activeFloor?.floorName || (hasFloors ? 'Hover or select a floor' : 'No floors yet')}</strong></div>
        <svg ref={svgRef} className="hkb-elev-svg" viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`} role="group" aria-label={`${hostel.hostelName}: building with ${orderedFloors.length} floors`}>
          <SceneDefs uid={uid} T={scene.T} roofClip={scene.roofClip} />
          {scene.layers.base}
          {scene.layers.walls}
          {scene.layers.details}
          {scene.protrusions}
          {scene.layers.roof}
          {scene.layers.front}
          {hasFloors && scene.bands.map((band) => {
            const floor = orderedFloors[band.index];
            const active = band.index === activeIndex;
            return (
              <g
                key={floorKey(floor)}
                className={`hkb-elev-band${active ? ' is-active' : ''}`}
                role="button"
                tabIndex="0"
                aria-label={`${floor.floorName}: open floor plan`}
                onMouseEnter={() => setPreviewFloorId(floorKey(floor))}
                onMouseLeave={() => setPreviewFloorId('')}
                onFocus={() => setPreviewFloorId(floorKey(floor))}
                onBlur={() => setPreviewFloorId('')}
                onClick={() => selectFloor(floor)}
                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectFloor(floor); } }}
              >
                <path d={band.d} />
              </g>
            );
          })}
        </svg>
        <div className="hkb-elev-callouts">
          <MetricCallout kind="dues" label="PAYMENT DUES" value={`₹${dues.toLocaleString('en-IN')}`} detail={activeFloor ? `${activeFloor.floorName} outstanding` : 'Select a floor'} position={duesPos} />
          <MetricCallout kind="vacancies" label="FREE BEDS" value={`${available} ${available === 1 ? 'bed' : 'beds'}`} detail={activeFloor ? `${activeFloor.floorName} available` : 'Select a floor'} position={freePos} />
        </div>
      </div>
    </section>
  );
}
