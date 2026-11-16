import { useEffect, useMemo, useState } from 'react';
import { BedDouble, Building2, Check, ChevronDown, CircleDollarSign, X } from 'lucide-react';
import './HostelElevation.css';

export const ELEVATION_DESIGNS = [
  { id: 'courtyard', name: 'Warm courtyard', description: 'Golden stucco, roof terrace, and trees' },
  { id: 'brick', name: 'Brick walk-up', description: 'Classic brickwork with fire escape' },
  { id: 'modern', name: 'Modern residence', description: 'Cream stone, wood panels, and balconies' },
];

const palettes = {
  courtyard: { left: '#d5c4a2', right: '#bca984', roof: '#414548', trim: '#8d8069', glass: '#c2d2d3', frame: '#363d41', base: '#918f89' },
  brick: { left: '#94665c', right: '#7d5149', roof: '#393c3f', trim: '#a28d79', glass: '#c4d1d2', frame: '#30373a', base: '#86827b' },
  modern: { left: '#d5d1c8', right: '#bfc0bc', roof: '#3d4246', trim: '#817b70', glass: '#c5d3d4', frame: '#343a3e', base: '#8b8c88' },
};

const interpolate = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const points = (values) => values.map(({ x, y }) => `${x},${y}`).join(' ');

function MetricCallout({ kind, label, value, detail, offset }) {
  const Icon = kind === 'dues' ? CircleDollarSign : BedDouble;
  return (
    <aside className={`elevation-callout ${kind}`} style={{ '--floor-offset': `${offset}px` }} aria-live="polite">
      <span className="elevation-callout-icon"><Icon size={17} /></span>
      <small>{label}</small>
      <strong>{value}</strong>
      <em>{detail}</em>
    </aside>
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

  return <div className="elevation-picker">
    <button className="elevation-picker-trigger" type="button" aria-label={`Select elevation: ${selected.name}`} title={`Select elevation: ${selected.name}`} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
      <Building2 size={18} aria-hidden="true" /><ChevronDown size={13} aria-hidden="true" />
    </button>
    {open && <div className="elevation-picker-popover" role="dialog" aria-label="Choose building elevation">
      <header><strong>Choose an elevation</strong><button type="button" aria-label="Close elevation choices" onClick={() => setOpen(false)}><X size={15} /></button></header>
      <div>{ELEVATION_DESIGNS.map((option) => <button key={option.id} type="button" aria-pressed={selected.id === option.id} className={`elevation-design-option${selected.id === option.id ? ' selected' : ''}`} onClick={() => { onChange(option.id); setOpen(false); }}>
        <span className={`elevation-design-art art-${option.id}`} aria-hidden="true"><i /><b /><em /></span>
        <span><strong>{option.name}</strong><small>{option.description}</small></span>
        {selected.id === option.id && <Check size={16} aria-hidden="true" />}
      </button>)}</div>
    </div>}
  </div>;
}

export default function HostelElevation({ hostel, floors, rooms, roomBeds, admissions, design, selectedFloorKey, onDesignChange, onFloorSelect }) {
  const [previewFloorId, setPreviewFloorId] = useState('');
  const selectedDesign = ELEVATION_DESIGNS.some((option) => option.id === design) ? design : 'courtyard';
  const palette = palettes[selectedDesign];
  const orderedFloors = useMemo(() => [...floors].sort((a, b) => Number(a.floorNumber) - Number(b.floorNumber)), [floors]);
  const floorKey = (floor) => `${floor.floorNumber}-${floor.floorName}`;
  const activeFloor = orderedFloors.find((floor) => floorKey(floor) === previewFloorId)
    || orderedFloors.find((floor) => floorKey(floor) === selectedFloorKey)
    || null;
  const activeRooms = rooms.filter((room) => room.floorNumber === activeFloor?.floorNumber && room.floorName === activeFloor?.floorName);
  const activeBeds = activeRooms.flatMap((room) => roomBeds[room.roomId] || []);
  const bedIds = new Set(activeBeds.map((bed) => String(bed.bedId)));
  const dues = admissions.reduce((total, admission) => total + (bedIds.has(String(admission.bedId)) && ['ACTIVE', 'VACATING'].includes(admission.status) ? Number(admission.outstandingDue || 0) : 0), 0);
  const available = activeBeds.filter((bed) => bed.status === 'AVAILABLE').length;
  const floorCount = Math.max(orderedFloors.length, 1);
  const baseY = 352;
  const wallHeight = Math.min(218, 215 / floorCount);
  const buildingHeight = wallHeight * floorCount;
  const topLeft = { x: 142, y: baseY - buildingHeight };
  const topFront = { x: 354, y: baseY - buildingHeight + 76 };
  const topRight = { x: 523, y: baseY - buildingHeight - 7 };
  const bottomLeft = { x: 142, y: baseY };
  const bottomFront = { x: 354, y: baseY + 76 };
  const bottomRight = { x: 523, y: baseY - 7 };
  const roofBack = { x: 328, y: Math.max(24, baseY - buildingHeight - 50) };
  const roofPoints = [roofBack, topRight, topFront, topLeft];
  const visualFloors = [...orderedFloors].reverse();
  const activeVisualIndex = Math.max(0, visualFloors.findIndex((floor) => floorKey(floor) === floorKey(activeFloor || {})));
  const floorOffset = activeFloor ? ((activeVisualIndex + 0.5) / floorCount - 0.5) * 190 : 0;

  const handleFloorKey = (event, floor) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setPreviewFloorId(floorKey(floor));
      onFloorSelect(floor);
    }
  };

  return (
    <section className="hostel-elevation-panel">
      <header className="elevation-header">
        <div><span className="section-kicker">HOSTEL ELEVATION</span><h2>{hostel.hostelName}</h2><p>Choose a façade, then hover a floor to see its dues and vacancies.</p></div>
        <div className="elevation-header-actions"><ElevationDesignPicker design={selectedDesign} onChange={onDesignChange} /><span className="elevation-floor-count"><Building2 size={15} />{orderedFloors.length} {orderedFloors.length === 1 ? 'floor' : 'floors'}</span></div>
      </header>
      <div className={`elevation-stage elevation-${selectedDesign}${previewFloorId ? ' metrics-visible' : ''}`}>
        <div className="elevation-left-rail">
          <MetricCallout kind="dues" label="PAYMENT DUES" value={`₹${dues.toLocaleString('en-IN')}`} detail={`${activeFloor?.floorName || 'Selected floor'} outstanding`} offset={floorOffset} />
        </div>
        <div className="elevation-building-wrap">
          <div className="elevation-floor-chip" aria-live="polite"><small>FLOOR</small><strong>{activeFloor?.floorName || 'Hover or select a floor'}</strong></div>
          <svg className="elevation-building" viewBox="0 0 680 455" role="img" aria-label={`${hostel.hostelName}, isometric building elevation with ${orderedFloors.length} floors`}>
            <defs>
              <linearGradient id={`wall-left-${selectedDesign}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={palette.left} /><stop offset="1" stopColor={palette.trim} stopOpacity=".18" /></linearGradient>
              <linearGradient id={`wall-right-${selectedDesign}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={palette.right} /><stop offset="1" stopColor="#343638" stopOpacity=".14" /></linearGradient>
              <linearGradient id={`window-${selectedDesign}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e4ecea" /><stop offset=".42" stopColor={palette.glass} /><stop offset="1" stopColor="#73858a" /></linearGradient>
              <linearGradient id={`roof-${selectedDesign}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#585b5e" /><stop offset="1" stopColor={palette.roof} /></linearGradient>
              <filter id={`shadow-${selectedDesign}`} x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="1" dy="11" stdDeviation="11" floodColor="#282629" floodOpacity=".22" /></filter>
              <filter id={`ground-shadow-${selectedDesign}`} x="-30%" y="-70%" width="160%" height="240%"><feGaussianBlur stdDeviation="9" /></filter>
              <clipPath id={`facade-left-${selectedDesign}`} clipPathUnits="userSpaceOnUse"><polygon points={points([topLeft, topFront, bottomFront, bottomLeft])} /></clipPath>
              <clipPath id={`facade-right-${selectedDesign}`} clipPathUnits="userSpaceOnUse"><polygon points={points([topFront, topRight, bottomRight, bottomFront])} /></clipPath>
            </defs>
            <ellipse cx="340" cy="403" rx="230" ry="22" fill="#33373b" opacity=".13" filter={`url(#ground-shadow-${selectedDesign})`} />
            <polygon points="88,360 355,429 592,333 338,268" fill={palette.base} opacity=".28" />
            <g filter={`url(#shadow-${selectedDesign})`}>
              <polygon points={points([topLeft, topFront, bottomFront, bottomLeft])} fill={`url(#wall-left-${selectedDesign})`} stroke="#615a50" strokeOpacity=".55" strokeWidth=".75" />
              <polygon points={points([topFront, topRight, bottomRight, bottomFront])} fill={`url(#wall-right-${selectedDesign})`} stroke="#555653" strokeOpacity=".58" strokeWidth=".75" />
              {selectedDesign === 'modern' && <>
                <polygon points={points([{ x: 258, y: topLeft.y + 7 }, { x: 353, y: topFront.y + 7 }, { x: 353, y: bottomFront.y - 4 }, { x: 258, y: bottomLeft.y - 4 }])} fill="#765b47" opacity=".62" />
                <polygon points={points([{ x: 416, y: topFront.y + 6 }, { x: 481, y: topRight.y + 6 }, { x: 481, y: bottomRight.y - 5 }, { x: 416, y: bottomFront.y - 5 }])} fill="#4b5053" opacity=".52" />
              </>}
              {visualFloors.map((floor, visualIndex) => {
                const index = visualIndex;
                const v0 = index / floorCount;
                const v1 = (index + 1) / floorCount;
                const yOffset0 = buildingHeight * v0;
                const yOffset1 = buildingHeight * v1;
                const active = floorKey(activeFloor || {}) === floorKey(floor);
                const leftTopLeft = { x: topLeft.x, y: topLeft.y + yOffset0 };
                const leftTopFront = { x: topFront.x, y: topFront.y + yOffset0 };
                const rightTopLeft = { x: topFront.x, y: topFront.y + yOffset0 };
                const rightTopRight = { x: topRight.x, y: topRight.y + yOffset0 };
                const leftBandPoints = [leftTopLeft, leftTopFront, { x: topFront.x, y: topFront.y + yOffset1 }, { x: topLeft.x, y: topLeft.y + yOffset1 }];
                const rightBandPoints = [rightTopLeft, rightTopRight, { x: topRight.x, y: topRight.y + yOffset1 }, { x: topFront.x, y: topFront.y + yOffset1 }];
                const vCenter = (v0 + v1) / 2;
                const leftWins = [0.12, 0.42, 0.72].map((u, windowIndex) => {
                  const x0 = topLeft.x + (topFront.x - topLeft.x) * u;
                  const y0 = topLeft.y + (topFront.y - topLeft.y) * u + buildingHeight * vCenter - wallHeight * 0.25;
                  const width = 28 + (windowIndex === 1 ? 7 : 0);
                  const height = Math.max(12, Math.min(23, wallHeight * 0.38));
                  const framePoints = `${x0 - 1},${y0 - 1} ${x0 + width + 1},${y0 + 7} ${x0 + width + 1},${y0 + 9 + height} ${x0 - 1},${y0 + height + 1}`;
                  const glassPoints = `${x0 + 2},${y0 + 2} ${x0 + width - 2},${y0 + 8} ${x0 + width - 2},${y0 + height - 1} ${x0 + 2},${y0 + height - 1}`;
                  return <g key={`lw-${floor.floorNumber}-${windowIndex}`}>
                    <polygon points={framePoints} fill="#252a2d" opacity=".2" transform="translate(1 2)" />
                    <polygon points={framePoints} fill={palette.frame} />
                    <polygon points={glassPoints} fill={`url(#window-${selectedDesign})`} stroke="#e2e5e2" strokeOpacity=".55" strokeWidth=".6" />
                    <path d={`M${x0 + width / 2},${y0 + 3}L${x0 + width / 2},${y0 + height}`} stroke={palette.frame} strokeWidth="1.1" />
                    <path d={`M${x0 + 3},${y0 + height * .52}L${x0 + width - 3},${y0 + height * .52 + 2}`} stroke={palette.frame} strokeWidth=".8" />
                  </g>;
                });
                const rightWins = [0.2, 0.57].map((u, windowIndex) => {
                  const x0 = topFront.x + (topRight.x - topFront.x) * u;
                  const y0 = topFront.y + (topRight.y - topFront.y) * u + buildingHeight * vCenter - wallHeight * 0.25;
                  const width = 30;
                  const height = Math.max(12, Math.min(22, wallHeight * 0.38));
                  const framePoints = `${x0 - 1},${y0 - 1} ${x0 + width + 1},${y0 - 11} ${x0 + width + 1},${y0 - 9 + height} ${x0 - 1},${y0 + height + 1}`;
                  const glassPoints = `${x0 + 2},${y0 + 2} ${x0 + width - 2},${y0 - 8} ${x0 + width - 2},${y0 + height - 1} ${x0 + 2},${y0 + height - 1}`;
                  return <g key={`rw-${floor.floorNumber}-${windowIndex}`}>
                    <polygon points={framePoints} fill="#252a2d" opacity=".2" transform="translate(1 2)" />
                    <polygon points={framePoints} fill={palette.frame} />
                    <polygon points={glassPoints} fill={`url(#window-${selectedDesign})`} stroke="#e2e5e2" strokeOpacity=".55" strokeWidth=".6" />
                    <path d={`M${x0 + width / 2},${y0 - 3}L${x0 + width / 2},${y0 + height}`} stroke={palette.frame} strokeWidth="1.1" />
                    <path d={`M${x0 + 3},${y0 + height * .52}L${x0 + width - 3},${y0 + height * .52 - 2}`} stroke={palette.frame} strokeWidth=".8" />
                  </g>;
                });
                return <g key={floorKey(floor)} className={`elevation-floor-band${active ? ' active' : ''}`} role="button" tabIndex="0" aria-label={`${floor.floorName}: click to open this floor plan; hover for dues and vacancies`} onMouseEnter={() => setPreviewFloorId(floorKey(floor))} onMouseLeave={() => setPreviewFloorId('')} onFocus={() => setPreviewFloorId(floorKey(floor))} onBlur={() => setPreviewFloorId('')} onClick={() => { setPreviewFloorId(floorKey(floor)); onFloorSelect(floor); }} onKeyDown={(event) => handleFloorKey(event, floor)}>
                  <g clipPath={`url(#facade-left-${selectedDesign})`}>
                    <polygon className="elevation-floor-hit" points={points(leftBandPoints)} />
                    <path d={`M${topLeft.x} ${topLeft.y + yOffset1}L${topFront.x} ${topFront.y + yOffset1}`} fill="none" stroke={active ? '#9c8567' : '#655f56'} strokeOpacity={active ? '.78' : '.48'} strokeWidth={active ? 1.5 : .7} />
                    {leftWins}
                  </g>
                  <g clipPath={`url(#facade-right-${selectedDesign})`}>
                    <polygon className="elevation-floor-hit" points={points(rightBandPoints)} />
                    <path d={`M${topFront.x} ${topFront.y + yOffset1}L${topRight.x} ${topRight.y + yOffset1}`} fill="none" stroke={active ? '#9c8567' : '#655f56'} strokeOpacity={active ? '.78' : '.48'} strokeWidth={active ? 1.5 : .7} />
                    {rightWins}
                  </g>
                </g>;
              })}
              <polygon points={points([roofPoints[1], roofPoints[2], { x: roofPoints[2].x, y: roofPoints[2].y + 8 }, { x: roofPoints[1].x, y: roofPoints[1].y + 8 }])} fill="#303437" />
              <polygon points={points([roofPoints[2], roofPoints[3], { x: roofPoints[3].x, y: roofPoints[3].y + 8 }, { x: roofPoints[2].x, y: roofPoints[2].y + 8 }])} fill="#363a3c" />
              <polygon points={points(roofPoints)} fill={`url(#roof-${selectedDesign})`} stroke="#303437" strokeWidth="1" />
            </g>
          </svg>
        </div>
        <MetricCallout kind="vacancies" label="VACANCIES" value={`${available} beds`} detail={`${activeFloor?.floorName || 'Selected floor'} available`} offset={floorOffset} />
      </div>
    </section>
  );
}
