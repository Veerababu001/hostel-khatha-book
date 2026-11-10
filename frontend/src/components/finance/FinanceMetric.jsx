import AnimatedNumber from '../AnimatedNumber';
import { motion } from 'framer-motion';

const money = (value) => `₹${Math.round(value || 0).toLocaleString('en-IN')}`;

export default function FinanceMetric({ icon: Icon, label, value, note, tone = 'purple' }) {
  return (
    <motion.div
      className="finance-metric"
      variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      whileHover={{ y: -3 }}
    >
      <div className={`finance-icon ${tone}`}>
        <Icon size={17} />
      </motion.div>
      <span>{label}</span>
      <strong><AnimatedNumber value={value} format={money} /></strong>
      <small>{note}</small>
    </div>
  );
}
