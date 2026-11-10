import { createPortal } from 'react-dom';
import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, BedDouble, CircleDollarSign, Pencil, Sparkles, Trash2, X } from 'lucide-react';
import { statusLabels } from '../../data/hostelData';
import { hostelService } from '../../services/api';

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const today = () => new Date().toISOString().slice(0, 10);
const isDemo = () => !localStorage.getItem('hkb_token') || localStorage.getItem('hkb_token') === 'mock-jwt-token';
const paymentBalance = (entry) => entry.cycles.length
  ? entry.cycles.reduce((total, cycle) => total + Number(cycle.balance || 0), 0)
  : Number(entry.tenant.dues || 0);

const emptyProfile = {
  fullName: '', phone: '', email: '', profileImageUrl: '', emergencyContactName: '',
  emergencyContactPhone: '', identityDocumentType: '', identityDocumentNumber: '', status: 'ACTIVE',
};

export default function BedPanel({ hostel, floor, room, bed, onClose, onRemoveTenant, onDataChanged }) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [editProfile, setEditProfile] = useState(null);
  const [editError, setEditError] = useState('');
  const [paymentEntry, setPaymentEntry] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(today());
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const reduceMotion = useReducedMotion();
  if (!bed) return null;
  const available = bed.status === 'available';
  const setProfileValue = (field, value) => setEditProfile((current) => ({ ...current, [field]: value }));

  const removeTenant = async () => {
    setBusy(true);
    setError('');
    try {
      await onRemoveTenant(bed);
    } catch (removeError) {
      setError(removeError.message || 'Could not exit this tenant.');
      setBusy(false);
    }
  };

  const openEdit = async () => {
    setBusy(true);
    setEditError('');
    try {
      const tenants = await hostelService.getTenants([hostel]);
      const tenant = tenants.find((item) => String(item.hostellerId) === String(bed.tenant?.hostellerId));
      if (!tenant) throw new Error('Tenant details could not be loaded.');
      setEditProfile({
        ...emptyProfile,
        fullName: tenant.fullName || bed.tenant?.name || '',
        phone: tenant.phone || bed.tenant?.phone || '',
        email: tenant.email || '',
        profileImageUrl: tenant.profileImageUrl || '',
        emergencyContactName: tenant.emergencyContactName || '',
        emergencyContactPhone: tenant.emergencyContactPhone || '',
        identityDocumentType: tenant.identityDocumentType || '',
        identityDocumentNumber: tenant.identityDocumentNumber || '',
        status: tenant.status || 'ACTIVE',
      });
    } catch (editLoadError) {
      setEditError(editLoadError.message);
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setEditError('');
    try {
      await hostelService.updateHosteller(bed.tenant.hostellerId, editProfile);
      await onDataChanged?.();
      setEditProfile(null);
    } catch (saveError) {
      setEditError(saveError.message);
    } finally {
      setBusy(false);
    }
  };

  const openPayment = async () => {
    setBusy(true);
    setPaymentError('');
    try {
      const entries = await hostelService.getPaymentLedger([hostel]);
      const entry = entries.find((item) => String(item.tenant.admissionId) === String(bed.tenant?.admissionId));
      if (!entry) throw new Error('Payment account could not be found.');
      const balance = paymentBalance(entry);
      if (balance <= 0) throw new Error('This tenant has no outstanding balance.');
      if (!isDemo() && !entry.cycles.some((cycle) => Number(cycle.balance) > 0)) {
        throw new Error('Issue a monthly bill on Payments & Dues before recording a payment.');
      }
      setPaymentEntry(entry);
      const cycle = entry.cycles.find((item) => Number(item.balance) > 0);
      setPaymentAmount(String(cycle?.balance || balance));
      setPaymentDate(today());
      setPaymentMethod('UPI');
      setReferenceNumber('');
      setPaymentNotes('');
    } catch (paymentLoadError) {
      setPaymentError(paymentLoadError.message);
    } finally {
      setBusy(false);
    }
  };

  const savePayment = async (event) => {
    event.preventDefault();
    if (!paymentEntry) return;
    const amount = Number(paymentAmount);
    const balance = paymentBalance(paymentEntry);
    if (!Number.isFinite(amount) || amount <= 0 || amount > balance) {
      setPaymentError(`Enter an amount between ₹0.01 and ${money(balance)}.`);
      return;
    }

    setBusy(true);
    setPaymentError('');
    try {
      if (isDemo()) {
        const receipt = {
          paymentId: `demo-payment-${Date.now()}`,
          amount,
          paymentDate,
          paymentMethod,
          referenceNumber,
          notes: paymentNotes,
        };
        const savedReceipts = JSON.parse(localStorage.getItem('hkb_mock_payments') || '{}');
        savedReceipts[paymentEntry.key] = [...(savedReceipts[paymentEntry.key] || []), receipt];
        localStorage.setItem('hkb_mock_payments', JSON.stringify(savedReceipts));
      } else {
        const cycle = paymentEntry.cycles.find((item) => Number(item.balance) > 0);
        if (!cycle) throw new Error('Issue a monthly bill before recording a payment.');
        await hostelService.recordPayment(
          paymentEntry.hostel.id,
          paymentEntry.tenant.admissionId,
          cycle.billingCycleId,
          { amount, paymentDate, paymentMethod, referenceNumber, notes: paymentNotes },
        );
      }
      await onDataChanged?.();
      setPaymentEntry(null);
    } catch (saveError) {
      setPaymentError(saveError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    createPortal(<motion.div
      className="drawer-backdrop"
      initial={reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
      onClick={onClose}
    >
      <motion.aside
        className="bed-drawer"
        initial={reduceMotion ? false : { x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', stiffness: 280, damping: 30 }}
        onClick={(event) => event.stopPropagation()}
      >
        <button className="drawer-close" onClick={onClose} aria-label="Close drawer">
          <X size={19} />
        </button>
        <div className="drawer-top">
          <span className={`drawer-status ${bed.status}`}>
            <i /> {statusLabels[bed.status] || bed.status}
          </span>
          <span className="drawer-location">
            {hostel.name} / {floor.shortName}
          </span>
        </div>
        <div className="drawer-title">
          <div className="bed-icon">
            <BedDouble size={25} />
          </div>
          <div>
            <span>BED {bed.id}</span>
            <h2>Room {room.number}</h2>
          </div>
        </div>

        {available ? (
          <div className="available-message">
            <Sparkles size={21} />
            <h3>Ready to fill</h3>
            <p>This bed is available for a new tenant. It has been cleaned and is ready for move-in.</p>
            <button className="primary-button" type="button">Add tenant</button>
          </div>
        ) : (
          <>
            <div className="tenant-profile">
              <img src={bed.tenant?.avatar} alt={bed.tenant?.name || 'Tenant'} />
              <div>
                <h3>{bed.tenant?.name}</h3>
                <p>{bed.tenant?.phone}</p>
              </div>
            </div>
            <div className="drawer-section">
              <span className="section-kicker">TENANT DETAILS</span>
              <div className="detail-list">
                <div><span>Joined on</span><strong>{bed.tenant?.joined}</strong></div>
                <div><span>Vacating on</span><strong className={bed.status === 'vacating' ? 'warning-text' : ''}>{bed.tenant?.vacates}</strong></div>
                <div><span>Monthly fee</span><strong>{bed.tenant?.fee}</strong></div>
              </div>
            </div>
            <div className="drawer-section payment-section">
              <div className="payment-heading">
                <span className="section-kicker">PAYMENT STATUS</span>
                <span className={`payment-pill ${bed.tenant?.dues ? 'pending' : 'paid'}`}>
                  {bed.tenant?.dues ? 'Pending' : 'Up to date'}
                </span>
              </div>
              {bed.tenant?.dues ? (
                <div className="dues-highlight">
                  <span>Outstanding dues</span>
                  <strong>{money(bed.tenant.dues)}</strong>
                  <small>Next due: {bed.tenant.nextDue}</small>
                </div>
              ) : (
                <p className="paid-copy">All payments are up to date. Next payment due on {bed.tenant?.nextDue}.</p>
              )}
            </div>
            {error && <p className="inline-error" role="alert">{error}</p>}
            <div className="bed-tenant-actions">
              <button className="secondary-button" type="button" disabled={busy} onClick={openEdit}><Pencil size={14} /> Edit details</button>
              {bed.tenant?.dues > 0 && <button className="primary-button" type="button" disabled={busy} onClick={openPayment}><CircleDollarSign size={15} /> Record payment</button>}
            </div>
            {editError && !editProfile && <p className="inline-error" role="alert">{editError}</p>}
            <button className="danger-button full-width" type="button" disabled={busy} onClick={() => setConfirmRemove(true)}>
              <Trash2 size={15} /> Exit tenant
            </button>
            {confirmRemove && (
              <div className="tenant-remove-confirm" role="alertdialog" aria-labelledby="remove-tenant-title">
                <span className="danger-icon"><AlertTriangle size={18} /></span>
                <h3 id="remove-tenant-title">Exit {bed.tenant?.name}?</h3>
                <p>This ends the current admission and marks the profile inactive. Payment and admission history will be retained.</p>
                {error && <p className="inline-error" role="alert">{error}</p>}
                <div className="dialog-actions">
                  <button className="secondary-button" type="button" disabled={busy} onClick={() => setConfirmRemove(false)}>Cancel</button>
                  <button className="danger-button" type="button" disabled={busy} onClick={removeTenant}>{busy ? 'Exiting...' : 'Confirm exit'}</button>
                </div>
              </div>
            )}
          </>
        )}
      </motion.aside>

      {editProfile && createPortal(
        <div className="dialog-backdrop" onClick={(event) => { event.stopPropagation(); if (!busy) setEditProfile(null); }}>
          <motion.section className="app-dialog" role="dialog" aria-modal="true" aria-labelledby="bed-tenant-edit-title" initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }} onClick={(event) => event.stopPropagation()}>
            <button className="dialog-close" type="button" aria-label="Close edit form" disabled={busy} onClick={() => setEditProfile(null)}><X size={18} /></button>
            <span className="section-kicker">HOSTELLER PROFILE</span>
            <h2 id="bed-tenant-edit-title">Edit details</h2>
            <p>{hostel.name} · Room {room.number} · Bed {bed.id}</p>
            <form className="settings-form" onSubmit={saveEdit}>
              <label><span>Full name</span><input required maxLength="120" value={editProfile.fullName} onChange={(event) => setProfileValue('fullName', event.target.value)} /></label>
              <label><span>Phone number</span><input required type="tel" pattern="^\\+?[1-9][0-9]{7,14}$" value={editProfile.phone} onChange={(event) => setProfileValue('phone', event.target.value)} /></label>
              <label><span>Email</span><input type="email" value={editProfile.email} onChange={(event) => setProfileValue('email', event.target.value)} /></label>
              <label><span>Status</span><select value={editProfile.status} onChange={(event) => setProfileValue('status', event.target.value)}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label>
              <label><span>Emergency contact</span><input value={editProfile.emergencyContactName} onChange={(event) => setProfileValue('emergencyContactName', event.target.value)} /></label>
              <label><span>Emergency phone</span><input type="tel" value={editProfile.emergencyContactPhone} onChange={(event) => setProfileValue('emergencyContactPhone', event.target.value)} /></label>
              <label><span>Identity document type</span><input value={editProfile.identityDocumentType} onChange={(event) => setProfileValue('identityDocumentType', event.target.value)} /></label>
              <label><span>Identity document number</span><input value={editProfile.identityDocumentNumber} onChange={(event) => setProfileValue('identityDocumentNumber', event.target.value)} /></label>
              {editError && <p className="inline-error field-wide" role="alert">{editError}</p>}
              <div className="dialog-actions field-wide"><button className="secondary-button" type="button" disabled={busy} onClick={() => setEditProfile(null)}>Cancel</button><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save profile'}</button></div>
            </form>
          </motion.section>
        </div>,
        document.body,
      )}

      {paymentError && !paymentEntry && createPortal(
        <div className="dialog-backdrop" onClick={(event) => { event.stopPropagation(); setPaymentError(''); }}>
          <motion.section className="app-dialog" role="alertdialog" aria-modal="true" aria-labelledby="bed-payment-error-title" initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }} onClick={(event) => event.stopPropagation()}>
            <button className="dialog-close" type="button" aria-label="Close payment message" onClick={() => setPaymentError('')}><X size={18} /></button>
            <h2 id="bed-payment-error-title">Unable to record payment</h2>
            <p role="alert">{paymentError}</p>
            <div className="dialog-actions"><button className="primary-button" type="button" onClick={() => setPaymentError('')}>Close</button></div>
          </motion.section>
        </div>,
        document.body,
      )}

      {paymentEntry && createPortal(
        <div className="dialog-backdrop" onClick={(event) => { event.stopPropagation(); if (!busy) setPaymentEntry(null); }}>
          <motion.section className="app-dialog" role="dialog" aria-modal="true" aria-labelledby="bed-payment-title" initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }} onClick={(event) => event.stopPropagation()}>
            <button className="dialog-close" type="button" aria-label="Close payment form" disabled={busy} onClick={() => setPaymentEntry(null)}><X size={18} /></button>
            <span className="section-kicker">RECEIPT ENTRY</span>
            <h2 id="bed-payment-title">Record payment</h2>
            <p>{paymentEntry.tenant.name} · {hostel.name} · Room {room.number}</p>
            <div className="dialog-balance"><span>Remaining balance</span><strong>{money(paymentBalance(paymentEntry))}</strong></div>
            <form className="settings-form" onSubmit={savePayment}>
              <label><span>Amount (₹)</span><input type="number" min="0.01" max={paymentBalance(paymentEntry)} step="0.01" required value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} /></label>
              <label><span>Payment date</span><input type="date" max={today()} required value={paymentDate} onChange={(event) => setPaymentDate(event.target.value)} /></label>
              <label><span>Method</span><select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option value="UPI">UPI</option><option value="CASH">Cash</option><option value="BANK_TRANSFER">Bank transfer</option><option value="CARD">Card</option><option value="OTHER">Other</option></select></label>
              <label><span>Reference number</span><input value={referenceNumber} maxLength="120" onChange={(event) => setReferenceNumber(event.target.value)} /></label>
              <label className="field-wide"><span>Notes</span><textarea rows="2" maxLength="500" value={paymentNotes} onChange={(event) => setPaymentNotes(event.target.value)} /></label>
              {paymentError && <p className="inline-error field-wide" role="alert">{paymentError}</p>}
              <div className="dialog-actions field-wide"><button className="secondary-button" type="button" disabled={busy} onClick={() => setPaymentEntry(null)}>Cancel</button><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save receipt'}</button></div>
            </form>
          </motion.section>
        </div>,
        document.body,
      )}
    </motion.div>, document.body)
  );
}
