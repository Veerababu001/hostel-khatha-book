import { motion } from 'framer-motion';
import AnimatedNumber from '../AnimatedNumber';

export default function StatCard({ icon: Icon, label, value, note, tone = 'purple' }) {
  return (
    <motion.div className="stat-card" whileHover={{ y: -4 }} whileTap={{ scale: 0.99 }}>
      <div className={`stat-icon ${tone}`}>
        <Icon size={19} />
      </div>
      <div className="stat-copy">
        <span>{label}</span>
        <strong>{typeof value === 'number' ? <AnimatedNumber value={value} /> : value}</strong>
        <small>{note}</small>
      </div>
    </motion.div>
  );
}
