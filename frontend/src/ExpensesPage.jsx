import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDownRight, CalendarDays, CircleDollarSign, Pencil, Plus, ReceiptText, Search, Trash2, X } from 'lucide-react';
import { api } from './api.js';
import { currentMonth, formatDateRange, localToday } from './dateRanges.js';
import './ExpensesPage.css';

const money = (value) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value || 0));
const daysAgo = (days) => { const date = new Date(); date.setDate(date.getDate() - days); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };

function ExpenseModal({ hostels, expense, onClose, onSaved }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    setSaving(true); setError('');
    const form = new FormData(event.currentTarget);
    const hostelId = expense?.hostelId || form.get('hostelId');
    const body = {
      category: String(form.get('category') || '').trim(),
      description: String(form.get('description') || '').trim(),
      amount: Number(form.get('amount')),
      expenseDate: form.get('expenseDate'),
      referenceNumber: String(form.get('referenceNumber') || '').trim() || null,
    };
    try {
      const path = `/hostels/${hostelId}/expenses${expense ? `/${expense.expenseId}` : ''}`;
      await api(path, { method: expense ? 'PUT' : 'POST', body });
      await onSaved();
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save this expense.');
    } finally {
      setSaving(false);
    }
  }

  return createPortal(<div className="expense-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="expense-modal" role="dialog" aria-modal="true" aria-label={expense ? 'Edit expense' : 'Add expense'}>
      <header><div><span className="section-kicker">EXPENSE LEDGER</span><h2>{expense ? 'Edit expense' : 'Add an expense'}</h2></div><button className="icon-button" aria-label="Close" onClick={onClose}><X size={18} /></button></header>
      <form className="expense-form" onSubmit={submit}>
        {!expense && <label><span>Hostel</span><select name="hostelId" required defaultValue={hostels[0]?.hostelId || ''}>{hostels.map((hostel) => <option key={hostel.hostelId} value={hostel.hostelId}>{hostel.hostelName}</option>)}</select></label>}
        {expense && <div className="expense-hostel-name"><span>Hostel</span><strong>{expense.hostelName}</strong></div>}
        <label><span>Category</span><input name="category" required maxLength="50" placeholder="Food, utilities, maintenance…" defaultValue={expense?.category || ''} /></label>
        <label className="expense-form-wide"><span>Description</span><input name="description" required maxLength="255" placeholder="What was this expense for?" defaultValue={expense?.description || ''} /></label>
        <label><span>Amount</span><input name="amount" type="number" min="0.01" step="0.01" required defaultValue={expense?.amount || ''} /></label>
        <label><span>Date</span><input name="expenseDate" type="date" required max={localToday()} defaultValue={expense?.expenseDate || localToday()} /></label>
        <label className="expense-form-wide"><span>Reference (optional)</span><input name="referenceNumber" maxLength="120" placeholder="Receipt or transaction number" defaultValue={expense?.referenceNumber || ''} /></label>
        {error && <p className="expense-form-error" role="alert">{error}</p>}
        <footer className="expense-form-actions"><button className="button button-muted" type="button" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : expense ? 'Save changes' : 'Save expense'}</button></footer>
      </form>
    </section>
  </div>, document.body);
}

export default function ExpensesPage({ hostels }) {
  const [allExpenses, setAllExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingDelete, setSavingDelete] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [month, setMonth] = useState(currentMonth());
  const [period, setPeriod] = useState('sixMonths');
  const [rangeFrom, setRangeFrom] = useState(daysAgo(6));
  const [rangeTo, setRangeTo] = useState(localToday());
  const [specificDate, setSpecificDate] = useState(localToday());
  const [hostelFilter, setHostelFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editingExpense, setEditingExpense] = useState(null);
  const [showAdd, setShowAdd] = useState(false);

  const loadExpenses = useCallback(async () => {
    if (!hostels.length) { setAllExpenses([]); setLoading(false); return; }
    setLoading(true); setError('');
    try {
      const results = await Promise.all(hostels.map(async (hostel) => {
        const entries = await api(`/hostels/${hostel.hostelId}/expenses?from=2010-01-01&to=${localToday()}`);
        return entries.map((expense) => ({ ...expense, hostelId: hostel.hostelId, hostelName: hostel.hostelName }));
      }));
      setAllExpenses(results.flat().sort((a, b) => Number(b.expenseId) - Number(a.expenseId) || b.expenseDate.localeCompare(a.expenseDate)));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load expenses.');
    } finally {
      setLoading(false);
    }
  }, [hostels]);

  useEffect(() => { void loadExpenses(); }, [loadExpenses]);

  const dateRange = useMemo(() => {
    if (period === 'date') return { from: specificDate, to: specificDate };
    if (period === 'week' || period === 'range') return { from: rangeFrom, to: rangeTo };
    if (period === 'sixMonths') return { from: daysAgo(182), to: localToday() };
    return { from: `${month}-01`, to: `${month}-${String(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()).padStart(2, '0')}` };
  }, [month, period, rangeFrom, rangeTo, specificDate]);
  const invalidRange = dateRange.from > dateRange.to;
  const filteredExpenses = useMemo(() => {
    if (invalidRange) return [];
    const term = search.trim().toLocaleLowerCase();
    return allExpenses.filter((expense) => expense.expenseDate >= dateRange.from && expense.expenseDate <= dateRange.to)
      .filter((expense) => hostelFilter === 'all' || String(expense.hostelId) === hostelFilter)
      .filter((expense) => !term || [expense.description, expense.category, expense.hostelName, expense.referenceNumber].some((value) => String(value || '').toLocaleLowerCase().includes(term)));
  }, [allExpenses, dateRange, hostelFilter, search, invalidRange]);
  const periodTotal = filteredExpenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  const periodLabel = formatDateRange(dateRange);
  const recentExpenses = allExpenses.slice(0, 5);

  async function deleteExpense(expense) {
    if (!window.confirm(`Delete “${expense.description}” (${money(expense.amount)})?`)) return;
    setSavingDelete(String(expense.expenseId)); setError(''); setNotice('');
    try {
      await api(`/hostels/${expense.hostelId}/expenses/${expense.expenseId}`, { method: 'DELETE' });
      setNotice('Expense deleted.');
      await loadExpenses();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete this expense.');
    } finally {
      setSavingDelete('');
    }
  }

  return <section className="expenses-page">
    <header className="expenses-page-heading"><div><span className="eyebrow">COST CONTROL</span><h1>Expenses</h1><p>Track hostel costs, compare periods, and keep every receipt in one place.</p></div><button className="button button-primary" type="button" disabled={!hostels.length} onClick={() => setShowAdd(true)}><Plus size={16} />Add expense</button></header>

    {error && <div className="expenses-feedback error" role="alert">{error}</div>}
    {notice && <div className="expenses-feedback success" role="status">{notice}</div>}

    <section className="recent-expenses-panel">
      <div className="expenses-section-heading"><div><span className="section-kicker">LATEST ACTIVITY</span><h2>Recent expenses</h2></div><span>{recentExpenses.length ? `Latest ${Math.min(recentExpenses.length, 5)} entries` : 'No entries yet'}</span></div>
      {loading ? <div className="expenses-loading">Loading recent entries…</div> : recentExpenses.length ? <div className="recent-expenses-list">{recentExpenses.map((expense) => <article className="recent-expense-row" key={expense.expenseId}><span className="recent-expense-icon"><ReceiptText size={17} /></span><div className="recent-expense-copy"><strong>{expense.description}</strong><small>{expense.category} · {expense.hostelName} · {expense.expenseDate}</small></div><b>{money(expense.amount)}</b></article>)}</div> : <div className="no-recent-expenses"><span><ReceiptText size={19} /></span><div><strong>No recent entries yet</strong><p>Add your first hostel expense to start building a clear spending history.</p></div><button className="button button-muted" type="button" disabled={!hostels.length} onClick={() => setShowAdd(true)}>Add first expense</button></div>}
    </section>

    <section className="expense-ledger-panel">
      <div className="expenses-section-heading ledger-heading"><div><span className="section-kicker">EXPENSE LEDGER</span><h2>{period === 'date' ? `Expenses on ${periodLabel}` : period === 'month' ? `Expenses in ${month}` : `${period === 'week' ? 'Week' : period === 'sixMonths' ? 'Last 6 months' : 'Date range'} · ${periodLabel}`}</h2><p>Recorded entries for the selected period.</p></div><div className="period-total"><small>PERIOD TOTAL</small><strong>{money(periodTotal)}</strong></div></div>
      <div className="expense-filter-toolbar">
        <label><span>Reporting period</span><select value={period} onChange={(event) => { setPeriod(event.target.value); if (event.target.value === 'date' && !specificDate) setSpecificDate(localToday()); }}><option value="sixMonths">Last 6 months</option><option value="month">Month</option><option value="week">Week range</option><option value="range">Date range</option><option value="date">Single date</option></select></label>
        {period === 'month' && <label><span>Month</span><input type="month" value={month} max={currentMonth()} onChange={(event) => setMonth(event.target.value || currentMonth())} /></label>}
        {(period === 'week' || period === 'range') && <div className="expense-date-range"><label><span>From</span><input type="date" max={localToday()} value={rangeFrom} onChange={(event) => setRangeFrom(event.target.value)} /></label><label><span>To</span><input type="date" max={localToday()} value={rangeTo} onChange={(event) => setRangeTo(event.target.value)} /></label></div>}
        {period === 'date' && <label><span>Specific date</span><input type="date" value={specificDate} max={localToday()} onChange={(event) => setSpecificDate(event.target.value)} /></label>}
        <label className="expense-search"><span>Search entries</span><div><Search size={15} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Category, description, hostel…" /></div></label>
        <label><span>Hostel</span><select value={hostelFilter} onChange={(event) => setHostelFilter(event.target.value)}><option value="all">All hostels</option>{hostels.map((hostel) => <option key={hostel.hostelId} value={hostel.hostelId}>{hostel.hostelName}</option>)}</select></label>
      </div>
      {invalidRange && <div className="expenses-feedback error" role="alert">Choose an end date that is on or after the start date.</div>}
      <div className="expense-table-wrap"><table className="expense-table"><thead><tr><th>Date</th><th>Hostel</th><th>Category</th><th>Description</th><th>Reference</th><th>Amount</th><th aria-label="Actions" /></tr></thead><tbody>
        {loading ? <tr><td className="expense-table-message" colSpan="7">Loading expenses…</td></tr> : filteredExpenses.length ? filteredExpenses.map((expense) => <tr key={expense.expenseId}><td>{expense.expenseDate}</td><td>{expense.hostelName}</td><td><span className="expense-category-pill">{expense.category}</span></td><td className="expense-description">{expense.description}</td><td>{expense.referenceNumber || '—'}</td><td className="expense-amount">{money(expense.amount)}</td><td><div className="expense-row-actions"><button type="button" aria-label={`Edit ${expense.description}`} onClick={() => setEditingExpense(expense)}><Pencil size={14} /></button><button type="button" aria-label={`Delete ${expense.description}`} disabled={savingDelete === String(expense.expenseId)} onClick={() => deleteExpense(expense)}><Trash2 size={14} /></button></div></td></tr>) : <tr><td className="expense-table-message" colSpan="7">No expenses recorded for this period.</td></tr>}
      </tbody></table></div>
    </section>

    {(showAdd || editingExpense) && <ExpenseModal hostels={hostels} expense={editingExpense} onClose={() => { setShowAdd(false); setEditingExpense(null); }} onSaved={async () => { setNotice(editingExpense ? 'Expense updated.' : 'Expense added.'); await loadExpenses(); }} />}
  </section>;
}
