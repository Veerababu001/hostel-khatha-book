import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowDownRight, ArrowUpRight, BedDouble, CalendarRange, ChartNoAxesCombined, Check, CircleDollarSign, Sparkles, Wallet } from 'lucide-react';
import { api } from './api.js';
import { currentMonth, localToday } from './dateRanges.js';
import './OverviewPage.css';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0));
const compactMoney = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', notation: 'compact', maximumFractionDigits: 1 }).format(Number(value || 0));
const asRows = (value) => {
  if (Array.isArray(value)) return value;
  for (const key of ['data', 'items', 'content', 'results', 'turnovers', 'historicalTurnovers']) {
    if (Array.isArray(value?.[key])) return value[key];
  }
  return value && typeof value === 'object' && (value.year != null || value.turnoverYear != null)
    ? [value]
    : [];
};
const historyYear = (entry) => Number(entry?.year ?? entry?.turnoverYear ?? entry?.turnover_year);
const historyAmount = (entry) => Number(entry?.amount ?? entry?.turnoverAmount ?? entry?.turnover_amount ?? 0);
const summaryTurnover = (summary) => {
  const value = summary?.collectedIncome ?? summary?.totalCollected ?? summary?.totalIncome ?? summary?.turnover
    ?? summary?.data?.collectedIncome ?? summary?.data?.totalCollected ?? summary?.data?.totalIncome ?? summary?.data?.turnover;
  return Number(value || 0);
};
const dateOf = (value) => new Date(`${value}T00:00:00Z`);
const dateString = (value) => `${value.getUTCFullYear()}-${String(value.getUTCMonth() + 1).padStart(2, '0')}-${String(value.getUTCDate()).padStart(2, '0')}`;
const addDays = (value, amount) => { const date = dateOf(value); date.setUTCDate(date.getUTCDate() + amount); return dateString(date); };
const monthEnd = (value) => dateString(new Date(Date.UTC(Number(value.slice(0, 4)), Number(value.slice(5, 7)), 0)));
const startAtMonthOffset = (offset) => { const now = dateOf(localToday()); return dateString(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1))); };
const recentMonths = () => Array.from({ length: 60 }, (_, index) => {
  const now = dateOf(`${currentMonth()}-01`);
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - index, 1));
  const value = dateString(date).slice(0, 7);
  return { value, label: date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }) };
});
const shortDate = (value, includeYear = false) => dateOf(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(includeYear ? { year: '2-digit' } : {}), timeZone: 'UTC' });

function recurringForRange(amount, from, to) {
  if (from > to) return 0;
  let value = 0;
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const current = dateOf(day);
    const days = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + 1, 0)).getUTCDate();
    value += Number(amount || 0) / days;
  }
  return value;
}

function makeBuckets(mode, from, to, month) {
  if (mode === 'turnoverHistory') {
    const currentYear = Number(localToday().slice(0, 4));
    const firstYear = Math.max(2010, currentYear - 5);
    return Array.from({ length: currentYear - firstYear + 1 }, (_, index) => {
      const year = firstYear + index;
      const start = `${year}-01-01`;
      const end = `${year}-12-31`;
      return { key: String(year), from: start, to: end, label: String(year), fullLabel: String(year) };
    });
  }
  if (mode === 'allTime') {
    const currentYear = Number(localToday().slice(0, 4));
    return Array.from({ length: currentYear - 2010 + 1 }, (_, index) => {
      const year = 2010 + index;
      const start = `${year}-01-01`;
      const end = `${year}-12-31`;
      return { key: String(year), from: start, to: end, label: String(year), fullLabel: String(year) };
    });
  }
  if (mode === 'month') {
    const start = `${month}-01`;
    const end = monthEnd(start);
    const bucketEnd = end > localToday() ? localToday() : end;
    return [{ key: month, from: start, to: bucketEnd, label: dateOf(start).toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' }), fullLabel: dateOf(start).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }) }];
  }
  if (mode === 'sixMonths' || mode === 'year') {
    const count = mode === 'sixMonths' ? 6 : 12;
    return Array.from({ length: count }, (_, index) => {
      const start = startAtMonthOffset(index - count + 1);
      const end = monthEnd(start);
      const bucketEnd = end > localToday() ? localToday() : end;
      return { key: start.slice(0, 7), from: start, to: bucketEnd, label: dateOf(start).toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' }), fullLabel: dateOf(start).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }) };
    });
  }
  if (from > to) return [];
  const days = Math.floor((dateOf(to) - dateOf(from)) / 86400000) + 1;
  const step = mode === 'week' && days > 14 ? 7 : 1;
  const buckets = [];
  for (let cursor = from, index = 0; cursor <= to; cursor = addDays(cursor, step), index += 1) {
    const end = addDays(cursor, step - 1) > to ? to : addDays(cursor, step - 1);
    buckets.push({ key: cursor, from: cursor, to: end, label: days <= 14 ? dateOf(cursor).toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' }) : shortDate(cursor), fullLabel: `${shortDate(cursor)} – ${shortDate(end, true)}` });
  }
  return buckets;
}

function MetricChart({ rows, metric, category }) {
  const plot = { left: 56, right: 886, top: 34, bottom: 264 };
  const values = rows.map((row) => metric === 'turnover' ? row.turnover : metric === 'expenses' ? (category === 'all' ? row.expenses : row.categories[category] || 0) : metric === 'profit' ? row.profit : row.occupancyPercent);
  const isPercent = metric === 'occupancy';
  const isProfit = metric === 'profit';
  const hasValues = values.some((value) => Math.abs(Number(value)) > 0);
  const maxAbs = Math.max(1, ...values.map((value) => Math.abs(value)));
  const min = isProfit ? Math.min(0, ...values) : 0;
  const max = isPercent ? 100 : isProfit ? Math.max(1, ...values) : maxAbs;
  const base = plot.bottom - ((0 - min) / (max - min || 1)) * (plot.bottom - plot.top);
  const slot = (plot.right - plot.left) / Math.max(rows.length, 1);
  const barWidth = Math.min(42, slot * 0.48);
  const heights = [0, 0.25, 0.5, 0.75, 1];
  const label = metric === 'occupancy' ? (value) => `${Math.round(value)}%` : compactMoney;
  return <div className="overview-chart-wrap">
    {!rows.length ? <div className="overview-chart-empty">Choose a valid date range to see the chart.</div> : !hasValues && (metric === 'turnover' || metric === 'expenses') ? <div className="overview-chart-empty">{metric === 'turnover' ? 'No turnover records are saved for these years yet. Add collected payments or enter past-year totals in Settings.' : 'No expenses were returned for the selected period.'}</div> : <svg className="overview-chart" viewBox="0 0 920 328" role="img" aria-label={`${metric} chart for ${rows.length} periods`}>
      <defs>
        <linearGradient id="overview-bar-gradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#9473c6" /><stop offset="100%" stopColor="#6240a0" /></linearGradient>
        <linearGradient id="overview-green-gradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#77c6a0" /><stop offset="100%" stopColor="#338366" /></linearGradient>
        <linearGradient id="overview-red-gradient" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#f0a09b" /><stop offset="100%" stopColor="#be5b5f" /></linearGradient>
      </defs>
      {heights.map((fraction) => {
        const y = plot.bottom - fraction * (plot.bottom - plot.top);
        const gridValue = isProfit ? min + (max - min) * fraction : max * fraction;
        const gridLabel = isPercent ? `${Math.round(fraction * 100)}%` : label(gridValue);
        return <g key={fraction}><line x1={plot.left} x2={plot.right} y1={y} y2={y} className="overview-grid-line" /><text x={plot.left - 10} y={y + 4} textAnchor="end" className="overview-axis-label">{gridLabel}</text></g>;
      })}
      <line x1={plot.left} x2={plot.right} y1={base} y2={base} className="overview-zero-line" />
      {rows.map((row, index) => {
        const value = values[index] || 0;
        const x = plot.left + slot * index + (slot - barWidth) / 2;
        const valueY = plot.bottom - ((value - min) / (max - min || 1)) * (plot.bottom - plot.top);
        const y = Math.min(base, valueY);
        const height = Math.max(0, Math.abs(valueY - base));
        const fill = isProfit && value < 0 ? 'url(#overview-red-gradient)' : isProfit || isPercent ? 'url(#overview-green-gradient)' : 'url(#overview-bar-gradient)';
        return <g key={`${row.key}-${metric}-${category}`}>
          <rect className="overview-chart-bar" x={x} y={y} width={barWidth} height={height} rx="7" fill={fill} style={{ '--bar-opacity': value === 0 ? 0.22 : 1, animationDelay: `${0.16 + index * 0.045}s` }} />
          {value !== 0 && <text x={x + barWidth / 2} y={isProfit && value < 0 ? Math.min(plot.bottom + 15, y + height + 17) : Math.max(plot.top + 14, y - 9)} textAnchor="middle" className="overview-bar-label">{label(value)}</text>}
          <text x={x + barWidth / 2} y="300" textAnchor="middle" className="overview-axis-label">{row.label}</text>
          <title>{`${row.fullLabel}: ${isPercent ? `${Math.round(value)}%` : money(value)}`}</title>
        </g>;
      })}
    </svg>}
  </div>;
}

function ExpenseCategoryChart({ categories, month, monthOptions, onMonthChange, loading, error }) {
  const entries = Object.entries(categories).sort((a, b) => b[1] - a[1]);
  const largest = Math.max(1, ...entries.map(([, value]) => value));
  const total = entries.reduce((sum, [, value]) => sum + value, 0);
  return <section className="overview-category-panel" aria-labelledby="overview-expense-chart-title">
    <div className="overview-section-title"><div><span className="overview-kicker">MONTHLY SPENDING MIX</span><h2 id="overview-expense-chart-title">Expenses by category</h2><p>Recorded and recurring expenses for the selected month.</p></div><label className="overview-select"><span>Month</span><select value={month} onChange={(event) => onMonthChange(event.target.value)}>{monthOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label></div>
    {loading ? <div className="overview-category-empty">Loading monthly expenses...</div> : error ? <div className="overview-category-empty" role="alert">{error}</div> : entries.length ? <div className="overview-expense-chart">{entries.map(([name, value], index) => <article className="overview-expense-chart-row" key={`${month}-${name}`}>
      <div><strong>{name}</strong><b>{money(value)}</b></div><span className="overview-category-track"><i className="overview-category-fill" style={{ width: `${(value / largest) * 100}%`, animationDelay: `${index * 0.05}s` }} /></span>
    </article>)}<div className="overview-expense-chart-total"><span>Total this month</span><strong>{money(total)}</strong></div></div> : <div className="overview-category-empty">No expenses recorded for this month yet.</div>}
  </section>;
}

export default function OverviewPage({ hostels, admissions }) {
  const [period, setPeriod] = useState('turnoverHistory');
  const [selectedMonth, setSelectedMonth] = useState(currentMonth());
  const [expenseMonth, setExpenseMonth] = useState(currentMonth());
  const [expenseCategories, setExpenseCategories] = useState({});
  const [expenseChartLoading, setExpenseChartLoading] = useState(true);
  const [expenseChartError, setExpenseChartError] = useState('');
  const [metric, setMetric] = useState('turnover');
  const [category, setCategory] = useState('all');
  const [from, setFrom] = useState(addDays(localToday(), -6));
  const [to, setTo] = useState(localToday());
  const [hostelRows, setHostelRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [turnoverHostelId, setTurnoverHostelId] = useState('all');
  const [turnoverHostelData, setTurnoverHostelData] = useState([]);
  const [turnoverHistoryError, setTurnoverHistoryError] = useState('');
  const [peerBenchmark, setPeerBenchmark] = useState(null);
  const periodBuckets = useMemo(() => makeBuckets(period, from, to, selectedMonth), [period, from, to, selectedMonth]);
  const monthOptions = useMemo(recentMonths, []);
  const buckets = periodBuckets;
  const invalidRange = (period === 'week' || period === 'dateRange') && from > to;
  const turnoverHostels = turnoverHostelData.filter((entry) => entry.total > 0);
  const rows = useMemo(() => {
    const source = metric === 'turnover' && turnoverHostelId !== 'all'
      ? hostelRows.filter((entry) => String(entry.hostelId) === turnoverHostelId)
      : hostelRows;
    return buckets.map((bucket) => {
      const matching = source.flatMap((entry) => entry.rows.filter((row) => row.key === bucket.key));
      const categories = {};
      matching.forEach((row) => Object.entries(row.categories).forEach(([name, value]) => { categories[name] = (categories[name] || 0) + value; }));
      const turnover = matching.reduce((sum, row) => sum + row.turnover, 0);
      const expenses = matching.reduce((sum, row) => sum + row.expenses, 0);
      const totalBeds = matching.reduce((sum, row) => sum + row.totalBeds, 0);
      const occupiedBeds = matching.reduce((sum, row) => sum + row.occupiedBeds, 0);
      const outstanding = matching.reduce((sum, row) => sum + row.outstanding, 0);
      return { ...bucket, categories, turnover, expenses, profit: turnover - expenses, outstanding, totalBeds, occupiedBeds, occupancyPercent: totalBeds ? Math.round((occupiedBeds / totalBeds) * 100) : 0 };
    });
  }, [hostelRows, buckets, metric, turnoverHostelId]);
  const allCategories = useMemo(() => rows.reduce((all, row) => ({ ...all, ...row.categories }), {}), [rows]);
  const categoryOptions = useMemo(() => Object.keys(allCategories).sort((a, b) => a.localeCompare(b)), [allCategories]);
  const totals = useMemo(() => rows.reduce((sum, row) => ({ turnover: sum.turnover + row.turnover, expenses: sum.expenses + row.expenses, profit: sum.profit + row.profit }), { turnover: 0, expenses: 0, profit: 0 }), [rows]);
  const currentOccupancy = rows.at(-1)?.occupancyPercent || 0;
  const chartTitle = metric === 'turnover' ? 'Collected turnover' : metric === 'expenses' ? 'Operating expenses' : metric === 'profit' ? 'Net cash result' : 'Bed occupancy';
  const chartTotal = metric === 'turnover' ? totals.turnover : metric === 'expenses' ? (category === 'all' ? totals.expenses : categoryTotalForKey(rows, category)) : metric === 'profit' ? totals.profit : currentOccupancy;
  const selectMetric = (nextMetric) => {
    const nextPeriod = nextMetric === 'turnover' ? 'turnoverHistory' : metric === 'turnover' ? 'sixMonths' : period;
    if (nextPeriod !== period) setLoading(true);
    setMetric(nextMetric);
    setCategory('all');
    if (nextPeriod !== period) setPeriod(nextPeriod);
  };
  const selectPeriod = (nextPeriod) => {
    if (nextPeriod !== period) setLoading(true);
    setPeriod(nextPeriod);
  };
  const benchmarkSubject = useMemo(() => {
    let selected = hostelRows;
    if (metric === 'turnover') {
      selected = turnoverHostelId === 'all'
        ? hostelRows.filter((entry) => turnoverHostels.some((candidate) => candidate.hostelId === String(entry.hostelId)))
        : hostelRows.filter((entry) => String(entry.hostelId) === turnoverHostelId);
    }
    if (!selected.length) return 0;
    const periodKeys = new Set(buckets.map((bucket) => bucket.key));
    const values = selected.map((entry) => {
      const selectedRows = entry.rows.filter((row) => periodKeys.has(row.key));
      if (metric === 'occupancy') return selectedRows.at(-1)?.occupancyPercent || 0;
      return selectedRows.reduce((sum, row) => {
        if (metric === 'turnover') return sum + row.turnover;
        if (metric === 'expenses') return sum + (category === 'all' ? row.expenses : Number(row.categories[category] || 0));
        return sum + row.profit;
      }, 0);
    });
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  }, [hostelRows, turnoverHostels, turnoverHostelId, buckets, metric, category]);

  useEffect(() => {
    let current = true;
    setTurnoverHistoryError('');
    if (!hostels.length) { setTurnoverHostelData([]); return () => { current = false; }; }
    Promise.all(hostels.map(async (hostel) => {
      const [summary, history] = await Promise.all([
        api(`/hostels/${hostel.hostelId}/financial-summary?from=2010-01-01&to=${localToday()}`),
        api(`/hostels/${hostel.hostelId}/historical-turnover`).then(asRows).catch((caught) => {
          if (current) setTurnoverHistoryError(caught instanceof Error ? caught.message : 'Saved turnover could not be loaded.');
          return [];
        }),
      ]);
      const savedTurnover = history.reduce((sum, entry) => sum + historyAmount(entry), 0);
      const hostelAdmissions = admissions.filter((admission) => String(admission.hostelId) === String(hostel.hostelId) && admission.status !== 'CANCELLED');
      const admissionTurnover = hostelAdmissions.reduce((sum, admission) => {
        const stayStart = admission.joiningDate > '2010-01-01' ? admission.joiningDate : '2010-01-01';
        const stayEnd = admission.actualVacatingDate && admission.actualVacatingDate < localToday() ? admission.actualVacatingDate : localToday();
        const advance = (admission.joiningDate >= '2010-01-01' && admission.joiningDate <= localToday()) ? Number(admission.advanceAmount || 0) : 0;
        const fee = stayStart <= stayEnd ? recurringForRange(admission.monthlyFee, stayStart, stayEnd) : 0;
        return sum + advance + fee;
      }, 0);
      return { hostelId: String(hostel.hostelId), hostelName: hostel.hostelName, total: Math.max(summaryTurnover(summary), savedTurnover, Math.round(admissionTurnover)) };
    })).then((result) => { if (current) setTurnoverHostelData(result); })
      .catch(() => { if (current) setTurnoverHostelData([]); });
    return () => { current = false; };
  }, [hostels, admissions]);

  useEffect(() => {
    if (turnoverHostelId !== 'all' && !turnoverHostels.some((item) => item.hostelId === turnoverHostelId)) {
      setTurnoverHostelId('all');
    }
  }, [turnoverHostels, turnoverHostelId]);

  useEffect(() => {
    let current = true;
    if (invalidRange) { setHostelRows([]); setError('Choose an end date that is on or after the start date.'); setLoading(false); return () => { current = false; }; }
    if (!hostels.length) { setHostelRows([]); setLoading(false); setError(''); return () => { current = false; }; }
    setLoading(true); setError('');
    Promise.all(hostels.map(async (hostel) => {
      const historyRequest = period === 'turnoverHistory' || period === 'allTime'
        ? api(`/hostels/${hostel.hostelId}/historical-turnover`).then(asRows).catch((caught) => {
          if (current) setTurnoverHistoryError(caught instanceof Error ? caught.message : 'Saved turnover could not be loaded.');
          return [];
        })
        : Promise.resolve([]);
      const [occupancy, history] = await Promise.all([
        api(`/hostels/${hostel.hostelId}/occupancy`),
        historyRequest,
      ]);
      const historicalByYear = new Map(history.map((entry) => [String(historyYear(entry)), historyAmount(entry)])
        .filter(([year, amount]) => /^\d{4}$/.test(year) && Number.isFinite(amount)));
      const monthlyRows = await Promise.all(buckets.map(async (bucket) => {
        const summary = await api(`/hostels/${hostel.hostelId}/financial-summary?from=${bucket.from}&to=${bucket.to}`);
        const categories = {};
        for (const expense of summary.expenses || []) categories[expense.category || 'Uncategorized'] = (categories[expense.category || 'Uncategorized'] || 0) + Number(expense.amount || 0);
        const recurring = recurringForRange(summary.monthlyRecurringExpenses, bucket.from, bucket.to);
        if (recurring) categories['Recurring hostel and room costs'] = (categories['Recurring hostel and room costs'] || 0) + recurring;
        const summarizedTurnover = summaryTurnover(summary);
        const savedTurnover = historicalByYear.get(bucket.key) || 0;
        const hostelAdmissions = admissions.filter((admission) => String(admission.hostelId) === String(hostel.hostelId) && admission.status !== 'CANCELLED');
        const admissionTurnover = hostelAdmissions.reduce((sum, admission) => {
          const stayStart = admission.joiningDate > bucket.from ? admission.joiningDate : bucket.from;
          const stayEnd = admission.actualVacatingDate && admission.actualVacatingDate < bucket.to ? admission.actualVacatingDate : bucket.to;
          const advance = (admission.joiningDate >= bucket.from && admission.joiningDate <= bucket.to) ? Number(admission.advanceAmount || 0) : 0;
          const fee = stayStart <= stayEnd ? recurringForRange(admission.monthlyFee, stayStart, stayEnd) : 0;
          return sum + advance + fee;
        }, 0);
        const turnover = Math.max(summarizedTurnover, savedTurnover, Math.round(admissionTurnover));
        return { bucket, turnover, expenses: Number(summary.recordedExpenses || 0) + recurring, outstanding: Number(summary.outstandingBalance || 0), categories };
      }));
      const rows = monthlyRows.map(({ bucket, turnover, expenses, outstanding, categories }) => {
        const stays = admissions.filter((admission) => String(admission.hostelId) === String(hostel.hostelId)
          && admission.status !== 'CANCELLED'
          && admission.joiningDate <= bucket.to
          && (!admission.actualVacatingDate || admission.actualVacatingDate >= bucket.to));
        const occupiedBeds = Math.min(Number(occupancy.totalBeds || 0), stays.length);
        const totalBeds = Number(occupancy.totalBeds || 0);
        return { ...bucket, turnover, expenses, profit: turnover - expenses, outstanding, categories, totalBeds, occupiedBeds, occupancyPercent: totalBeds ? Math.round((occupiedBeds / totalBeds) * 100) : 0 };
      });
      return { hostelId: hostel.hostelId, hostelName: hostel.hostelName, rows };
    })).then((result) => { if (current) setHostelRows(result); })
      .catch((caught) => { if (current) { setError(caught instanceof Error ? caught.message : 'Could not load the overview.'); setHostelRows([]); } })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [hostels, admissions, buckets, invalidRange]);

  useEffect(() => {
    let current = true;
    if (!hostels.length) { setExpenseCategories({}); setExpenseChartError(''); setExpenseChartLoading(false); return () => { current = false; }; }
    const bucket = makeBuckets('month', '', '', expenseMonth)[0];
    setExpenseChartLoading(true);
    setExpenseChartError('');
    Promise.all(hostels.map((hostel) => api(`/hostels/${hostel.hostelId}/financial-summary?from=${bucket.from}&to=${bucket.to}`)))
      .then((summaries) => {
        if (!current) return;
        const categories = {};
        summaries.forEach((summary) => {
          (summary.expenses || []).forEach((expense) => {
            const name = expense.category || 'Uncategorized';
            categories[name] = (categories[name] || 0) + Number(expense.amount || 0);
          });
          const recurring = recurringForRange(summary.monthlyRecurringExpenses, bucket.from, bucket.to);
          if (recurring) categories['Recurring hostel and room costs'] = (categories['Recurring hostel and room costs'] || 0) + recurring;
        });
        setExpenseCategories(categories);
      })
      .catch((caught) => {
        if (current) {
          setExpenseCategories({});
          setExpenseChartError(caught instanceof Error ? caught.message : 'Could not load monthly expenses.');
        }
      })
      .finally(() => { if (current) setExpenseChartLoading(false); });
    return () => { current = false; };
  }, [hostels, expenseMonth]);

  useEffect(() => {
    let current = true;
    let targetHostels = hostels;
    if (metric === 'turnover') {
      const ids = turnoverHostelId === 'all'
        ? new Set(turnoverHostels.map((item) => item.hostelId))
        : new Set([turnoverHostelId]);
      targetHostels = hostels.filter((hostel) => ids.has(String(hostel.hostelId)));
    }
    if (!targetHostels.length || invalidRange || !buckets.length) {
      setPeerBenchmark(null);
      return () => { current = false; };
    }
    const params = new URLSearchParams({ from: buckets[0].from, to: buckets.at(-1).to });
    if (metric === 'expenses' && category !== 'all') params.set('category', category);
    Promise.all(targetHostels.map((hostel) => api(`/hostels/${hostel.hostelId}/benchmark?${params}`)))
      .then((results) => {
        if (!current) return;
        const cityBenchmarks = [...new Map(results.filter((result) => result.averageOccupancyPercent != null)
          .map((result) => [String(result.city || '').toLocaleLowerCase(), result])).values()];
        if (!cityBenchmarks.length) { setPeerBenchmark(null); return; }
        const average = (key) => cityBenchmarks.reduce((sum, result) => sum + Number(result[key] || 0), 0) / cityBenchmarks.length;
        setPeerBenchmark({
          cities: cityBenchmarks.map((result) => result.city).filter(Boolean),
          peerHostelCount: cityBenchmarks.reduce((sum, result) => sum + Number(result.peerHostelCount || 0), 0),
          averageTurnover: average('averageTurnover'),
          averageExpenses: average('averageExpenses'),
          averageProfit: average('averageProfit'),
          averageOccupancyPercent: average('averageOccupancyPercent'),
        });
      })
      .catch(() => { if (current) setPeerBenchmark(null); });
    return () => { current = false; };
  }, [hostels, metric, buckets, invalidRange, category, turnoverHostelId, turnoverHostels]);

  useEffect(() => { if (category !== 'all' && !categoryOptions.includes(category)) setCategory('all'); }, [category, categoryOptions]);

  const positiveSignals = [];
  const negativeSignals = [];
  const selectedMetricName = metric === 'turnover' ? 'turnover'
    : metric === 'expenses' ? (category === 'all' ? 'expenses' : `${category.toLocaleLowerCase()} expenses`)
      : metric === 'profit' ? 'net result' : 'bed occupancy';
  const selectedValue = metric === 'turnover' ? totals.turnover
    : metric === 'expenses' ? (category === 'all' ? totals.expenses : categoryTotalForKey(rows, category))
      : metric === 'profit' ? totals.profit : currentOccupancy;
  const valueLabel = metric === 'occupancy' ? `${Math.round(selectedValue)}%` : money(selectedValue);
  if (selectedValue > 0 || metric === 'occupancy') {
    positiveSignals.push({ title: `${selectedMetricName} in this view`, detail: `${valueLabel} for the selected chart range and hostel.` });
  } else {
    negativeSignals.push({ title: `No ${selectedMetricName} recorded`, detail: 'No matching records were returned for the selected chart range and hostel.' });
  }
  if (metric === 'profit' && selectedValue <= 0) {
    negativeSignals[0] = { title: 'Costs exceed turnover', detail: `${money(Math.abs(selectedValue))} net loss for the selected chart range.` };
  }
  if (metric === 'occupancy' && selectedValue < 75) {
    positiveSignals.pop();
    negativeSignals.push({ title: 'Bed occupancy can improve', detail: `${Math.round(selectedValue)}% occupied at the latest period end.` });
  }
  if (peerBenchmark) {
    const peerValue = metric === 'turnover' ? peerBenchmark.averageTurnover
      : metric === 'expenses' ? peerBenchmark.averageExpenses
        : metric === 'profit' ? peerBenchmark.averageProfit : peerBenchmark.averageOccupancyPercent;
    const favorable = metric === 'expenses' ? benchmarkSubject <= peerValue : benchmarkSubject >= peerValue;
    const difference = metric === 'occupancy'
      ? `${Math.round(Math.abs(benchmarkSubject - peerValue))} percentage points`
      : peerValue ? `${Math.round(Math.abs((benchmarkSubject - peerValue) / Math.abs(peerValue)) * 100)}%` : money(Math.abs(benchmarkSubject - peerValue));
    const cityLabel = peerBenchmark.cities.length === 1 ? peerBenchmark.cities[0] : 'your cities';
    const direction = benchmarkSubject >= peerValue ? 'above' : 'below';
    const signal = { title: `${selectedMetricName} is ${difference} ${direction} city peers`, detail: `Compared with ${peerBenchmark.peerHostelCount} active hostels in ${cityLabel}.` };
    (favorable ? positiveSignals : negativeSignals).push(signal);
  }

  return <section className="overview-page">
    <header className="overview-page-header"><div><span className="overview-kicker"><Sparkles size={13} /> OWNER OVERVIEW</span><h1>Your portfolio, in motion.</h1><p>A clear view of collections, operating costs and bed use across your hostels.</p></div><div className="overview-live-pill"><span />LIVE PORTFOLIO</div></header>
    <section className="overview-controls" aria-label="Overview filters">
      {metric === 'turnover' ? <label><span>Reporting period</span><select value={period} onChange={(event) => selectPeriod(event.target.value)}><option value="turnoverHistory">Recent years</option><option value="allTime">All years since 2010</option></select></label> : <label><span>Reporting period</span><select value={period} onChange={(event) => selectPeriod(event.target.value)}><option value="sixMonths">Last 6 months</option><option value="year">Last 1 year</option><option value="month">Single month</option><option value="allTime">All years</option><option value="week">Week range</option><option value="dateRange">Date range</option></select></label>}
      {metric !== 'turnover' && period === 'month' && <label><span>Month</span><select value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)}>{monthOptions.map((month) => <option key={month.value} value={month.value}>{month.label}</option>)}</select></label>}
      {metric !== 'turnover' && (period === 'week' || period === 'dateRange') && <div className="overview-date-fields"><label><span>From</span><input type="date" max={localToday()} value={from} onChange={(event) => setFrom(event.target.value)} /></label><span className="overview-date-separator">to</span><label><span>To</span><input type="date" max={localToday()} value={to} onChange={(event) => setTo(event.target.value)} /></label></div>}
      {metric === 'turnover' && turnoverHostels.length > 1 && <label><span>Turnover hostel</span><select value={turnoverHostelId} onChange={(event) => setTurnoverHostelId(event.target.value)}><option value="all">All hostels with turnover</option>{turnoverHostels.map((item) => <option key={item.hostelId} value={item.hostelId}>{item.hostelName}</option>)}</select></label>}
      <label className="overview-metric-select"><span>Show on chart</span><select value={metric} onChange={(event) => selectMetric(event.target.value)}><option value="turnover">Turnover</option><option value="expenses">Expenses</option><option value="profit">Profit</option><option value="occupancy">Bed occupancy</option></select></label>
    </section>

    {(error || invalidRange) && <div className="overview-error" role="alert">{error}</div>}
    <section className="overview-chart-panel" aria-busy={loading}>
      <div className="overview-chart-header"><div><span className="overview-kicker"><ChartNoAxesCombined size={14} /> PERFORMANCE TREND</span><h2>{chartTitle}</h2><p>{period === 'turnoverHistory' ? 'Annual turnover for the last five completed years and the current year.' : period === 'allTime' ? 'Annual totals across all recorded years since 2010.' : period === 'sixMonths' ? 'Your last six months, month by month.' : period === 'year' ? 'Your last twelve months, month by month.' : period === 'month' ? 'Results for the selected month.' : period === 'week' ? 'Daily progress for the dates you selected.' : 'Results grouped to fit your selected date range.'}</p></div><div className="overview-chart-total"><span>{metric === 'occupancy' ? 'LATEST OCCUPANCY' : period === 'turnoverHistory' ? 'RECENT YEARS' : period === 'allTime' ? 'ALL YEARS' : 'SELECTED PERIOD'}</span><strong>{metric === 'occupancy' ? `${currentOccupancy}%` : money(chartTotal)}</strong></div></div>
      {!loading && metric === 'turnover' && !rows.some((row) => row.turnover > 0) && turnoverHistoryError && <div className="overview-error" role="alert">Saved turnover couldn’t be loaded: {turnoverHistoryError}</div>}
      {loading ? <div className="overview-chart-loading" role="status"><span className="spinner spinner-small" />Building your overview…</div> : error ? <div className="overview-chart-empty">The overview could not be loaded. Refresh and try again.</div> : hostels.length ? <MetricChart key={[metric, category, period, selectedMonth, from, to].join(':')} rows={rows} metric={metric} category={category} /> : <div className="overview-chart-empty">Add a hostel to see your portfolio overview.</div>}
      {metric === 'occupancy' && <p className="overview-chart-note"><BedDouble size={14} />Occupancy is estimated from stay dates at each period end against current bed capacity.</p>}
    </section>

    <section className="overview-kpi-grid" aria-label="Portfolio totals">
      <article className="overview-kpi turnover"><span><Wallet size={16} />TURNOVER</span><strong>{money(totals.turnover)}</strong><small>{metric === 'turnover' ? 'Collected since 2010' : 'Collected in this period'}</small></article>
      <article className="overview-kpi expenses"><span><CircleDollarSign size={16} />EXPENSES</span><strong>{money(totals.expenses)}</strong><small>{metric === 'turnover' ? 'Recorded and recurring costs since 2010' : 'Recorded and recurring costs'}</small></article>
      <article className={`overview-kpi profit ${totals.profit >= 0 ? 'positive' : 'negative'}`}><span>{totals.profit >= 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}NET PROFIT</span><strong>{money(totals.profit)}</strong><small>{metric === 'turnover' ? 'Turnover after expenses since 2010' : 'Turnover after expenses'}</small></article>
      <article className="overview-kpi occupancy"><span><BedDouble size={16} />BED OCCUPANCY</span><strong>{currentOccupancy}%</strong><small>Latest reporting period</small></article>
    </section>

    <ExpenseCategoryChart categories={expenseCategories} month={expenseMonth} monthOptions={monthOptions} onMonthChange={setExpenseMonth} loading={expenseChartLoading} error={expenseChartError} />
    {hostels.length > 0 && <section className="overview-insights" aria-labelledby="overview-insights-title" aria-busy={loading}>
      <div className="overview-insights-heading"><div><span className="overview-kicker">YOUR NEXT BEST MOVES</span><h2 id="overview-insights-title">Performance insights</h2><p>Signals follow the chart metric, category, hostel and reporting period.</p></div><span>{peerBenchmark ? `${peerBenchmark.peerHostelCount} city peers` : 'Portfolio view'}</span></div>
      {loading || error ? <div className="overview-insights-columns overview-insights-pending" role="status">
        <div className="overview-insight-column positive"><h3><Check size={16} /> Positives</h3><p>{loading ? 'Updating for this selection...' : 'Insights are unavailable right now.'}</p></div>
        <div className="overview-insight-column negative"><h3><AlertTriangle size={16} /> Needs attention</h3><p>{loading ? 'Updating for this selection...' : 'Refresh to try again.'}</p></div>
      </div> : <div className="overview-insights-columns">
        <div className="overview-insight-column positive"><h3><Check size={16} /> Positives</h3>{positiveSignals.length ? positiveSignals.map((signal, index) => <article className="overview-insight" key={`positive-${index}`}><strong>{signal.title}</strong><p>{signal.detail}</p></article>) : <p className="overview-insights-empty">No positive signals for this selection yet.</p>}</div>
        <div className="overview-insight-column negative"><h3><AlertTriangle size={16} /> Needs attention</h3>{negativeSignals.length ? negativeSignals.map((signal, index) => <article className="overview-insight" key={`negative-${index}`}><strong>{signal.title}</strong><p>{signal.detail}</p></article>) : <p className="overview-insights-empty">No issues flagged for this selection.</p>}</div>
      </div>}
      {!peerBenchmark && <p className="overview-benchmark-note">City comparisons appear when other active hostels in the same city have benchmark data.</p>}
    </section>}
    <footer className="overview-footnote"><CalendarRange size={14} />Recurring food and room costs are apportioned across the days in each period.</footer>
  </section>;
}

function categoryTotalForKey(rows, category) {
  return rows.reduce((sum, row) => sum + Number(row.categories[category] || 0), 0);
}
