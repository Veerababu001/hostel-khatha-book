import { CircleDollarSign } from 'lucide-react';
import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import Topbar from '../components/layout/Topbar';
import HostelGrid from '../components/hostels/HostelGrid';
import AnimatedNumber from '../components/AnimatedNumber';
import { hostelService } from '../services/api';

const money = (value) => `₹${Math.round(value).toLocaleString('en-IN')}`;

export default function DashboardPage({ hostels, loading = false, onSelectHostel, onOpenMenu, owner }) {
  const [overallExpenses, setOverallExpenses] = useState(null);

  useEffect(() => {
    let active = true;
    hostelService.getPortfolioExpenses(hostels).then((total) => {
      if (active) setOverallExpenses(total);
    });
    return () => { active = false; };
  }, [hostels]);

  return (
    <div className="page">
      <Topbar title="My hostels" onOpenMenu={onOpenMenu} owner={owner} />
      <main className="content dashboard-content">
        <div className="page-heading">
          <div>
            <h1>My hostels</h1>
          </div>
        </div>

        <motion.section className="expense-overview" whileHover={{ y: -3 }}>
          <div className="expense-icon"><CircleDollarSign size={22} /></div>
          <div>
            <span className="section-kicker">OVERALL EXPENSES</span>
            <strong>{overallExpenses === null ? <span className="skeleton-shimmer expense-skeleton" aria-label="Loading expenses" /> : <AnimatedNumber value={overallExpenses} format={money} />}</strong>
          </div>
        </motion.section>

        <section className="dashboard-section">
          <div className="section-heading">
            <div>
              <h2>Hostels</h2>
            </div>
          </div>
          {loading ? (
            <div className="hostel-grid hostel-grid-skeleton" aria-label="Loading hostels">
              {Array.from({ length: 3 }, (_, index) => <div className="hostel-card-skeleton skeleton-shimmer" key={index} />)}
            </div>
          ) : hostels.length ? (
            <HostelGrid hostels={hostels} onSelect={onSelectHostel} />
          ) : (
            <div className="empty-hostels">No hostels found for this account.</div>
          )}
        </section>
      </main>
    </div>
  );
}
