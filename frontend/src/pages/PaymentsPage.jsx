import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { ArrowDownToLine, CircleDollarSign, FilePlus2, ReceiptText, X } from 'lucide-react';
import Topbar from '../components/layout/Topbar';
import { hostelService } from '../services/api';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const today = () => new Date().toISOString().slice(0, 10);
const isDemo = () => !localStorage.getItem('hkb_token') || localStorage.getItem('hkb_token') === 'mock-jwt-token';

const getBalance = (entry) => entry.cycles.length
  ? entry.cycles.reduce((total, cycle) => total + Number(cycle.balance || 0), 0)
  : Number(entry.tenant.dues || 0);

export default function PaymentsPage({ hostels, onBack, onOpenMenu, owner }) {
  const [ledger, setLedger] = useState([]);
  const [hostelFilter, setHostelFilter] = useState('all');
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(today());
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [busyKey, setBusyKey] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const reload = async () => setLedger(await hostelService.getPaymentLedger(hostels));
  useEffect(() => {
    let active = true;
    hostelService.getPaymentLedger(hostels).then((items) => {
      if (active) setLedger(items);
    });
    return () => { active = false; };
  }, [hostels]);

  const filteredLedger = useMemo(() => hostelFilter === 'all'
    ? ledger
    : ledger.filter((entry) => String(entry.hostel.id) === hostelFilter), [ledger, hostelFilter]);
  const totalOutstanding = filteredLedger.reduce((sum, entry) => sum + getBalance(entry), 0);
  const totalReceipts = filteredLedger.reduce((sum, entry) => sum
    + entry.payments.reduce((paymentSum, payment) => paymentSum + Number(payment.amount || 0), 0), 0);
  const receipts = filteredLedger.flatMap((entry) => entry.payments.map((payment) => ({
    ...payment,
    tenantName: entry.tenant.name,
    hostelName: entry.hostel.name,
    roomNumber: entry.room.number,
  }))).sort((first, second) => String(second.paymentDate).localeCompare(String(first.paymentDate)));

  const openPayment = (entry) => {
    setSelectedEntry(entry);
    const cycle = entry.cycles.find((item) => Number(item.balance) > 0);
    setAmount(String(cycle?.balance || getBalance(entry) || ''));
    setPaymentDate(today());
    setPaymentMethod('UPI');
    setReferenceNumber('');
    setNotes('');
    setError('');
  };

  const issueBill = async (entry) => {
    const now = new Date();
    const billingPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const dueDate = entry.tenant.nextDue >= billingPeriod ? entry.tenant.nextDue : today();
    setBusyKey(entry.key);
    setNotice('');
    setError('');
    try {
      await hostelService.issueBillingCycle(entry.hostel.id, entry.tenant.admissionId, { billingPeriod, dueDate });
      await reload();
      setNotice(`Monthly bill issued for ${entry.tenant.name}.`);
    } catch (issueError) {
      setError(issueError.message);
    } finally {
      setBusyKey(null);
    }
  };

  const submitPayment = async (event) => {
    event.preventDefault();
    if (!selectedEntry) return;
    const value = Number(amount);
    const balance = getBalance(selectedEntry);
    if (!Number.isFinite(value) || value <= 0 || value > balance) {
      setError(`Enter an amount between ₹0.01 and ${money(balance)}.`);
      return;
    }
    setBusyKey(selectedEntry.key);
    setError('');
    try {
      if (isDemo()) {
        const receipt = {
          paymentId: `demo-payment-${Date.now()}`,
          amount: value,
          paymentDate,
          paymentMethod,
          referenceNumber,
          notes,
        };
        const savedReceipts = JSON.parse(localStorage.getItem('hkb_mock_payments') || '{}');
        savedReceipts[selectedEntry.key] = [...(savedReceipts[selectedEntry.key] || []), receipt];
        localStorage.setItem('hkb_mock_payments', JSON.stringify(savedReceipts));
        setLedger((current) => current.map((entry) => entry.key !== selectedEntry.key ? entry : {
          ...entry,
          tenant: { ...entry.tenant, dues: Math.max(0, getBalance(entry) - value) },
          payments: [...entry.payments, receipt],
        }));
      } else {
        const cycle = selectedEntry.cycles.find((item) => Number(item.balance) > 0);
        if (!cycle) throw new Error('Issue a monthly bill before recording a payment.');
        await hostelService.recordPayment(
          selectedEntry.hostel.id,
          selectedEntry.tenant.admissionId,
          cycle.billingCycleId,
          { amount: value, paymentDate, paymentMethod, referenceNumber, notes },
        );
        await reload();
      }
      setNotice(`Payment recorded for ${selectedEntry.tenant.name}.`);
      setSelectedEntry(null);
    } catch (paymentError) {
      setError(paymentError.message);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="page">
      <Topbar title="Payments & Dues" onBack={onBack} onOpenMenu={onOpenMenu} owner={owner} />
      <main className="content payments-content">
        <div className="eyebrow">COLLECTIONS</div>
        <div className="page-heading">
          <div>
            <h1>Payments & dues</h1>
            <p>Review outstanding balances and record tenant receipts.</p>
          </div>
          <label className="ledger-filter">
            <span>HOSTEL</span>
            <select value={hostelFilter} onChange={(event) => setHostelFilter(event.target.value)}>
              <option value="all">All hostels</option>
              {hostels.map((hostel) => <option key={hostel.id} value={hostel.id}>{hostel.name}</option>)}
            </select>
          </label>
        </div>

        <div className="ledger-summary">
          <section><span className="ledger-summary-icon due"><ArrowDownToLine size={18} /></span><div><small>Outstanding</small><strong>{money(totalOutstanding)}</strong></div></section>
          <section><span className="ledger-summary-icon receipt"><ReceiptText size={18} /></span><div><small>Recorded receipts</small><strong>{money(totalReceipts)}</strong></div></section>
          <section><span className="ledger-summary-icon people"><CircleDollarSign size={18} /></span><div><small>Accounts with dues</small><strong>{filteredLedger.filter((entry) => getBalance(entry) > 0).length}</strong></div></section>
        </div>

        {notice && <div className="inline-notice" role="status">{notice}</div>}
        {error && !selectedEntry && <div className="inline-error" role="alert">{error}</div>}

        <section className="ledger-section">
          <div className="ledger-section-head"><div><span className="section-kicker">TENANT ACCOUNTS</span><h2>Balances & collection</h2></div><span>{filteredLedger.length} records</span></div>
          {filteredLedger.length ? (
            <div className="ledger-table-wrap">
              <table className="ledger-table">
                <thead><tr><th>Tenant / room</th><th>Hostel</th><th>Monthly fee</th><th>Outstanding</th><th>Next due</th><th aria-label="Actions" /></tr></thead>
                <tbody>
                  {filteredLedger.map((entry) => {
                    const balance = getBalance(entry);
                    const openCycle = entry.cycles.some((cycle) => Number(cycle.balance) > 0);
                    const shouldIssueBill = !isDemo() && !entry.cycles.length && entry.tenant.monthlyFee > 0;
                    return (
                      <tr key={entry.key}>
                        <td><strong>{entry.tenant.name}</strong><small>Room {entry.room.number} · Bed {entry.bed.id}</small></td>
                        <td>{entry.hostel.name}</td>
                        <td>{money(entry.tenant.monthlyFee)}</td>
                        <td><strong className={balance > 0 ? 'due-value' : 'paid-text'}>{money(balance)}</strong></td>
                        <td>{entry.tenant.nextDue || '—'}</td>
                        <td className="ledger-actions">
                          {balance > 0 && (openCycle || isDemo()) && <button className="small-action-button" type="button" onClick={() => openPayment(entry)}>Record payment</button>}
                          {shouldIssueBill && <button className="small-action-button secondary" type="button" disabled={busyKey === entry.key} onClick={() => issueBill(entry)}><FilePlus2 size={14} /> {busyKey === entry.key ? 'Issuing...' : 'Issue bill'}</button>}
                          {balance <= 0 && <span className="settled-label">Settled</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-hostels">No active tenant accounts for this filter.</div>
          )}
        </section>

        <section className="ledger-section receipt-section">
          <div className="ledger-section-head"><div><span className="section-kicker">PAYMENT HISTORY</span><h2>Recent receipts</h2></div><span>{receipts.length} receipts</span></div>
          {receipts.length ? (
            <div className="receipt-list">{receipts.slice(0, 8).map((receipt) => (
              <div className="receipt-row" key={receipt.paymentId}>
                <span className="receipt-mark"><ReceiptText size={16} /></span>
                <div><strong>{receipt.tenantName}</strong><small>{receipt.hostelName} · Room {receipt.roomNumber} · {receipt.paymentDate}</small></div>
                <span className="receipt-method">{String(receipt.paymentMethod).replaceAll('_', ' ')}</span>
                <strong>{money(receipt.amount)}</strong>
              </div>
            ))}</div>
          ) : (
            <div className="empty-hostels">Recorded payments will appear here.</div>
          )}
        </section>
      </main>

      {selectedEntry && (
        createPortal(<div className="dialog-backdrop" onClick={() => setSelectedEntry(null)}>
          <motion.section className="app-dialog" role="dialog" aria-modal="true" aria-labelledby="payment-dialog-title" initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }} onClick={(event) => event.stopPropagation()}>
            <button className="dialog-close" type="button" aria-label="Close payment form" onClick={() => setSelectedEntry(null)}><X size={18} /></button>
            <span className="section-kicker">RECEIPT ENTRY</span>
            <h2 id="payment-dialog-title">Record payment</h2>
            <p>{selectedEntry.tenant.name} · {selectedEntry.hostel.name} · Room {selectedEntry.room.number}</p>
            <div className="dialog-balance"><span>Remaining balance</span><strong>{money(getBalance(selectedEntry))}</strong></div>
            <form className="settings-form" onSubmit={submitPayment}>
              <label><span>Amount (₹)</span><input type="number" min="0.01" max={getBalance(selectedEntry)} step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
              <label><span>Payment date</span><input type="date" max={today()} required value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} /></label>
              <label><span>Method</span><select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option value="UPI">UPI</option><option value="CASH">Cash</option><option value="BANK_TRANSFER">Bank transfer</option><option value="CARD">Card</option><option value="OTHER">Other</option></select></label>
              <label><span>Reference number</span><input value={referenceNumber} maxLength="120" onChange={(event) => setReferenceNumber(event.target.value)} /></label>
              <label className="field-wide"><span>Notes</span><textarea rows="2" maxLength="500" value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
              {error && <p className="inline-error field-wide" role="alert">{error}</p>}
              <div className="dialog-actions field-wide"><button className="secondary-button" type="button" onClick={() => setSelectedEntry(null)}>Cancel</button><button className="primary-button" type="submit" disabled={busyKey === selectedEntry.key}>{busyKey === selectedEntry.key ? 'Saving...' : 'Save receipt'}</button></div>
            </form>
          </motion.section>
        </div>, document.body)
      )}
    </div>
  );
}