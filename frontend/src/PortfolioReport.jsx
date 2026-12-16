import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, BedDouble, CalendarDays, Check, CircleDollarSign, Clock3, Wallet } from 'lucide-react';
import { api } from './api.js';
import { capRangeToToday, currentMonth, formatDateRange, isoWeekCode, isoWeekRange, localToday } from './dateRanges.js';
import './PortfolioReport.css';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0));
const monthRange = (month) => ({ from: `${month}-01`, to: `${month}-${String(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()).padStart(2, '0')}` });

function recurringForRange(monthlyAmount, from, to) {
  if (from > to) return 0;
  let total = 0;
  const cursor = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  while (cursor <= end) {
    const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    total += Number(monthlyAmount || 0) / daysInMonth;
    cursor.setDate(cursor.getDate() + 1);
  }
  return total;
}

function Insight({ tone, icon: Icon, title, detail, suggestion }) {
  return <article className={`report-insight ${tone}`}><span><Icon size={17} /></span><div><strong>{title}</strong><p>{detail}</p><small>{suggestion}</small></div></article>;
}

export default function PortfolioReport({ hostels, admissions }) {
  const [period, setPeriod] = useState('month');
  const [month, setMonth] = useState(currentMonth());
  const [week, setWeek] = useState(isoWeekCode());
  const [date, setDate] = useState(localToday());
  const [financials, setFinancials] = useState([]);
  const [cycles, setCycles] = useState([]);
  const [onTime, setOnTime] = useState(null);
  const [cyclesUnavailable, setCyclesUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [cycleLoading, setCycleLoading] = useState(true);
  const [error, setError] = useState('');

  const range = useMemo(() => {
    if (period === 'week') return capRangeToToday(isoWeekRange(week));
    if (period === 'date') return { from: date, to: date, futureOnly: false };
    return capRangeToToday(monthRange(month));
  }, [period, month, week, date]);
  const rangeLabel = formatDateRange(range);

  useEffect(() => {
    let current = true;
    setLoading(true); setError(''); setFinancials([]);
    if (!hostels.length || range.futureOnly) {
      setFinancials([]); setLoading(false);
      return () => { current = false; };
    }
    const query = `?from=${range.from}&to=${range.to}`;
    Promise.all(hostels.map(async (hostel) => {
      const [summary, occupancy] = await Promise.all([
        api(`/hostels/${hostel.hostelId}/financial-summary${query}`),
        api(`/hostels/${hostel.hostelId}/occupancy`),
      ]);
      return { hostel, summary, occupancy };
    })).then((result) => { if (current) setFinancials(result); })
      .catch((caught) => { if (current) setError(caught instanceof Error ? caught.message : 'Could not load the portfolio report.'); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [hostels, range.from, range.to, range.futureOnly]);

  useEffect(() => {
    let current = true;
    // Completed stays retain their billing cycles and should count in historical reports.
    const billable = admissions.filter((admission) => admission.status !== 'CANCELLED');
    setCycleLoading(true); setCyclesUnavailable(false); setOnTime(null);
    if (!billable.length) { setCycles([]); setCycleLoading(false); return () => { current = false; }; }
    Promise.all(billable.map(async (admission) => {
      const list = await api(`/hostels/${admission.hostelId}/admissions/${admission.admissionId}/billing-cycles`);
      return list.map((cycle) => ({ ...cycle, admission, hostelId: admission.hostelId }));
    })).then((result) => { if (current) setCycles(result.flat()); })
      .catch(() => { if (current) { setCycles([]); setCyclesUnavailable(true); } })
      .finally(() => { if (current) setCycleLoading(false); });
    return () => { current = false; };
  }, [admissions]);

  const dueCycles = useMemo(() => cycles.filter((cycle) => cycle.dueDate >= range.from && cycle.dueDate <= range.to && cycle.dueDate <= localToday()), [cycles, range.from, range.to]);
  useEffect(() => {
    let current = true;
    setOnTime(null);
    if (!dueCycles.length) { setOnTime(null); return () => { current = false; }; }
    Promise.all(dueCycles.map(async (cycle) => {
      const payments = await api(`/hostels/${cycle.hostelId}/admissions/${cycle.admission.admissionId}/billing-cycles/${cycle.billingCycleId}/payments`);
      const paidOnTime = payments.filter((payment) => payment.paymentDate <= cycle.dueDate).reduce((sum, payment) => sum + Number(payment.amount || 0), 0);
      return paidOnTime >= Number(cycle.amount || 0);
    })).then((results) => { if (current) setOnTime({ paid: results.filter(Boolean).length, total: results.length }); })
      .catch(() => { if (current) setOnTime({ paid: 0, total: 0, unavailable: true }); });
    return () => { current = false; };
  }, [dueCycles]);

  const totals = useMemo(() => financials.reduce((sum, item) => {
    const recurring = recurringForRange(item.summary.monthlyRecurringExpenses, range.from, range.to);
    sum.turnover += Number(item.summary.collectedIncome || 0);
    sum.expenses += Number(item.summary.recordedExpenses || 0) + recurring;
    sum.recordedExpenses += Number(item.summary.recordedExpenses || 0);
    sum.outstanding += Number(item.summary.outstandingBalance || 0);
    sum.totalBeds += Number(item.occupancy.totalBeds || 0);
    sum.availableBeds += Number(item.occupancy.availableBeds || 0);
    sum.occupiedBeds += Number(item.occupancy.occupiedBeds || 0);
    sum.rooms += Number(item.occupancy.totalRooms || 0);
    return sum;
  }, { turnover: 0, expenses: 0, recordedExpenses: 0, outstanding: 0, totalBeds: 0, availableBeds: 0, occupiedBeds: 0, rooms: 0 }), [financials, range.from, range.to]);
  const net = totals.turnover - totals.expenses;
  const occupancyPercent = totals.totalBeds ? Math.round((totals.occupiedBeds / totals.totalBeds) * 100) : 0;
  const onTimePercent = onTime?.total ? Math.round((onTime.paid / onTime.total) * 100) : null;
  const paymentTimingUnavailable = cyclesUnavailable || onTime?.unavailable;

  return (
    <section className="portfolio-report" aria-labelledby="portfolio-report-title">
      <header className="portfolio-report-head">
        <div><span className="section-kicker">PORTFOLIO PERFORMANCE</span><h2 id="portfolio-report-title">Your business at a glance</h2><p>Turnover, operating costs, occupancy, and payment health across your hostels.</p></div>
        <div className="report-range-caption"><CalendarDays size={15} />{rangeLabel}</div>
      </header>
      <div className="report-controls" aria-label="Report date range">
        <div className="report-period-tabs" role="group" aria-label="Report period">
          {[['month', 'Month'], ['week', 'Week'], ['date', 'Date']].map(([value, label]) => <button type="button" key={value} aria-pressed={period === value} className={period === value ? 'active' : ''} onClick={() => setPeriod(value)}>{label}</button>)}
        </div>
        {period === 'month' && <label><span>Report month</span><input type="month" value={month} max={currentMonth()} onChange={(event) => setMonth(event.target.value || currentMonth())} /></label>}
        {period === 'week' && <label><span>Report week</span><input type="week" value={week} max={isoWeekCode()} onChange={(event) => setWeek(event.target.value || isoWeekCode())} /></label>}
        {period === 'date' && <label><span>Report date</span><input type="date" value={date} max={localToday()} onChange={(event) => setDate(event.target.value || localToday())} /></label>}
      </div>

      {error && <div className="report-error" role="alert"><AlertTriangle size={16} />{error}</div>}
      {loading ? <div className="report-loading"><span className="spinner spinner-small" />Building your report…</div> : !hostels.length ? <div className="report-empty">Add a hostel to see your portfolio report.</div> : range.futureOnly ? <div className="report-empty">This period hasn’t started yet.</div> : <>
        <div className="report-primary-grid">
          <article className="report-primary-card turnover-card"><span><Wallet size={18} />COLLECTED TURNOVER</span><strong>{money(totals.turnover)}</strong><small>Payments received during this period</small></article>
          <article className="report-primary-card cost-card"><span><CircleDollarSign size={18} />OPERATING COSTS</span><strong>{money(totals.expenses)}</strong><small>Recorded expenses plus prorated recurring costs</small></article>
          <article className={`report-primary-card net-card ${net >= 0 ? 'positive' : 'negative'}`}><span>{net >= 0 ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}NET CASH FLOW</span><strong>{money(net)}</strong><small>Turnover less operating costs</small></article>
        </div>

        <div className="report-capacity-row">
          <div className="capacity-copy"><span className="capacity-icon"><BedDouble size={17} /></span><div><small>CURRENT BED OCCUPANCY</small><strong>{occupancyPercent}% <em>· {totals.occupiedBeds} of {totals.totalBeds} beds</em></strong></div></div>
          <div className="capacity-meter" role="img" aria-label={`${occupancyPercent}% occupancy`}><span style={{ width: `${occupancyPercent}%` }} /></div>
          <div className="capacity-vacancy"><small>VACANCIES</small><strong>{totals.availableBeds}</strong><span>of {totals.totalBeds} beds</span></div>
          <div className="capacity-vacancy dues"><small>OPEN DUES</small><strong>{money(totals.outstanding)}</strong><span>Current outstanding</span></div>
        </div>

        <div className="report-insights-head"><div><span className="section-kicker">NEXT BEST ACTIONS</span><h3>Performance insights</h3></div><span>{hostels.length} {hostels.length === 1 ? 'hostel' : 'hostels'} · {rangeLabel}</span></div>
        <div className="report-insights-grid">
          <Insight tone={net >= 0 ? 'good' : 'bad'} icon={net >= 0 ? Check : AlertTriangle} title={net >= 0 ? 'Cash flow is positive' : 'Costs are above collections'} detail={net >= 0 ? `${money(net)} remains after period costs.` : `${money(Math.abs(net))} more went out than came in.`} suggestion={net >= 0 ? 'Keep reviewing monthly costs as occupancy changes.' : 'Review recurring costs and follow up on payments due.'} />
          <Insight tone={occupancyPercent >= 75 ? 'good' : 'bad'} icon={BedDouble} title={occupancyPercent >= 75 ? 'Bed occupancy is healthy' : 'Several beds are available'} detail={`${totals.availableBeds} available across ${totals.rooms} rooms.`} suggestion={occupancyPercent >= 75 ? 'Keep upcoming move-ins scheduled to protect occupancy.' : 'Promote vacant rooms and contact recent enquiries.'} />
          <Insight tone={paymentTimingUnavailable ? 'neutral' : onTimePercent === null ? 'neutral' : onTimePercent >= 90 ? 'good' : 'bad'} icon={Clock3} title={paymentTimingUnavailable ? 'Payment timing unavailable' : onTimePercent === null ? 'No payments fell due' : `${onTimePercent}% paid on time`} detail={paymentTimingUnavailable ? 'Payment timing records could not be loaded for this report.' : onTimePercent === null ? 'There are no matured billing cycles in this period.' : `${onTime?.paid} of ${onTime?.total} bills were fully paid by their due date.`} suggestion={paymentTimingUnavailable ? 'Refresh the workspace and check payment records.' : onTimePercent === null ? 'New billing cycles will appear here as they become due.' : onTimePercent >= 90 ? 'Keep sending reminders before each due date.' : 'Send reminders a few days before the next due date.'} />
          <Insight tone={totals.outstanding === 0 ? 'good' : 'bad'} icon={totals.outstanding === 0 ? Check : AlertTriangle} title={totals.outstanding === 0 ? 'No open dues' : `${money(totals.outstanding)} still outstanding`} detail={totals.outstanding === 0 ? 'Active accounts are fully up to date.' : 'Outstanding balances across active stays.'} suggestion={totals.outstanding === 0 ? 'Continue recording payments when received.' : 'Review the dues list and contact the affected hostellers.'} />
        </div>
        {cycleLoading && <p className="report-footnote">Payment timing details are still loading.</p>}
      </>}
    </section>
  );
}
