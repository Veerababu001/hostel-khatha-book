import { useEffect, useState } from 'react';
import { AlertTriangle, Building2, Moon, Sun, UserRound, X } from 'lucide-react';
import Topbar from '../components/layout/Topbar';
import { authService, hostelService } from '../services/api';

const moneyInput = (value) => Number(value || 0);

export default function SettingsPage({ hostels, owner, theme, onThemeChange, onOwnerUpdated, onDataChanged, onDeactivated, onBack, onOpenMenu }) {
  const [section, setSection] = useState('account');
  const [profile, setProfile] = useState({ fullName: owner?.fullName || '', email: owner?.email || '', phone: owner?.phone || '' });
  const [hostelForms, setHostelForms] = useState({});
  const [roomAmounts, setRoomAmounts] = useState({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmDeactivate, setConfirmDeactivate] = useState(false);

  useEffect(() => {
    setProfile({ fullName: owner?.fullName || '', email: owner?.email || '', phone: owner?.phone || '' });
  }, [owner]);

  useEffect(() => {
    const hostelValues = {};
    const roomValues = {};
    hostels.forEach((hostel) => {
      hostelValues[hostel.id] = {
        hostelName: hostel.name,
        location: hostel.location,
        addressLine: hostel.addressLine || '',
        city: hostel.city || '',
        imageUrl: hostel.imageUrl || '',
        monthlyFoodExpense: hostel.monthlyFoodExpense || 0,
        status: hostel.status || 'ACTIVE',
      };
      hostel.floors.forEach((floor) => floor.rooms.forEach((room) => {
        roomValues[`${hostel.id}-${room.id}`] = room.monthlyRoomExpense || 0;
      }));
    });
    setHostelForms(hostelValues);
    setRoomAmounts(roomValues);
  }, [hostels]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setBusy('profile');
    setError('');
    setNotice('');
    try {
      const updated = await authService.updateProfile(profile);
      onOwnerUpdated(updated);
      setNotice('Owner profile saved.');
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy('');
    }
  };

  const saveHostel = async (hostel) => {
    setBusy(`hostel-${hostel.id}`);
    setError('');
    setNotice('');
    try {
      await hostelService.updateHostel(hostel.id, {
        ...hostelForms[hostel.id],
        monthlyFoodExpense: moneyInput(hostelForms[hostel.id].monthlyFoodExpense),
        status: hostelForms[hostel.id].status,
      });
      await onDataChanged?.();
      setNotice(`${hostelForms[hostel.id].hostelName} settings saved.`);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy('');
    }
  };

  const saveRoomAmount = async (hostel, floor, room) => {
    const roomId = `${hostel.id}-${room.id}`;
    setBusy(roomId);
    setError('');
    setNotice('');
    try {
      await hostelService.updateRoom(hostel.id, room.backendId || room.id, {
        floorNumber: Number(room.floorNumber ?? 0),
        floorName: room.floorName || floor.name,
        roomNumber: String(room.number),
        roomType: room.roomType || 'OTHER',
        monthlyRoomExpense: moneyInput(roomAmounts[roomId]),
        layoutX: room.layoutX ?? room.x ?? null,
        layoutY: room.layoutY ?? room.y ?? null,
        layoutWidth: room.layoutWidth ?? room.w ?? null,
        layoutHeight: room.layoutHeight ?? room.h ?? null,
        status: room.roomStatus || 'ACTIVE',
      });
      await onDataChanged?.();
      setNotice(`Room ${room.number} amount saved.`);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setBusy('');
    }
  };

  const deactivate = async () => {
    setBusy('deactivate');
    setError('');
    try {
      await authService.deactivate();
      onDeactivated();
    } catch (deactivateError) {
      setError(deactivateError.message);
      setBusy('');
    }
  };

  return (
    <div className="page">
      <Topbar title="Settings" onBack={onBack} onOpenMenu={onOpenMenu} owner={owner} />
      <main className="content settings-content">
        <div className="eyebrow">WORKSPACE PREFERENCES</div>
        <div className="page-heading"><div><h1>Settings</h1><p>Manage your account, hostel records, and appearance.</p></div></div>
        <div className="settings-layout">
          <nav className="settings-nav" aria-label="Settings sections">
            <button className={section === 'account' ? 'active' : ''} type="button" onClick={() => setSection('account')}><UserRound size={16} /> Account</button>
            <button className={section === 'hostels' ? 'active' : ''} type="button" onClick={() => setSection('hostels')}><Building2 size={16} /> Hostels</button>
            <button className={section === 'appearance' ? 'active' : ''} type="button" onClick={() => setSection('appearance')}><Sun size={16} /> Appearance</button>
          </nav>

          <div className="settings-panel">
            {notice && <div className="inline-notice" role="status">{notice}</div>}
            {error && <div className="inline-error" role="alert">{error}</div>}

            {section === 'account' && (
              <>
                <section className="settings-block">
                  <div className="settings-block-head"><div><span className="section-kicker">OWNER PROFILE</span><h2>Personal details</h2></div></div>
                  <form className="settings-form" onSubmit={saveProfile}>
                    <label><span>Full name</span><input required maxLength="120" value={profile.fullName} onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} /></label>
                    <label><span>Email address</span><input required type="email" maxLength="160" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label>
                    <label><span>Phone number</span><input required type="tel" pattern="^\+?[1-9][0-9]{7,14}$" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} /></label>
                    <div className="form-actions field-wide"><button className="primary-button" type="submit" disabled={busy === 'profile'}>{busy === 'profile' ? 'Saving...' : 'Save profile'}</button></div>
                  </form>
                </section>
                <section className="danger-zone">
                  <div><span className="section-kicker">ACCOUNT ACCESS</span><h2>Deactivate account</h2><p>Your owner account will be marked inactive and you will be signed out. You can no longer sign in with this account.</p></div>
                  <button className="danger-button" type="button" onClick={() => setConfirmDeactivate(true)}><AlertTriangle size={15} /> Deactivate account</button>
                </section>
              </>
            )}

            {section === 'hostels' && (
              <section className="settings-block">
                <div className="settings-block-head"><div><span className="section-kicker">PROPERTY MANAGEMENT</span><h2>Hostel settings</h2></div></div>
                {hostels.map((hostel) => (
                  <section className="hostel-settings-item" key={hostel.id}>
                    <form className="settings-form" onSubmit={(event) => { event.preventDefault(); saveHostel(hostel); }}>
                      <h3 className="field-wide">{hostel.name}</h3>
                      <label><span>Hostel name</span><input required maxLength="150" value={hostelForms[hostel.id]?.hostelName || ''} onChange={(event) => setHostelForms({ ...hostelForms, [hostel.id]: { ...hostelForms[hostel.id], hostelName: event.target.value } })} /></label>
                      <label><span>Location</span><input required maxLength="255" value={hostelForms[hostel.id]?.location || ''} onChange={(event) => setHostelForms({ ...hostelForms, [hostel.id]: { ...hostelForms[hostel.id], location: event.target.value } })} /></label>
                      <label><span>Monthly food expense (₹)</span><input type="number" min="0" step="0.01" value={hostelForms[hostel.id]?.monthlyFoodExpense ?? 0} onChange={(event) => setHostelForms({ ...hostelForms, [hostel.id]: { ...hostelForms[hostel.id], monthlyFoodExpense: event.target.value } })} /></label>
                      <label><span>Property status</span><select value={hostelForms[hostel.id]?.status || 'ACTIVE'} onChange={(event) => setHostelForms({ ...hostelForms, [hostel.id]: { ...hostelForms[hostel.id], status: event.target.value } })}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label>
                      <div className="form-actions field-wide"><button className="secondary-button" type="submit" disabled={busy === `hostel-${hostel.id}`}>{busy === `hostel-${hostel.id}` ? 'Saving...' : 'Save hostel'}</button></div>
                    </form>
                    <div className="room-amount-list">
                      <div className="room-amount-head"><span>ROOM AMOUNTS</span><small>Monthly room expense</small></div>
                      {hostel.floors.flatMap((floor) => floor.rooms.map((room) => {
                        const roomId = `${hostel.id}-${room.id}`;
                        return (
                          <div className="room-amount-row" key={roomId}>
                            <span>Room {room.number}<small>{floor.name}</small></span>
                            <label><span className="sr-only">Room {room.number} monthly amount</span><input type="number" min="0" step="0.01" value={roomAmounts[roomId] ?? 0} onChange={(event) => setRoomAmounts({ ...roomAmounts, [roomId]: event.target.value })} /></label>
                            <button className="small-action-button" type="button" disabled={busy === roomId} onClick={() => saveRoomAmount(hostel, floor, room)}>{busy === roomId ? 'Saving...' : 'Save'}</button>
                          </div>
                        );
                      }))}
                    </div>
                  </section>
                ))}
                {!hostels.length && <p className="empty-hostels">No hostels are linked to this account.</p>}
              </section>
            )}

            {section === 'appearance' && (
              <section className="settings-block appearance-block">
                <div className="settings-block-head"><div><span className="section-kicker">DISPLAY</span><h2>Appearance</h2><p>Choose the color scheme for this workspace.</p></div></div>
                <div className="theme-options" role="group" aria-label="Color theme">
                  <button type="button" className={theme === 'light' ? 'active' : ''} onClick={() => onThemeChange('light')}><Sun size={19} /><strong>Light</strong><small>Bright surfaces</small></button>
                  <button type="button" className={theme === 'dark' ? 'active' : ''} onClick={() => onThemeChange('dark')}><Moon size={19} /><strong>Dark</strong><small>Low-light surfaces</small></button>
                </div>
              </section>
            )}
          </div>
        </div>
      </main>

      {confirmDeactivate && (
        <div className="dialog-backdrop" onClick={() => setConfirmDeactivate(false)}>
          <section className="app-dialog deactivate-dialog" onClick={(event) => event.stopPropagation()}>
            <button className="dialog-close" type="button" aria-label="Close confirmation" onClick={() => setConfirmDeactivate(false)}><X size={18} /></button>
            <span className="danger-icon"><AlertTriangle size={19} /></span>
            <h2>Deactivate this account?</h2>
            <p>This marks the owner account inactive and signs you out. This action cannot be undone from this screen.</p>
            <div className="dialog-actions"><button className="secondary-button" type="button" onClick={() => setConfirmDeactivate(false)}>Keep account</button><button className="danger-button" type="button" disabled={busy === 'deactivate'} onClick={deactivate}>{busy === 'deactivate' ? 'Deactivating...' : 'Deactivate account'}</button></div>
          </section>
        </div>
      )}
    </div>
  );
}