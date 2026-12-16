import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export default function FloorPlan({ floor, selectedRoom, onRoom }) {
  const [hoveredRoom, setHoveredRoom] = useState(null);
  const reduceMotion = useReducedMotion();
  const hoveredDue = hoveredRoom?.beds.reduce((sum, bed) => sum + Number(bed.tenant?.dues || 0), 0) || 0;
  const hoveredFree = hoveredRoom?.beds.filter((bed) => bed.status === 'available').length || 0;

  return (
    <div className="floor-plan">
      <div className="plan-header">
        <div>
          <span className="section-kicker">FLOOR PLAN</span>
          <h2>{floor.name}</h2>
        </div>
      </div>
      <div className="plan-canvas">
        <div className="corridor">
          <span>CENTRAL CORRIDOR</span>
        </div>
        <div className="plan-label washroom left">WASHROOM</div>
        <div className="plan-label washroom right">WASHROOM</div>
        <div className="plan-label stairs">STAIRS</div>
        {floor.rooms.map((room) => {
          const roomDue = room.beds.some((bed) => bed.tenant?.dues > 0);
          const occupiedCount = room.beds.filter((b) => !['available', 'maintenance'].includes(b.status)).length;
          const dueTotal = room.beds.reduce((sum, bed) => sum + Number(bed.tenant?.dues || 0), 0);
          const isSelected = selectedRoom?.id === room.id;

          return (
            <motion.button
              key={room.id}
              className={`plan-room ${isSelected ? 'selected' : ''} ${roomDue ? 'payment-due' : ''}`}
              aria-label={`Room ${room.number}: ${occupiedCount} occupied, ${room.beds.length - occupiedCount} free, ${dueTotal ? `₹${dueTotal.toLocaleString('en-IN')} due` : 'no dues'}`}
              style={{
                left: `${room.x}%`,
                top: `${room.y}%`,
                width: `${room.w}%`,
                height: `${room.h}%`,
              }}
              onClick={() => onRoom(room)}
              onMouseEnter={() => setHoveredRoom(room)}
              onMouseLeave={() => setHoveredRoom(null)}
              animate={isSelected
                ? reduceMotion
                  ? { boxShadow: '0 0 0 3px #6e5be81c' }
                  : { boxShadow: ['0 0 0 3px #6e5be81c', '0 0 0 6px #6e5be80d', '0 0 0 3px #6e5be81c'] }
                : { boxShadow: '0 0 0 0 #6e5be800' }}
              transition={isSelected ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
              whileTap={{ scale: 0.98 }}
              type="button"
            >
              <span className="door" />
              {roomDue && <span className="payment-due-badge">DUE</span>}
              <strong>{room.number}</strong>
              <small>{room.type}</small>
              <span className="room-beds">
                {occupiedCount}/{room.beds.length} beds
              </span>
            </motion.button>
          );
        })}
      </div>
      <div className="plan-hover-detail" aria-live="polite">
        {hoveredRoom ? (
          <>
            <strong>Room {hoveredRoom.number}</strong>
            <span>{hoveredRoom.type}</span>
            <span>{hoveredRoom.beds.length - hoveredFree} occupied · {hoveredFree} free</span>
            <b className={hoveredDue ? 'due-value' : 'paid-text'}>
              {hoveredDue ? `₹${hoveredDue.toLocaleString('en-IN')} due` : 'No dues'}
            </b>
          </>
        ) : (
          <span>Hover over a room to preview its availability and balance.</span>
        )}
      </div>
      <div className="plan-legend">
        <span><i className="legend-room" /> Room</span>
        <span><i className="legend-selected" /> Selected</span>
        <span><i className="legend-corridor" /> Corridor</span>
        <span><i className="legend-due" /> Payment due</span>
      </div>
    </div>
  );
}
