import { ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

export default function HostelCard({ hostel, onSelect }) {
  const beds = hostel.floors.flatMap((f) => f.rooms.flatMap((r) => r.beds));
  const occupied = beds.filter((b) => b.status !== 'available' && b.status !== 'maintenance').length;
  const rooms = hostel.floors.reduce((sum, f) => sum + f.rooms.length, 0);
  const occupancyRate = beds.length > 0 ? Math.round((occupied / beds.length) * 100) : 0;

  return (
    <motion.button
      className="hostel-card"
      onClick={() => onSelect(hostel)}
      type="button"
      variants={{ hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0 } }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.98 }}
    >
      <div className="hostel-image" style={{ backgroundImage: `url(${hostel.image})` }}>
        <span className="status-pill"><i /> Live</span>
        <span className="card-arrow"><ArrowRight size={18} /></span>
      </div>
      <div className="hostel-card-body">
        <div className="card-title-row">
          <div>
            <h3>{hostel.name}</h3>
            <p>{hostel.location}</p>
          </div>
          <span className="occupancy-badge">{occupancyRate}% occupied</span>
        </div>
        <div className="hostel-meta">
          <span><b>{hostel.floors.length}</b> floors</span>
          <span><b>{rooms}</b> rooms</span>
          <span><b>{beds.length}</b> beds</span>
        </div>
        <div className="progress">
          <span style={{ width: `${occupancyRate}%` }} />
        </div>
        <div className="card-footer">
          <span>{occupied} occupied</span>
          <span>{beds.length - occupied} available</span>
        </div>
      </div>
    </motion.button>
  );
}
