import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { Search, UserRound, X } from 'lucide-react';
import Topbar from '../components/layout/Topbar';
import { hostelService } from '../services/api';

const emptyProfile = {
  fullName: '', phone: '', email: '', profileImageUrl: '', emergencyContactName: '',
  emergencyContactPhone: '', identityDocumentType: '', identityDocumentNumber: '', status: 'ACTIVE',
};

export default function TenantsPage({ hostels, onBack, onOpenMenu, onDataChanged, owner }) {
  const [tenants, setTenants] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [selected, setSelected] = useState(null);
  const [profile, setProfile] = useState(emptyProfile);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedBedTenant, setSelectedBedTenant] = useState(null);
  const [notice, setNotice] = useState('');
  const [tenantToExit, setTenantToExit] = useState(null);

  const reload = async (currentHostels = hostels) => setTenants(await hostelService.getTenants(currentHostels));
  useEffect(() => {
    let active = true;
    hostelService.getTenants(hostels).then((items) => {
      if (active) setTenants(items);
    });
    return () => { active = false; };
  }, [hostels]);
  const visibleTenants = useMemo(() => tenants.filter((tenant) => {
    const matchesStatus = statusFilter === 'ALL' || tenant.status === statusFilter;
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [tenant.fullName, tenant.phone, tenant.email, tenant.hostelName, tenant.roomNumber]
      .some((value) => String(value || '').toLowerCase().includes(query));
    return matchesStatus && matchesSearch;
  }), [tenants, search, statusFilter]);

  const editTenant = (tenant) => {
    setSelected(tenant);
    setProfile({
      ...emptyProfile,
      fullName: tenant.fullName || '',
      phone: tenant.phone || '',
      email: tenant.email || '',
      profileImageUrl: tenant.profileImageUrl || '',
      emergencyContactName: tenant.emergencyContactName || '',
      emergencyContactPhone: tenant.emergencyContactPhone || '',
      identityDocumentType: tenant.identityDocumentType || '',
      identityDocumentNumber: tenant.identityDocumentNumber || '',
      status: tenant.status || 'ACTIVE',
    });
    setError('');
  };

  const saveTenant = async (event) => {
    event.preventDefault();
    if (!selected?.hostellerId) {
      setError('This sample hosteller cannot be saved because it has no backend record.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await hostelService.updateHosteller(selected.hostellerId, profile);
      await reload();
      await onDataChanged?.();
      setSelected(null);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy(false);
    }
  };

  const exitTenant = async () => {
    if (!tenantToExit?.hostelId || !tenantToExit.admissionId || !tenantToExit.hostellerId) return;
    setBusy(true);
    setError('');
    try {
      await hostelService.checkoutTenant(tenantToExit.hostelId, tenantToExit.admissionId, tenantToExit.hostellerId);
      const currentHostels = await onDataChanged?.();
      await reload(currentHostels || hostels);
      setNotice(`${tenantToExit.fullName} has exited the hostel.`);
      setTenantToExit(null);
    } catch (exitError) {
      setError(exitError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <Topbar title="Tenants" onBack={onBack} onOpenMenu={onOpenMenu} owner={owner} />
      <main className="content tenants-content">
        <div className="eyebrow">PEOPLE</div>
        <div className="page-heading">
          <div><h1>Hostellers</h1><p>Manage the people assigned to rooms across your hostels.</p></div>
        </div>

        <div className="tenant-toolbar">
          <label className="tenant-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, phone, hostel" /></label>
          <div className="tenant-status-tabs" role="group" aria-label="Hosteller status">
            {[['ACTIVE', 'Active'], ['INACTIVE', 'Inactive'], ['ALL', 'All']].map(([value, label]) => (
              <button className={statusFilter === value ? 'active' : ''} type="button" key={value} onClick={() => setStatusFilter(value)}>{label}</button>
            ))}
          </div>
        </div>

        {notice && <div className="inline-notice" role="status">{notice}</div>}
        {error && !selected && <div className="inline-error" role="alert">{error}</div>}
        <div className="tenant-table-wrap">
          <table className="tenant-table">
            <thead><tr><th>Hosteller</th><th>Hostel / room</th><th>Contact</th><th>Balance</th><th>Status</th><th>Bed details</th><th>Exit</th><th>Edit details</th></tr></thead>
            <tbody>
              {visibleTenants.map((tenant) => {
                return (
                  <tr key={tenant.hostellerId}>
                    <td><div className="tenant-name-cell"><span className="tenant-avatar"><UserRound size={17} /></span><strong>{tenant.fullName}</strong></div></td>
                    <td>{tenant.hostelName ? <>{tenant.hostelName}<small>Room {tenant.roomNumber} · Bed {tenant.bedNumber}</small></> : 'Not currently admitted'}</td>
                    <td>{tenant.phone}<small>{tenant.email || 'No email'}</small></td>
                    <td className={tenant.dues > 0 ? 'due-value' : 'paid-text'}>{tenant.dues ? `₹${Number(tenant.dues).toLocaleString('en-IN')}` : 'Clear'}</td>
                    <td><span className={`tenant-status ${String(tenant.status).toLowerCase()}`}>{tenant.status}</span></td>
                    <td className="tenant-actions">{tenant.hostelName ? <button className="text-button" type="button" onClick={() => setSelectedBedTenant(tenant)}>Bed details</button> : '—'}</td>
                    <td className="tenant-actions">
                      {tenant.hostelId && tenant.admissionId && tenant.hostellerId
                        ? <button className="text-button danger-text" type="button" disabled={busy} onClick={() => setTenantToExit(tenant)}>Exit</button>
                        : '—'}
                    </td>
                    <td className="tenant-actions"><button className="text-button" type="button" onClick={() => editTenant(tenant)}>Edit details</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!visibleTenants.length && <div className="empty-hostels">No hostellers match this view.</div>}
        </div>
      </main>

      {selected && (
        createPortal(<div className="dialog-backdrop" onClick={() => setSelected(null)}>
          <motion.section className="app-dialog" role="dialog" aria-modal="true" aria-labelledby="tenant-edit-title" initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }} onClick={(event) => event.stopPropagation()}>
            <button className="dialog-close" type="button" aria-label="Close hosteller form" onClick={() => setSelected(null)}><X size={18} /></button>
            <span className="section-kicker">HOSTELLER PROFILE</span>
            <h2 id="tenant-edit-title">Edit details</h2>
            <p>{selected.hostelName ? `${selected.hostelName} · Room ${selected.roomNumber}` : 'No active room assignment'}</p>
            <form className="settings-form" onSubmit={saveTenant}>
              <label><span>Full name</span><input required maxLength="120" value={profile.fullName} onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} /></label>
              <label><span>Phone number</span><input required type="tel" pattern="^\+?[1-9][0-9]{7,14}$" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} /></label>
              <label><span>Email</span><input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label>
              <label><span>Status</span><select value={profile.status} onChange={(event) => setProfile({ ...profile, status: event.target.value })}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label>
              <label><span>Emergency contact</span><input value={profile.emergencyContactName} onChange={(event) => setProfile({ ...profile, emergencyContactName: event.target.value })} /></label>
              <label><span>Emergency phone</span><input type="tel" value={profile.emergencyContactPhone} onChange={(event) => setProfile({ ...profile, emergencyContactPhone: event.target.value })} /></label>
              <label><span>Identity document type</span><input value={profile.identityDocumentType} onChange={(event) => setProfile({ ...profile, identityDocumentType: event.target.value })} /></label>
              <label><span>Identity document number</span><input value={profile.identityDocumentNumber} onChange={(event) => setProfile({ ...profile, identityDocumentNumber: event.target.value })} /></label>
              {error && <p className="inline-error field-wide" role="alert">{error}</p>}
              <div className="dialog-actions field-wide"><button className="secondary-button" type="button" onClick={() => setSelected(null)}>Cancel</button><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Saving...' : 'Save profile'}</button></div>
            </form>
          </motion.section>
        </div>, document.body)
      )}

      {selectedBedTenant && createPortal(
        <div className="dialog-backdrop" onClick={() => setSelectedBedTenant(null)}>
          <motion.section className="app-dialog" role="dialog" aria-modal="true" aria-labelledby="tenant-bed-title" initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }} onClick={(event) => event.stopPropagation()}>
            <button className="dialog-close" type="button" aria-label="Close bed details" onClick={() => setSelectedBedTenant(null)}><X size={18} /></button>
            <span className="section-kicker">BED DETAILS</span>
            <h2 id="tenant-bed-title">{selectedBedTenant.fullName}</h2>
            <p>{selectedBedTenant.hostelName || 'Hostel assignment'}</p>
            <div className="detail-list">
              <div><span>Floor</span><strong>{selectedBedTenant.floorName || '—'}</strong></div>
              <div><span>Room</span><strong>{selectedBedTenant.roomNumber || '—'}</strong></div>
              <div><span>Bed</span><strong>{selectedBedTenant.bedNumber || '—'}</strong></div>
              <div><span>Monthly fee</span><strong>{selectedBedTenant.monthlyFee || '—'}</strong></div>
              <div><span>Bed status</span><strong>{selectedBedTenant.bedStatus || '—'}</strong></div>
            </div>
          </motion.section>
        </div>,
        document.body,
      )}

      {tenantToExit && createPortal(
        <div className="dialog-backdrop" onClick={() => !busy && setTenantToExit(null)}>
          <motion.section className="app-dialog" role="alertdialog" aria-modal="true" aria-labelledby="tenant-exit-title" initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 26 }} onClick={(event) => event.stopPropagation()}>
            <button className="dialog-close" type="button" aria-label="Close exit confirmation" disabled={busy} onClick={() => setTenantToExit(null)}><X size={18} /></button>
            <span className="section-kicker">HOSTELLER EXIT</span>
            <h2 id="tenant-exit-title">Exit {tenantToExit.fullName}?</h2>
            <p>This ends the current admission and frees the assigned bed. Payment and admission history will be retained.</p>
            {error && <p className="inline-error" role="alert">{error}</p>}
            <div className="dialog-actions"><button className="secondary-button" type="button" disabled={busy} onClick={() => setTenantToExit(null)}>Cancel</button><button className="danger-button" type="button" disabled={busy} onClick={exitTenant}>{busy ? 'Exiting...' : 'Confirm exit'}</button></div>
          </motion.section>
        </div>,
        document.body,
      )}
    </div>
  );
}