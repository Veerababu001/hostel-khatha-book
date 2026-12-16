import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const money = (value) => `₹${Math.round(value || 0).toLocaleString('en-IN')}`;

export default function HostelFinancialCard({ hostel, initialExpanded = false, selectedRoomNumber = null }) {
  const [expanded, setExpanded] = useState(initialExpanded || !!selectedRoomNumber);

  const totalDue = hostel.floors?.reduce((sum, floor) => sum + (floor.paymentDue || 0), 0) || 0;

  return (
    <article className="finance-hostel-card">
      <div className="finance-hostel-head">
        <div>
          <span className="section-kicker">HOSTEL FINANCIAL PROFILE</span>
          <h3>{hostel.hostelName}</h3>
          <p>{hostel.location} · {hostel.month || 'November 2026'}</p>
        </div>
        <button
          className="finance-expand"
          onClick={() => setExpanded(!expanded)}
          type="button"
        >
          {expanded ? 'Hide floor breakdown' : 'View floor & room breakdown'}{' '}
          <ChevronDown size={15} className={expanded ? 'rotate' : ''} />
        </button>
      </div>

      <div className="finance-hostel-metrics">
        <div>
          <span>Monthly revenue</span>
          <strong>{money(hostel.revenue)}</strong>
        </div>
        <div>
          <span>Occupancy</span>
          <strong>{hostel.occupancy}%</strong>
          <div className="finance-progress">
            <i style={{ width: `${hostel.occupancy}%` }} />
          </div>
        </div>
        <div>
          <span>Food expenses</span>
          <strong>{money(hostel.foodExpenses)}</strong>
        </div>
        <div>
          <span>Payment due</span>
          <strong className={totalDue > 0 ? 'due-value' : ''}>{money(totalDue)}</strong>
        </div>
      </div>

      {expanded && (
        <div className="finance-floor-list">
          {hostel.floors?.map((floor) => (
            <div className="finance-floor" key={floor.name}>
              <div className="finance-floor-head">
                <div>
                  <strong>{floor.name}</strong>
                  <span>{floor.occupancy}% occupied · {money(floor.revenue)} revenue</span>
                </div>
                <span className={floor.paymentDue ? 'due-chip' : 'paid-chip'}>
                  {floor.paymentDue ? `${money(floor.paymentDue)} due` : 'Paid up'}
                </span>
              </div>
              <div className="finance-room-table">
                <div className="finance-table-row table-label">
                  <span>Room</span>
                  <span>Monthly Revenue</span>
                  <span>Payment Due</span>
                </div>
                {floor.rooms?.map((room) => {
                  const isHighlighted = selectedRoomNumber && String(room.room) === String(selectedRoomNumber);
                  return (
                    <div
                      className={`finance-table-row ${isHighlighted ? 'finance-table-row-active' : ''}`}
                      key={room.room}
                    >
                      <span>
                        Room {room.room}
                        {isHighlighted && <b className="room-active-tag">Active</b>}
                      </span>
                      <strong>{money(room.revenue)}</strong>
                      <span className={room.paymentDue ? 'due-text' : 'paid-text'}>
                        {room.paymentDue ? money(room.paymentDue) : 'Paid'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

