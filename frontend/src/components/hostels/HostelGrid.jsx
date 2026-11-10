import { motion, useReducedMotion } from 'framer-motion';
import HostelCard from './HostelCard';

export default function HostelGrid({ hostels, onSelect }) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="hostel-grid"
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: reduceMotion ? 0 : 0.08 } },
      }}
    >
      {hostels.map((hostel) => (
        <HostelCard key={hostel.id} hostel={hostel} onSelect={onSelect} />
      ))}
    </motion.div>
  );
}
