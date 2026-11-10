import { statusLabels } from '../../data/hostelData';
import { motion, useReducedMotion } from 'framer-motion';

export default function BedLayout({ room, onBed }) {
  const reduceMotion = useReducedMotion();

  return (
    <div className="room-visual">
      <div className="room-visual-header">
        <div>
          <span className="section-kicker">ROOM {room.number}</span>
          <h2>{room.type}</h2>
        </div>
        <span className="room-dimensions">4.8m × 3.6m</span>
      </div>
      <div className="bed-room">
        <div className="room-door">DOOR</div>
        <div className="window-line">WINDOW</div>
        <motion.div
          className="bed-grid"
          key={room.id}
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: reduceMotion ? 0 : 0.055 } },
          }}
        >
          {room.beds.map((bed) => (
            <motion.button
              className={`bed ${bed.status}`}
              key={bed.id}
              onClick={() => onBed(bed)}
              variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              whileHover={reduceMotion ? undefined : { y: -3 }}
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              type="button"
            >
              <div className="pillow" />
              <div className="bed-label">
                <strong>{bed.id}</strong>
                <span><i className={`bed-status-dot ${bed.status}`} />{statusLabels[bed.status] || bed.status}</span>
              </div>
              <div className="bed-frame" />
            </motion.button>
          ))}
        </motion.div>
        <div className="room-furniture">
          <span>WARDROBE</span>
          <span>STUDY TABLE</span>
        </div>
      </div>
      <div className="bed-legend" aria-label="Bed status colors">
        <span><i className="due" /> Payment due</span>
        <span><i className="paid" /> Paid / occupied</span>
        <span><i className="free" /> Available</span>
        <span><i className="unavailable" /> Unavailable</span>
      </div>
    </div>
  );
}
