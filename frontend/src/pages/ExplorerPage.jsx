import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ArrowLeft, ArrowRight, BedDouble, Building2, Sparkles } from 'lucide-react';
import Topbar from '../components/layout/Topbar';
import Breadcrumbs from '../components/layout/Breadcrumbs';
import FloorPlan from '../components/explorer/FloorPlan';
import BedLayout from '../components/explorer/BedLayout';
import BedPanel from '../components/explorer/BedPanel';
import { hostelService } from '../services/api';

export default function ExplorerPage({ hostel, onDashboard, onHostels, onOpenMenu, onDataChanged, owner }) {
  const [floorIndex, setFloorIndex] = useState(0);
  const [room, setRoom] = useState(null);
  const [bed, setBed] = useState(null);

  const floor = hostel.floors[floorIndex] || hostel.floors[0];
  const rooms = floor?.rooms || [];
  const floorBeds = rooms.flatMap((r) => r.beds);
  const occupied = floorBeds.filter((b) => ['occupied', 'vacating', 'overdue'].includes(b.status)).length;
  const availableBeds = floorBeds.filter((b) => b.status === 'available').length;
  const occupancyPercentage = floorBeds.length > 0 ? Math.round((occupied / floorBeds.length) * 100) : 0;

  const handleFloor = (index) => {
    setFloorIndex(index);
    setRoom(null);
    setBed(null);
  };

  const handleBack = () => {
    if (bed) {
      setBed(null);
    } else if (room) {
      setRoom(null);
    } else {
      onHostels();
    }
  };

  return (
    <div className="page">
      <Topbar
        title={room ? `Room ${room.number}` : hostel.name}
        onBack={handleBack}
        onOpenMenu={onOpenMenu}
        owner={owner}
      />
      <main className="content explorer-content">
        <Breadcrumbs
          hostel={hostel}
          floor={floor}
          room={room}
          bed={bed}
          onDashboard={onDashboard}
          onHostel={onHostels}
          onFloor={() => { setRoom(null); setBed(null); }}
          onRoom={() => setBed(null)}
        />

        <div className="explorer-heading">
          <div>
            <h1>{room ? `Room ${room.number}` : hostel.name}</h1>
          </div>
          {!room && (
            <div className="floor-switcher">
              <button
                disabled={floorIndex === 0}
                onClick={() => handleFloor(floorIndex - 1)}
                type="button"
                aria-label="Previous floor"
              >
                <ArrowLeft size={16} />
              </button>
              <div>
                <span>FLOOR</span>
                <strong>{floor?.shortName}</strong>
              </div>
              <button
                disabled={floorIndex === hostel.floors.length - 1}
                onClick={() => handleFloor(floorIndex + 1)}
                type="button"
                aria-label="Next floor"
              >
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>

        {!room ? (
          <>
            <div className="floor-tabs">
              {hostel.floors.map((item, index) => (
                <button
                  key={item.id}
                  className={index === floorIndex ? 'active' : ''}
                  onClick={() => handleFloor(index)}
                  type="button"
                >
                  <span>{String(index).padStart(2, '0')}</span>
                  {item.shortName} Floor
                </button>
              ))}
            </div>

            <div className="floor-summary">
              <div>
                <Building2 size={18} />
                <span>
                  Rooms<strong>{rooms.length || '—'}</strong>
                </span>
              </div>
              <div>
                <BedDouble size={18} />
                <span>
                  Occupied beds<strong>{occupied}</strong>
                </span>
              </div>
              <div>
                <Sparkles size={18} />
                <span>
                  Available beds<strong>{availableBeds}</strong>
                </span>
              </div>
              <div className="summary-progress">
                <span>Floor occupancy</span>
                <strong>{occupancyPercentage}%</strong>
                <div className="progress">
                  <span style={{ width: `${occupancyPercentage}%` }} />
                </div>
              </div>
            </div>

            {rooms.length ? (
              <FloorPlan floor={floor} selectedRoom={room} onRoom={setRoom} />
            ) : (
              <div className="empty-floor">
                <Building2 size={28} />
                <h2>No rooms on this floor</h2>
                <p>Room details will appear here when they are added to this floor.</p>
              </div>
            )}
          </>
        ) : (
          <>
            <button className="room-back-link" onClick={() => setRoom(null)} type="button">
              <ArrowLeft size={16} /> Back to {floor.name}
            </button>
            <BedLayout room={room} onBed={setBed} />
          </>
        )}

      </main>

      {/* Bed drawer when a bed is selected */}
      <AnimatePresence>
      {bed && (
        <BedPanel
          key={`${hostel.id}-${room?.id}-${bed.id}`}
          hostel={hostel}
          floor={floor}
          room={room}
          bed={bed}
          onDataChanged={onDataChanged}
          onClose={() => setBed(null)}
          onRemoveTenant={async (selectedBed) => {
            await hostelService.checkoutTenant(hostel.id, selectedBed.tenant.admissionId, selectedBed.tenant.hostellerId);
            await onDataChanged?.();
            setBed(null);
            setRoom(null);
          }}
        />
      )}
      </AnimatePresence>
    </div>
  );
}
