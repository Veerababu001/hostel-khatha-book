import { ArrowRight } from 'lucide-react';
import AnimatedNumber from '../AnimatedNumber';

const money = (value) => `₹${Math.round(value).toLocaleString('en-IN')}`;

export default function DuesPanel({ dues, onViewAll }) {
  return (
    <section className="panel dues-panel">
      <div className="panel-heading">
        <div>
          <span className="section-kicker">ACTION NEEDED</span>
          <h2>Payments & dues</h2>
        </div>
        <button className="text-button" onClick={onViewAll} type="button">
          View all <ArrowRight size={15} />
        </button>
      </div>
      <div className="due-amount">
        <AnimatedNumber value={dues} format={money} /> <span>outstanding</span>
      </div>
      <div className="mini-bars">
        <div style={{ height: '32%' }} />
        <div style={{ height: '48%' }} />
        <div style={{ height: '42%' }} />
        <div style={{ height: '67%' }} />
        <div style={{ height: '54%' }} />
        <div style={{ height: '81%' }} />
        <div className="today" style={{ height: '91%' }} />
      </div>
      <div className="bar-labels">
        <span>May</span>
        <span>Jun</span>
        <span>Jul</span>
        <span>Aug</span>
        <span>Sep</span>
        <span>Oct</span>
        <span>Nov</span>
      </div>
    </section>
  );
}
