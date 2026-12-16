import { ChevronRight } from 'lucide-react';

export default function Breadcrumbs({ hostel, floor, room, bed, onDashboard, onHostel, onFloor, onRoom }) {
  return (
    <div className="breadcrumbs">
      <button onClick={onDashboard}>My hostels</button>
      <ChevronRight size={14} />
      {hostel && (
        <>
          <button onClick={onHostel}>{hostel.name}</button>
          <ChevronRight size={14} />
        </>
      )}
      {floor && (
        <>
          <button onClick={onFloor}>{floor.name}</button>
          {room && (
            <>
              <ChevronRight size={14} />
              <button onClick={onRoom}>Room {room.number}</button>
            </>
          )}
          {bed && (
            <>
              <ChevronRight size={14} />
              <span>Bed {bed.id}</span>
            </>
          )}
        </>
      )}
    </div>
  );
}

