import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Moon, Save, Sun } from 'lucide-react';
import { api } from './api.js';
import { ElevationDesignPicker } from './HostelElevation.jsx';
import './OwnerSettings.css';

const floorLabel = (floor) => /^floor\s*\d+$/i.test(String(floor.floorName || '').trim())
  ? `Floor ${floor.floorNumber}`
  : `Floor ${floor.floorNumber} · ${floor.floorName}`;

const money = (value) => Number(value || 0);

export default function OwnerSettings({ owner, hostels, rooms, roomBeds, selectedHostelId, onSelectHostel, onDesignChange, theme, onThemeChange, onOwnerUpdated, onRefresh, onDeactivate }) {
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [editTarget, setEditTarget] = useState('hostel');
  const [floorFilter, setFloorFilter] = useState('all');
  const [roomFilter, setRoomFilter] = useState('all');
  const [floorNameKey, setFloorNameKey] = useState('');
  const [designHostelId, setDesignHostelId] = useState(String(selectedHostelId || ''));
  const [historicalTurnovers, setHistoricalTurnovers] = useState([]);
  const [turnoverYear, setTurnoverYear] = useState(String(new Date().getFullYear() - 1));
  const [turnoverAmount, setTurnoverAmount] = useState('');
  const hostel = hostels.find((item) => String(item.hostelId) === String(selectedHostelId));
  const designHostel = hostels.find((item) => String(item.hostelId) === String(designHostelId));
  useEffect(() => {
    if (!designHostelId && hostels.length) setDesignHostelId(String(hostels[0].hostelId));
  }, [hostels, designHostelId]);
  useEffect(() => {
    let current = true;
    if (!hostel) {
      setHistoricalTurnovers([]);
      return () => { current = false; };
    }
    api(`/hostels/${hostel.hostelId}/historical-turnover`)
      .then((rows) => { if (current) setHistoricalTurnovers(rows); })
      .catch((caught) => { if (current) setError(caught instanceof Error ? caught.message : 'Could not load historical turnover.'); });
    return () => { current = false; };
  }, [hostel?.hostelId]);
  useEffect(() => {
    const saved = historicalTurnovers.find((entry) => Number(entry.year) === Number(turnoverYear));
    setTurnoverAmount(saved ? String(saved.amount) : '');
  }, [historicalTurnovers, turnoverYear]);
  const selectedRooms = useMemo(() => rooms.filter((room) => String(room.hostelId) === String(selectedHostelId)), [rooms, selectedHostelId]);
  const floorGroups = useMemo(() => [...new Map(selectedRooms.map((room) => [`${room.floorNumber}-${room.floorName}`, {
    floorNumber: room.floorNumber,
    floorName: room.floorName,
    rooms: selectedRooms.filter((candidate) => candidate.floorNumber === room.floorNumber && candidate.floorName === room.floorName),
  }])).values()], [selectedRooms]);
  const visibleRooms = selectedRooms.filter((room) => floorFilter === 'all' || String(room.floorNumber) === floorFilter)
    .filter((room) => roomFilter === 'all' || String(room.roomId) === roomFilter);
  const selectedFloor = floorGroups.find((floor) => `${floor.floorNumber}-${floor.floorName}` === floorNameKey) || floorGroups[0];

  async function run(key, action, message) {
    setBusy(key); setError(''); setNotice('');
    try { await action(); setNotice(message); }
    catch (caught) { setError(caught instanceof Error ? caught.message : 'Could not save these settings.'); }
    finally { setBusy(''); }
  }

  async function saveProfile(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await run('profile', async () => onOwnerUpdated(await api('/auth/me', { method: 'PUT', body: {
      fullName: form.get('fullName'), email: form.get('email'), phone: form.get('phone'),
    } })), 'Owner details saved.');
  }

  async function saveHostel(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await run('hostel', async () => {
      await api(`/hostels/${hostel.hostelId}`, { method: 'PUT', body: {
        hostelName: form.get('hostelName'), location: hostel.location || String(form.get('city') || 'Location not set'),
        addressLine: form.get('addressLine') || null, addressLine2: form.get('addressLine2') || null,
        city: form.get('city') || null, pincode: form.get('pincode') || null, state: form.get('state') || null,
        country: form.get('country') || null, locationUrl: form.get('locationUrl') || null,
        imageUrl: hostel.imageUrl || null, monthlyFoodExpense: money(hostel.monthlyFoodExpense),
        status: hostel.status || 'ACTIVE',
      } });
      await onRefresh();
    }, 'Hostel details saved.');
  }

  async function saveHistoricalTurnover(event) {
    event.preventDefault();
    if (!hostel) return;
    await run('turnover', async () => {
      const saved = await api(`/hostels/${hostel.hostelId}/historical-turnover/${turnoverYear}`, {
        method: 'PUT', body: { amount: Number(turnoverAmount) },
      });
      setHistoricalTurnovers((rows) => [...rows.filter((entry) => Number(entry.year) !== Number(saved.year)), saved]
        .sort((a, b) => Number(b.year) - Number(a.year)));
      setTurnoverYear(String(Number(saved.year) - 1));
    }, `Historical turnover for ${turnoverYear} saved.`);
  }

  async function saveFloor(event, floor) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const floorName = String(form.get('floorName') || '').trim();
    await run(`floor-${floor.floorNumber}`, async () => {
      await Promise.all(floor.rooms.map((room) => api(`/hostels/${hostel.hostelId}/rooms/${room.roomId}`, { method: 'PUT', body: {
        floorNumber: Number(room.floorNumber), floorName, roomNumber: room.roomNumber, roomType: room.roomType,
        monthlyRoomExpense: money(room.monthlyRoomExpense), layoutX: room.layoutX ?? null, layoutY: room.layoutY ?? null,
        layoutWidth: room.layoutWidth ?? null, layoutHeight: room.layoutHeight ?? null, status: room.status || 'ACTIVE',
      } })));
      await onRefresh();
    }, `${floor.floorName} renamed to ${floorName}.`);
  }

  async function saveRoom(event, room) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const roomNumber = String(form.get('roomNumber') || '').trim();
    await run(`room-${room.roomId}`, async () => {
      await api(`/hostels/${hostel.hostelId}/rooms/${room.roomId}`, { method: 'PUT', body: {
        floorNumber: Number(room.floorNumber), floorName: room.floorName, roomNumber, roomType: room.roomType,
        monthlyRoomExpense: money(room.monthlyRoomExpense), layoutX: room.layoutX ?? null, layoutY: room.layoutY ?? null,
        layoutWidth: room.layoutWidth ?? null, layoutHeight: room.layoutHeight ?? null, status: room.status || 'ACTIVE',
      } });
      await onRefresh();
    }, `Room ${room.roomNumber} renamed to ${roomNumber}.`);
  }

  async function saveBed(event, bed, room) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const bedNumber = String(form.get('bedNumber') || '').trim();
    await run(`bed-${bed.bedId}`, async () => {
      await api(`/hostels/${hostel.hostelId}/beds/${bed.bedId}`, { method: 'PUT', body: {
        bedNumber, status: bed.status, notes: bed.notes || null,
      } });
      await onRefresh();
    }, `Bed ${bed.bedNumber} renamed to ${bedNumber}.`);
  }

  async function deactivate() {
    if (!window.confirm('Deactivate your owner account and sign out? This cannot be undone from this screen.')) return;
    await run('deactivate', async () => { await api('/auth/me', { method: 'DELETE' }); onDeactivate(); }, '');
  }

  return (
    <div className="owner-settings-page">
      <header className="owner-settings-heading"><div><span className="eyebrow">WORKSPACE PREFERENCES</span><h1>Settings</h1><p>Manage your profile, properties, and appearance.</p></div></header>
      {notice && <div className="settings-feedback success" role="status">{notice}</div>}
      {error && <div className="settings-feedback error" role="alert">{error}</div>}

      <section className="panel owner-settings-card">
        <div className="owner-settings-section-head"><div><span className="section-kicker">OWNER PROFILE</span><h2>Your details</h2></div></div>
        <form className="owner-settings-form" onSubmit={saveProfile}>
          <label><span>Full name</span><input name="fullName" required maxLength="120" defaultValue={owner?.fullName || ''} /></label>
          <label><span>Email</span><input name="email" type="email" required maxLength="160" defaultValue={owner?.email || ''} /></label>
          <label><span>Phone</span><input name="phone" type="tel" required pattern="^\\+?[1-9][0-9]{7,14}$" defaultValue={owner?.phone || ''} /></label>
          <button className="button button-primary" disabled={busy === 'profile'}><Save size={15} />{busy === 'profile' ? 'Saving…' : 'Save details'}</button>
        </form>
      </section>

      <section className="panel owner-settings-card">
        <div className="owner-settings-section-head"><div><span className="section-kicker">PROPERTY SETTINGS</span><h2>Edit a hostel</h2><p>Choose which hostel to update.</p></div></div>
        <div className="settings-editor-toolbar">
          <label className="settings-hostel-select"><span>Hostel</span><select value={selectedHostelId || ''} onChange={(event) => { onSelectHostel(event.target.value); setFloorFilter('all'); setRoomFilter('all'); setFloorNameKey(''); }}><option value="">Select a hostel</option>{hostels.map((item) => <option key={item.hostelId} value={item.hostelId}>{item.hostelName}</option>)}</select></label>
          <label className="settings-edit-select"><span>What do you want to edit?</span><select value={editTarget} onChange={(event) => { setEditTarget(event.target.value); setFloorFilter('all'); setRoomFilter('all'); setFloorNameKey(''); }}><option value="hostel">Hostel details</option><option value="floor">Floor names</option><option value="room">Room names</option><option value="bed">Bed names</option></select></label>
        </div>
        {hostel ? <>
          {editTarget === 'hostel' && <>
          <form className="owner-settings-form hostel-settings-form" onSubmit={saveHostel} key={hostel.hostelId}>
            <label><span>Hostel name</span><input name="hostelName" required maxLength="150" defaultValue={hostel.hostelName} key={`${hostel.hostelId}-${hostel.hostelName}`} /></label>
            <label><span>Address line 1</span><input name="addressLine" maxLength="255" defaultValue={hostel.addressLine || ''} /></label>
            <label><span>Address line 2</span><input name="addressLine2" maxLength="255" defaultValue={hostel.addressLine2 || ''} /></label>
            <label><span>City</span><input name="city" maxLength="100" defaultValue={hostel.city || ''} /></label>
            <label><span>Pincode</span><input name="pincode" inputMode="numeric" maxLength="20" defaultValue={hostel.pincode || ''} /></label>
            <label><span>State</span><input name="state" maxLength="100" defaultValue={hostel.state || ''} /></label>
            <label><span>Country</span><input name="country" maxLength="100" defaultValue={hostel.country || ''} /></label>
            <label className="settings-field-wide"><span>Location URL</span><input name="locationUrl" type="url" maxLength="500" placeholder="https://maps.google.com/..." defaultValue={hostel.locationUrl || ''} /></label>
            <button className="button button-primary" disabled={busy === 'hostel'}><Save size={15} />{busy === 'hostel' ? 'Saving…' : 'Save hostel'}</button>
          </form>
          </>}

          {editTarget !== 'hostel' && <div className="settings-structure">
            <div className="owner-settings-section-head"><div><span className="section-kicker">{editTarget.toUpperCase()} NAMES</span><h3>Edit {editTarget} names</h3><p>Choose a floor or room to narrow the list, or use the all options.</p></div></div>
            <div className="settings-filter-toolbar">
              {editTarget === 'floor' ? <label><span>Floor</span><select value={floorNameKey || (selectedFloor ? `${selectedFloor.floorNumber}-${selectedFloor.floorName}` : '')} onChange={(event) => setFloorNameKey(event.target.value)}><option value="">Select a floor</option>{floorGroups.map((floor) => <option key={`${floor.floorNumber}-${floor.floorName}`} value={`${floor.floorNumber}-${floor.floorName}`}>{floorLabel(floor)}</option>)}</select></label> : <>
                <label><span>Floor</span><select value={floorFilter} onChange={(event) => { setFloorFilter(event.target.value); setRoomFilter('all'); }}><option value="all">All floors</option>{floorGroups.map((floor) => <option key={`${floor.floorNumber}-${floor.floorName}`} value={String(floor.floorNumber)}>{floorLabel(floor)}</option>)}</select></label>
                <label><span>Room</span><select value={roomFilter} onChange={(event) => setRoomFilter(event.target.value)}><option value="all">All rooms</option>{selectedRooms.filter((room) => floorFilter === 'all' || String(room.floorNumber) === floorFilter).map((room) => <option key={room.roomId} value={String(room.roomId)}>Room {room.roomNumber}</option>)}</select></label>
              </>}
            </div>
            {editTarget === 'floor' && selectedFloor ? <div className="settings-floor-group"><form className="settings-floor-name" onSubmit={(event) => saveFloor(event, selectedFloor)}><label><span>Floor {selectedFloor.floorNumber} name</span><input name="floorName" required maxLength="80" defaultValue={selectedFloor.floorName} key={`${selectedFloor.floorNumber}-${selectedFloor.floorName}`} /></label><button className="button button-muted" disabled={busy === `floor-${selectedFloor.floorNumber}`}>{busy === `floor-${selectedFloor.floorNumber}` ? 'Saving…' : 'Save floor'}</button></form></div> : null}
            {editTarget === 'room' && visibleRooms.map((room) => <form className="settings-bed-row" key={room.roomId} onSubmit={(event) => saveRoom(event, room)}><span>Floor {room.floorNumber}</span><label><span className="sr-only">Room name</span><input name="roomNumber" required maxLength="20" defaultValue={room.roomNumber} key={`${room.roomId}-${room.roomNumber}`} /></label><button className="button button-muted" disabled={busy === `room-${room.roomId}`}>{busy === `room-${room.roomId}` ? 'Saving…' : 'Save room'}</button></form>)}
            {editTarget === 'bed' && visibleRooms.flatMap((room) => (roomBeds[room.roomId] || []).map((bed) => <form className="settings-bed-row" key={bed.bedId} onSubmit={(event) => saveBed(event, bed, room)}><span>Floor {room.floorNumber} · Room {room.roomNumber}</span><label><span className="sr-only">Bed name</span><input name="bedNumber" required maxLength="20" defaultValue={bed.bedNumber} key={`${bed.bedId}-${bed.bedNumber}`} /></label><button className="button button-muted" disabled={busy === `bed-${bed.bedId}`}>{busy === `bed-${bed.bedId}` ? 'Saving…' : 'Save bed'}</button></form>))}
            {editTarget !== 'floor' && !visibleRooms.length && <p className="muted">No matching rooms found.</p>}
            {editTarget === 'floor' && !floorGroups.length && <p className="muted">Add rooms to this hostel to edit floor names.</p>}
          </div>}
        </> : <p className="muted settings-empty">No hostel selected.</p>}
      </section>

      <section className="panel owner-settings-card settings-elevation-card">
        <div className="settings-design-picker">
          <div className="settings-design-heading"><div><span className="section-kicker">BUILDING ELEVATION</span><h2>Choose an elevation design</h2></div>
            <label className="settings-hostel-select"><span>Hostel</span><select value={designHostelId} onChange={(event) => setDesignHostelId(event.target.value)}><option value="">Select a hostel</option>{hostels.map((item) => <option key={item.hostelId} value={item.hostelId}>{item.hostelName}</option>)}</select></label>
          </div>
          {designHostel ? <div className="settings-design-picker-control"><ElevationDesignPicker design={designHostel.elevationDesign || 'courtyard'} onChange={(design) => { void run('elevation', () => onDesignChange(designHostel.hostelId, design), `Elevation updated for ${designHostel.hostelName}.`); }} /><p>Changes apply to this hostel’s building view and are saved to your account.</p></div> : <p className="muted">Select a hostel to change its elevation design.</p>}
        </div>
      </section>

      <section className="panel owner-settings-card">
        <div className="owner-settings-section-head"><div><span className="section-kicker">FINANCIAL HISTORY</span><h2>Previous-year turnover</h2><p>Enter legacy collections that are not already recorded as payments. They appear in the annual turnover chart.</p></div></div>
        <form className="historical-turnover-form" onSubmit={saveHistoricalTurnover}>
          <label><span>Hostel</span><select value={selectedHostelId || ''} onChange={(event) => { onSelectHostel(event.target.value); setFloorFilter('all'); setRoomFilter('all'); setFloorNameKey(''); }} required><option value="">Select a hostel</option>{hostels.map((item) => <option key={item.hostelId} value={item.hostelId}>{item.hostelName}</option>)}</select></label>
          <label><span>Year</span><select value={turnoverYear} onChange={(event) => setTurnoverYear(event.target.value)}>{Array.from({ length: Math.max(1, new Date().getFullYear() - 2010) }, (_, index) => new Date().getFullYear() - 1 - index).map((year) => <option key={year} value={year}>{year}</option>)}</select></label>
          <label><span>Turnover (INR)</span><input type="number" min="0" step="0.01" value={turnoverAmount} onChange={(event) => setTurnoverAmount(event.target.value)} placeholder="0.00" required /></label>
          <button className="button button-primary" disabled={!hostel || busy === 'turnover'}><Save size={15} />{busy === 'turnover' ? 'Saving…' : 'Save turnover'}</button>
        </form>
        {historicalTurnovers.length > 0 && <p className="historical-turnover-note">Saved years: {historicalTurnovers.map((entry) => `${entry.year} ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(entry.amount))}`).join(' · ')}</p>}
      </section>

      <section className="panel owner-settings-card">
        <div className="owner-settings-section-head"><div><span className="section-kicker">DISPLAY</span><h2>Theme</h2><p>Choose a light or dark workspace.</p></div></div>
        <div className="settings-theme-options" role="group" aria-label="Workspace theme">
          <button type="button" aria-pressed={theme === 'light'} className={theme === 'light' ? 'selected' : ''} onClick={() => onThemeChange('light')}><Sun size={18} /><strong>Light</strong><small>Bright and clear</small></button>
          <button type="button" aria-pressed={theme === 'dark'} className={theme === 'dark' ? 'selected' : ''} onClick={() => onThemeChange('dark')}><Moon size={18} /><strong>Dark</strong><small>Comfortable at night</small></button>
        </div>
      </section>

      <section className="owner-deactivate-card"><div><span className="section-kicker">ACCOUNT ACCESS</span><h2>Deactivate owner account</h2><p>Your account will be marked inactive, then you’ll be signed out.</p></div><button className="button danger-button" disabled={busy === 'deactivate'} onClick={deactivate}><AlertTriangle size={15} />{busy === 'deactivate' ? 'Deactivating…' : 'Deactivate account'}</button></section>
    </div>
  );
}
