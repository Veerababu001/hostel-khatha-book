import { ArrowDownRight, ArrowUpRight, CircleDollarSign, DoorOpen, Utensils } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { financialOverview, financialTotals } from '../../data/financialData';
import FinanceMetric from './FinanceMetric';
import HostelFinancialCard from './HostelFinancialCard';

const money = (value) => `₹${Math.round(value || 0).toLocaleString('en-IN')}`;

export default function FinancialOverviewSection({
  hostel = null,
  room = null,
  title = null,
  subtitle = null,
  kicker = null,
}) {
  const isScoped = !!hostel;
  const reduceMotion = useReducedMotion();

  // Find matching hostel financial data if scoped, or fallback to first
  const scopedData = isScoped
    ? financialOverview.find((h) => h.hostelId === hostel.id) || {
        hostelId: hostel.id,
        hostelName: hostel.name,
        location: hostel.location,
        revenue: 486000,
        foodExpenses: 68200,
        occupancy: 82,
        floors: [],
      }
    : null;

  const scopedDue = scopedData
    ? scopedData.floors?.reduce((sum, floor) => sum + (floor.paymentDue || 0), 0) || 0
    : 0;

  const currentRoomFinancial = room && scopedData
    ? scopedData.floors
        ?.flatMap((f) => f.rooms || [])
        .find((r) => String(r.room) === String(room.number))
    : null;

  const sectionKicker = kicker || (isScoped ? 'PROPERTY FINANCIAL SNAPSHOT' : 'PORTFOLIO FINANCE');
  const sectionTitle = title || (isScoped ? `${hostel.name} Financial Overview` : 'Revenue & Expenses Overview');
  const sectionSubtitle = subtitle || (
    isScoped
      ? `Monthly financial snapshot for ${hostel.name} · November 2026`
      : 'Comprehensive financial snapshot across all properties · November 2026'
  );

  return (
    <section className="financial-overview-section">
      <div className="finance-section-head">
        <div>
          <span className="section-kicker">{sectionKicker}</span>
          <h2>{sectionTitle}</h2>
          <p>{sectionSubtitle}</p>
        </div>
        <span className="finance-period">Monthly Ledger</span>
      </div>

      {/* Metrics Row */}
      <motion.div
        className="financial-metrics"
        initial="hidden"
        animate="visible"
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: reduceMotion ? 0 : 0.06 } },
        }}
      >
        {isScoped ? (
          <>
            <FinanceMetric
              icon={CircleDollarSign}
              label="Hostel Revenue"
              value={scopedData.revenue}
              note={`Monthly collection for ${hostel.name}`}
              tone="purple"
            />
            <FinanceMetric
              icon={Utensils}
              label="Food & Utility Expenses"
              value={scopedData.foodExpenses}
              note="Monthly operating cost"
              tone="orange"
            />
            <FinanceMetric
              icon={ArrowDownRight}
              label="Payments Due"
              value={scopedDue}
              note={scopedDue > 0 ? 'Pending tenant dues' : 'All accounts settled'}
              tone={scopedDue > 0 ? 'red' : 'green'}
            />
            <FinanceMetric
              icon={ArrowUpRight}
              label="Net Cashflow"
              value={scopedData.revenue - scopedData.foodExpenses}
              note="Before debt & reserve allocation"
              tone="green"
            />
          </>
        ) : (
          <>
            <FinanceMetric
              icon={CircleDollarSign}
              label="Total Revenue"
              value={financialTotals.revenue}
              note="Across all properties"
              tone="purple"
            />
            <FinanceMetric
              icon={Utensils}
              label="Food Expenses"
              value={financialTotals.foodExpenses}
              note="Estimated this month"
              tone="orange"
            />
            <FinanceMetric
              icon={ArrowDownRight}
              label="Payments Due"
              value={financialTotals.paymentDue}
              note="Needs owner attention"
              tone="red"
            />
            <FinanceMetric
              icon={ArrowUpRight}
              label="Net After Food"
              value={financialTotals.revenue - financialTotals.foodExpenses}
              note="Before other operations"
              tone="green"
            />
          </>
        )}
      </motion.div>

      {/* Selected Room Financial Highlight Banner if a room is active */}
      {room && (
        <div className="room-finance-banner">
          <div className="room-finance-banner-info">
            <div className="room-badge-icon">
              <DoorOpen size={20} />
            </div>
            <div>
              <span className="section-kicker">SELECTED ROOM LEDGER</span>
              <h3>Room {room.number} ({room.type})</h3>
              <p>
                {room.beds.filter((b) => b.status !== 'available').length} of {room.beds.length} beds occupied
              </p>
            </div>
          </div>
          <div className="room-finance-banner-stats">
            <div>
              <span>Room Monthly Revenue</span>
              <strong>{currentRoomFinancial ? money(currentRoomFinancial.revenue) : '₹18,500'}</strong>
            </div>
            <div>
              <span>Room Payment Due</span>
              <strong className={currentRoomFinancial?.paymentDue > 0 ? 'due-value' : 'paid-text'}>
                {currentRoomFinancial?.paymentDue > 0 ? money(currentRoomFinancial.paymentDue) : '₹0 (All clear)'}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* Breakdown by Property / Floor */}
      <div className="finance-hostels-heading">
        <div>
          <span className="section-kicker">
            {isScoped ? 'DETAILED FLOOR & ROOM COLLECTION' : 'HOSTEL BREAKDOWN'}
          </span>
          <h3>{isScoped ? `Floor & Room Ledger for ${hostel.name}` : 'Performance by Property'}</h3>
        </div>
      </div>

      <div className="finance-hostel-list">
        {isScoped ? (
          <HostelFinancialCard
            hostel={scopedData}
            initialExpanded={true}
            selectedRoomNumber={room?.number}
          />
        ) : (
          financialOverview.map((item) => (
            <HostelFinancialCard key={item.hostelId} hostel={item} initialExpanded={false} />
          ))
        )}
      </div>
    </section>
  );
}
