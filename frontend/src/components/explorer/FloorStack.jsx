import { useState } from 'react';
import { BedDouble, CircleDollarSign } from 'lucide-react';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

function getFloorStats(floor) {
  const beds = floor.rooms.flatMap((room) => room.beds);
  return {
    dues: beds.reduce((sum, bed) => sum + Number(bed.tenant?.dues || 0), 0),
    vacancies: beds.filter((bed) => bed.status === 'available').length,
    rooms: floor.rooms.length,
  };
}

export default function FloorStack({ floors, selectedIndex, onSelect }) {
  const [previewIndex, setPreviewIndex] = useState(selectedIndex);
  const activeIndex = previewIndex ?? selectedIndex;
  const activeFloor = floors[activeIndex];
  const stats = activeFloor ? getFloorStats(activeFloor) : { dues: 0, vacancies: 0, rooms: 0 };

  return (
    <section className="floor-stack-panel" aria-label="Interactive 3D floor model">
      <div className="floor-stack-heading">
        <div>
          <span className="section-kicker">3D HOSTEL MODEL</span>
          <h2>Explore each floor</h2>
        </div>
        <span className="model-hint">Hover or focus a floor for its details</span>
      </div>

      <div className="floor-model-layout">
        <aside className="floor-callout floor-callout-dues" aria-live="polite" key={`dues-${activeIndex}`}>
          <span className="floor-callout-icon"><CircleDollarSign size={16} /></span>
          <span className="floor-callout-label">PAYMENT DUES</span>
          <strong>{money(stats.dues)}</strong>
          <small>{activeFloor?.shortName} floor outstanding</small>
        </aside>

        <div className="floor-model-stack" role="group" aria-label="Choose a floor">
          {floors.map((floor, index) => {
            const floorStats = getFloorStats(floor);
            const selected = selectedIndex === index;
            const active = activeIndex === index;
            return (
              <button
                key={floor.id}
                className={`floor-model ${selected ? 'selected' : ''} ${active ? 'previewing' : ''}`}
                style={{ '--layer': `${(floors.length - index - 1) * 4}px` }}
                type="button"
                aria-pressed={selected}
                aria-label={`${floor.name}, ${floorStats.rooms} rooms, ${money(floorStats.dues)} dues, ${floorStats.vacancies} available beds`}
                onClick={() => { setPreviewIndex(index); onSelect(index); }}
                onMouseEnter={() => setPreviewIndex(index)}
                onMouseLeave={() => setPreviewIndex(selectedIndex)}
                onFocus={() => setPreviewIndex(index)}
                onBlur={() => setPreviewIndex(selectedIndex)}
              >
                <span className="floor-model-face">
                  <span className="floor-model-info">
                    <span className="floor-model-number">{String(index + 1).padStart(2, '0')}</span>
                    <span className="floor-model-name">{floor.shortName}<small>FLOOR</small></span>
                  </span>
                  <span className="floor-model-rooms" aria-hidden="true">
                    {floor.rooms.slice(0, 6).map((room) => (
                      <i key={room.id} className={room.beds.some((bed) => bed.tenant?.dues > 0) ? 'has-dues' : ''} />
                    ))}
                    {!floor.rooms.length && <i className="empty-room" />}
                  </span>
                  <span className="floor-model-count"><BedDouble size={13} />{floorStats.vacancies} free</span>
                </span>
              </button>
            );
          })}
        </div>

        <aside className="floor-callout floor-callout-vacancies" aria-live="polite" key={`vacancies-${activeIndex}`}>
          <span className="floor-callout-icon vacancy-icon"><BedDouble size={16} /></span>
          <span className="floor-callout-label">VACANCIES</span>
          <strong>{stats.vacancies}<small> beds</small></strong>
          <small>{activeFloor?.shortName} floor available</small>
        </aside>
      </div>
    </section>
  );
}
