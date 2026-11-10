import { ChevronRight } from 'lucide-react';
import AnimatedNumber from '../AnimatedNumber';

export default function OccupancyPanel({ occupied, beds, available, vacating }) {
  const percentage = beds > 0 ? Math.round((occupied / beds) * 100) : 0;

  return (
    <section className="panel occupancy-panel">
      <div className="panel-heading">
        <div>
          <span className="section-kicker">PORTFOLIO HEALTH</span>
          <h2>Occupancy overview</h2>
        </div>
        <button className="ghost-button" type="button">
          This month <ChevronRight size={15} />
        </button>
      </div>
      <div className="occupancy-body">
        <div className="donut">
          <div>
            <strong><AnimatedNumber value={percentage} format={(value) => `${Math.round(value)}%`} /></strong>
            <span>occupied</span>
          </div>
        </div>
        <div className="legend">
          <div>
            <i className="dot occupied" />
            <span>Occupied</span>
            <strong><AnimatedNumber value={occupied} /></strong>
          </div>
          <div>
            <i className="dot available" />
            <span>Available</span>
            <strong><AnimatedNumber value={available} /></strong>
          </div>
          <div>
            <i className="dot vacating" />
            <span>Vacating soon</span>
            <strong><AnimatedNumber value={vacating} /></strong>
          </div>
        </div>
      </div>
    </section>
  );
}
