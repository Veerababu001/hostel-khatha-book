import { useEffect } from 'react';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';

export default function AnimatedNumber({ value, format = (number) => Math.round(number).toLocaleString('en-IN') }) {
  const count = useMotionValue(0);
  const display = useTransform(count, format);
  const reduceMotion = useReducedMotion();
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;

  useEffect(() => {
    if (reduceMotion) {
      count.set(target);
      return undefined;
    }
    const controls = animate(count, target, { duration: 1.15, ease: 'easeOut' });
    return () => controls.stop();
  }, [count, reduceMotion, target]);

  return <motion.span>{display}</motion.span>;
}
