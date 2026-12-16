import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowRight, BedDouble, Building2, Check, ChevronLeft, ChevronRight, ClipboardList, DoorOpen, FileSpreadsheet, LoaderCircle, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { hostellerImportApi } from '../api.js';
import './OwnerSetup.css';

const steps = [
  { label: 'Owner profile', icon: ShieldCheck },
  { label: 'Hostel details', icon: Building2 },
  { label: 'Rooms & beds', icon: DoorOpen },
  { label: 'Hostellers', icon: Users },
  { label: 'Review', icon: ClipboardList },
];

const makeId = () => Math.random().toString(36).slice(2, 10);
const localToday = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
const newRoom = () => ({ id: makeId(), floorNumber: '0', floorName: 'Ground floor', roomNumber: '', roomType: 'DORMITORY', monthlyRoomExpense: '', beds: ['B1'] });
const newHostel = () => ({ id: makeId(), name: '', location: '', addressLine: '', city: '', monthlyFoodExpense: '', floorCount: '1', rooms: [] });
const newHosteller = () => ({
  id: makeId(), fullName: '', phone: '', email: '', emergencyContactName: '', emergencyContactPhone: '',
  identityDocumentType: '', identityDocumentNumber: '', bedKey: '', importRoomNumber: '', joiningDate: '',
  expectedVacatingDate: '', monthlyFee: '', advanceAmount: '', nextDueDate: '', notes: '',
});

function Field({ label, value, onChange, type = 'text', placeholder, required = false, min, max, step, hint, pattern, readOnly = false }) {
  return <label className="setup-field"><span>{label}{required && <b> *</b>}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} min={min} max={max} step={step} pattern={pattern} readOnly={readOnly} /></label>;
}

function SelectField({ label, value, onChange, children, required = false }) {
  return <label className="setup-field"><span>{label}{required && <b> *</b>}</span><select value={value} onChange={(event) => onChange(event.target.value)} required={required}>{children}</select></label>;
}

function SectionIntro({ eyebrow, title, description }) {
  return <div className="setup-section-intro"><span className="section-kicker">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>;
}

function toInitialSetupRequest(form) {
  const hostels = form.hostels.map((hostel) => ({
    hostelName: hostel.name.trim(),
    location: hostel.location.trim(),
    addressLine: hostel.addressLine || null,
    city: hostel.city || null,
    monthlyFoodExpense: Number(hostel.monthlyFoodExpense || 0),
    rooms: hostel.rooms.map((room) => ({
      floorNumber: Number(room.floorNumber),
      floorName: room.floorName.trim(),
      roomNumber: room.roomNumber.trim(),
      roomType: room.roomType,
      monthlyRoomExpense: Number(room.monthlyRoomExpense || 0),
      bedNumbers: room.beds.map((bed) => bed.trim()),
    })),
  }));
  const hostellers = form.hostellers.map((person) => {
    const assignment = form.hostels.flatMap((hostel, hostelIndex) => hostel.rooms.flatMap((room) => room.beds.map((bed) => ({
      key: `${hostel.id}:${room.id}:${bed}`,
      hostelIndex,
      roomNumber: room.roomNumber,
      bedNumber: bed,
    })))).find((item) => item.key === person.bedKey);
    if (!assignment) throw new Error(`Assign ${person.fullName || 'each hosteller'} to a bed before saving setup.`);
    return {
      fullName: person.fullName.trim(),
      phone: person.phone.trim(),
      email: person.email || null,
      emergencyContactName: person.emergencyContactName || null,
      emergencyContactPhone: person.emergencyContactPhone || null,
      identityDocumentType: person.identityDocumentType || null,
      identityDocumentNumber: person.identityDocumentNumber || null,
      hostelIndex: assignment.hostelIndex,
      roomNumber: assignment.roomNumber.trim(),
      bedNumber: assignment.bedNumber.trim(),
      joiningDate: person.joiningDate,
      expectedVacatingDate: person.expectedVacatingDate || null,
      monthlyFee: Number(person.monthlyFee || 0),
      advanceAmount: Number(person.advanceAmount || 0),
      nextDueDate: person.nextDueDate || null,
      notes: person.notes || null,
    };
  });
  return { hostels, hostellers };
}

export default function OwnerSetup({ onComplete, initialOwner = {}, initialImportFile = null }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => ({
    owner: { fullName: initialOwner.fullName || '', email: initialOwner.email || '', phone: initialOwner.phone || '' },
    hostels: [newHostel()],
    hostellers: [],
  }));
  const formRef = useRef(null);
  const initialFileHandled = useRef(false);
  const [importFile, setImportFile] = useState(initialImportFile);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState('');
  const [importWarnings, setImportWarnings] = useState([]);
  const [importedRows, setImportedRows] = useState([]);
  const [importTargetHostelId, setImportTargetHostelId] = useState('');
  const [roomFloorSelections, setRoomFloorSelections] = useState({});
  const [setupError, setSetupError] = useState('');
  const [saving, setSaving] = useState(false);

  const previewImportFile = async (file) => {
    if (!file) return;
    setImportFile(file);
    setImportLoading(true);
    setImportTargetHostelId((current) => current || form.hostels[0]?.id || '');
    setImportError('');
    try {
      const preview = await hostellerImportApi.preview(file);
      setImportWarnings(preview.warnings || []);
      const people = (preview.rows || []).map((row) => ({
        ...newHosteller(),
        fullName: row.fullName || '',
        phone: row.phone || '',
        email: row.email || '',
        importRoomNumber: row.roomNumber || '',
        joiningDate: localToday(),
        importIssues: row.issues || [],
      }));
      setImportedRows(people);
      setForm((current) => ({ ...current, hostellers: [...current.hostellers, ...people] }));
    } catch (error) {
      setImportError(error.message || 'Could not read this file. Try a spreadsheet or a clearer image.');
    } finally {
      setImportLoading(false);
    }
  };

  useEffect(() => {
    if (initialImportFile && !initialFileHandled.current) {
      initialFileHandled.current = true;
      void previewImportFile(initialImportFile);
    }
  }, [initialImportFile]);

  const beds = useMemo(() => form.hostels.flatMap((hostel) => hostel.rooms.flatMap((room) => room.beds.map((bed) => ({
    key: `${hostel.id}:${room.id}:${bed}`,
    label: `${hostel.name || 'Hostel'} · ${room.roomNumber ? `Room ${room.roomNumber}` : 'Room not numbered'} · ${bed}`,
  })))), [form.hostels]);

  const occupiedBedKeys = new Set(form.hostellers.map((person) => person.bedKey).filter(Boolean));
  const occupiedBeds = occupiedBedKeys.size;
  const totalBeds = beds.length;
  const totalRooms = form.hostels.reduce((sum, hostel) => sum + hostel.rooms.length, 0);
  const importedRoomGroups = useMemo(() => {
    const groups = new Map();
    importedRows.forEach((person) => {
      const roomNumber = String(person.importRoomNumber || '').trim();
      if (roomNumber) groups.set(roomNumber.toLowerCase(), { roomNumber, count: (groups.get(roomNumber.toLowerCase())?.count || 0) + 1 });
    });
    return [...groups.values()].sort((left, right) => left.roomNumber.localeCompare(right.roomNumber, undefined, { numeric: true }));
  }, [importedRows]);

  const updateOwner = (field, value) => setForm((current) => ({ ...current, owner: { ...current.owner, [field]: value } }));
  const updateHostel = (hostelId, field, value) => setForm((current) => ({ ...current, hostels: current.hostels.map((hostel) => hostel.id === hostelId ? { ...hostel, [field]: value } : hostel) }));
  const updateRoom = (hostelId, roomId, field, value) => setForm((current) => ({ ...current, hostels: current.hostels.map((hostel) => hostel.id === hostelId ? { ...hostel, rooms: hostel.rooms.map((room) => room.id === roomId ? { ...room, [field]: value } : room) } : hostel) }));
  const updateBed = (hostelId, roomId, index, value) => setForm((current) => {
    const hostel = current.hostels.find((item) => item.id === hostelId);
    const room = hostel?.rooms.find((item) => item.id === roomId);
    const oldKey = room ? `${hostelId}:${roomId}:${room.beds[index]}` : '';
    const newKey = `${hostelId}:${roomId}:${value}`;
    return {
      ...current,
      hostels: current.hostels.map((item) => item.id === hostelId ? { ...item, rooms: item.rooms.map((roomItem) => roomItem.id === roomId ? { ...roomItem, beds: roomItem.beds.map((bed, bedIndex) => bedIndex === index ? value : bed) } : roomItem) } : item),
      hostellers: current.hostellers.map((person) => person.bedKey === oldKey ? { ...person, bedKey: newKey } : person),
    };
  });
  const updateHosteller = (id, field, value) => setForm((current) => ({ ...current, hostellers: current.hostellers.map((person) => person.id === id ? { ...person, [field]: value, ...(field === 'phone' ? { importIssues: [] } : {}) } : person) }));

  const addHostel = () => setForm((current) => ({ ...current, hostels: [...current.hostels, newHostel()] }));
  const removeHostel = (hostelId) => setForm((current) => {
    const removed = current.hostels.find((hostel) => hostel.id === hostelId);
    const removedKeys = new Set((removed?.rooms || []).flatMap((room) => room.beds.map((bed) => `${hostelId}:${room.id}:${bed}`)));
    return {
      ...current,
      hostels: current.hostels.filter((hostel) => hostel.id !== hostelId),
      hostellers: current.hostellers.map((person) => removedKeys.has(person.bedKey) ? { ...person, bedKey: '' } : person),
    };
  });
  const addRoom = (hostelId) => setForm((current) => ({ ...current, hostels: current.hostels.map((hostel) => hostel.id === hostelId ? { ...hostel, rooms: [...hostel.rooms, newRoom()] } : hostel) }));
  const removeRoom = (hostelId, roomId) => setForm((current) => {
    const hostel = current.hostels.find((item) => item.id === hostelId);
    const removed = hostel?.rooms.find((room) => room.id === roomId);
    const removedKeys = new Set((removed?.beds || []).map((bed) => `${hostelId}:${roomId}:${bed}`));
    return {
      ...current,
      hostels: current.hostels.map((item) => item.id === hostelId ? { ...item, rooms: item.rooms.filter((room) => room.id !== roomId) } : item),
      hostellers: current.hostellers.map((person) => removedKeys.has(person.bedKey) ? { ...person, bedKey: '' } : person),
    };
  });
  const addBed = (hostelId, roomId) => setForm((current) => ({ ...current, hostels: current.hostels.map((hostel) => hostel.id === hostelId ? { ...hostel, rooms: hostel.rooms.map((room) => {
    if (room.id !== roomId) return room;
    const nextNumber = room.beds.reduce((max, bed) => Math.max(max, Number(bed.match(/\d+/)?.[0]) || 0), 0) + 1;
    return { ...room, beds: [...room.beds, `B${nextNumber}`] };
  }) } : hostel) }));
  const removeBed = (hostelId, roomId, index) => setForm((current) => {
    const hostel = current.hostels.find((item) => item.id === hostelId);
    const room = hostel?.rooms.find((item) => item.id === roomId);
    const removedKey = room ? `${hostelId}:${roomId}:${room.beds[index]}` : '';
    return {
      ...current,
      hostels: current.hostels.map((item) => item.id === hostelId ? { ...item, rooms: item.rooms.map((roomItem) => roomItem.id === roomId ? { ...roomItem, beds: roomItem.beds.filter((_, bedIndex) => bedIndex !== index) } : roomItem) } : item),
      hostellers: current.hostellers.map((person) => person.bedKey === removedKey ? { ...person, bedKey: '' } : person),
    };
  });
  const addHosteller = () => setForm((current) => {
    const person = newHosteller();
    const assigned = new Set(current.hostellers.map((item) => item.bedKey).filter(Boolean));
    const firstFreeBed = current.hostels.flatMap((hostel) => hostel.rooms.flatMap((room) => room.beds.map((bed) => `${hostel.id}:${room.id}:${bed}`))).find((key) => !assigned.has(key));
    return { ...current, hostellers: [...current.hostellers, { ...person, bedKey: firstFreeBed || '' }] };
  });
  const removeHosteller = (id) => setForm((current) => ({ ...current, hostellers: current.hostellers.filter((person) => person.id !== id) }));

  const applyImportedRooms = () => {
    const target = form.hostels.find((hostel) => hostel.id === importTargetHostelId);
    if (!target) { setImportError('Choose the hostel these room numbers belong to.'); return; }
    if (!importedRoomGroups.length) { setImportError('No room numbers were detected. You can assign each hosteller to a bed manually in the next step.'); return; }
    const floorCount = Math.max(1, Math.min(100, Number(target.floorCount) || 1));
    const invalidFloor = importedRoomGroups.find((group) => {
      const existing = target.rooms.find((room) => room.roomNumber.trim().toLowerCase() === group.roomNumber.toLowerCase());
      return !existing && Number(roomFloorSelections[group.roomNumber] ?? 0) >= floorCount;
    });
    if (invalidFloor) { setImportError(`Choose a floor within the ${floorCount}-floor range for room ${invalidFloor.roomNumber}.`); return; }
    setImportError('');
    const importedIds = new Set(importedRows.map((person) => person.id));
    const floorNames = ['Ground floor', 'First floor', 'Second floor', 'Third floor', 'Fourth floor', 'Fifth floor', 'Sixth floor', 'Seventh floor', 'Eighth floor', 'Ninth floor', 'Tenth floor'];
    setForm((current) => {
      const selectedHostel = current.hostels.find((hostel) => hostel.id === importTargetHostelId);
      if (!selectedHostel) return current;
      const rooms = selectedHostel.rooms.map((room) => ({ ...room, beds: [...room.beds] }));
      const occupied = new Set(current.hostellers.filter((person) => !importedIds.has(person.id)).map((person) => person.bedKey).filter(Boolean));
      const assignments = new Map();
      for (const group of importedRoomGroups) {
        let room = rooms.find((item) => item.roomNumber.trim().toLowerCase() === group.roomNumber.toLowerCase());
        if (!room) {
          const floorNumber = Number(roomFloorSelections[group.roomNumber] ?? 0);
          room = {
            ...newRoom(), roomNumber: group.roomNumber, floorNumber: String(floorNumber),
            floorName: floorNames[floorNumber] || `Floor ${floorNumber}`, roomType: 'DORMITORY',
            monthlyRoomExpense: '0', beds: [],
          };
          rooms.push(room);
        }
        const groupPeople = importedRows.filter((person) => String(person.importRoomNumber || '').trim().toLowerCase() === group.roomNumber.toLowerCase());
        const usedInRoom = new Set([...occupied].filter((key) => key.startsWith(`${selectedHostel.id}:${room.id}:`)).map((key) => key.slice(`${selectedHostel.id}:${room.id}:`.length)));
        for (const person of groupPeople) {
          let bed = room.beds.find((candidate) => !usedInRoom.has(candidate));
          if (!bed) {
            let nextNumber = room.beds.reduce((maximum, candidate) => Math.max(maximum, Number(candidate.match(/\d+/)?.[0]) || 0), 0) + 1;
            bed = `B${nextNumber}`;
            while (room.beds.includes(bed)) { nextNumber += 1; bed = `B${nextNumber}`; }
            room.beds = [...room.beds, bed];
          }
          usedInRoom.add(bed);
          assignments.set(person.id, `${selectedHostel.id}:${room.id}:${bed}`);
        }
      }
      return {
        ...current,
        hostels: current.hostels.map((hostel) => hostel.id === selectedHostel.id ? { ...hostel, rooms } : hostel),
        hostellers: current.hostellers.map((person) => assignments.has(person.id) ? { ...person, bedKey: assignments.get(person.id) } : person),
      };
    });
  };

  const continueSetup = (event) => {
    event.preventDefault();
    if (!formRef.current?.reportValidity()) return;
    setSetupError('');
    if (step === 2) {
      const hostelWithoutRooms = form.hostels.find((hostel) => hostel.rooms.length === 0);
      if (hostelWithoutRooms) {
        setSetupError(`Add at least one room to ${hostelWithoutRooms.name || 'each hostel'} before continuing.`);
        formRef.current.querySelector('.setup-add-card')?.focus();
        return;
      }
      const roomWithoutBed = form.hostels.flatMap((hostel) => hostel.rooms).find((room) => room.beds.length === 0);
      if (roomWithoutBed) {
        setSetupError(`Add at least one bed to room ${roomWithoutBed.roomNumber || ''} before continuing.`);
        formRef.current.querySelector('[data-room-without-bed]')?.focus();
        return;
      }
    }
    if (step === 2) {
      for (const hostel of form.hostels) {
        const roomNumbers = hostel.rooms.map((room) => room.roomNumber.trim().toLowerCase());
        if (new Set(roomNumbers).size !== roomNumbers.length) {
          setSetupError(`Room numbers must be unique in ${hostel.name || 'each hostel'}.`);
          return;
        }
        for (const room of hostel.rooms) {
          const bedNumbers = room.beds.map((bed) => bed.trim().toLowerCase());
          if (new Set(bedNumbers).size !== bedNumbers.length) {
            setSetupError(`Bed numbers must be unique in room ${room.roomNumber}.`);
            return;
          }
          if (Number(room.floorNumber) >= Number(hostel.floorCount)) {
            setSetupError(`Room ${room.roomNumber} uses a floor outside the ${hostel.floorCount}-floor range.`);
            return;
          }
        }
      }
    }
    if (step === 3) {
      const phoneSet = new Set();
      for (const person of form.hostellers) {
        const phone = person.phone.trim();
        if (phoneSet.has(phone)) { setSetupError(`Phone ${phone} is used more than once. Correct the duplicate before continuing.`); return; }
        phoneSet.add(phone);
        if (person.expectedVacatingDate && person.expectedVacatingDate < person.joiningDate) {
          setSetupError(`Expected leaving date for ${person.fullName} cannot come before their joining date.`);
          return;
        }
        if (person.nextDueDate && person.nextDueDate < person.joiningDate) {
          setSetupError(`Next due date for ${person.fullName} cannot come before their joining date.`);
          return;
        }
      }
    }
    if (step < steps.length - 1) setStep((current) => current + 1);
    else {
      setSaving(true);
      Promise.resolve().then(() => onComplete(toInitialSetupRequest(form))).catch((error) => {
        setSetupError(error?.message || 'Setup could not be saved. Review the details and try again.');
      }).finally(() => setSaving(false));
    }
  };

  const occupiedBedsForPerson = (personId) => new Set(form.hostellers.filter((person) => person.id !== personId).map((person) => person.bedKey).filter(Boolean));

  return <main className="setup-shell">
    <aside className="setup-rail">
      <div className="setup-brand"><img className="setup-brand-mark" src="/brand/hostel-katha-book-mark.png" alt="" /><span>Hostel Katha Book</span></div>
      <div className="setup-rail-copy"><span className="section-kicker">OWNER WORKSPACE</span><h1>Start with a clear picture of your hostel.</h1><p>Add your property and occupancy details. Review everything before it is saved to your workspace.</p></div>
      <ol className="setup-steps">{steps.map((item, index) => {
        const Icon = item.icon;
        return <li key={item.label} className={index === step ? 'active' : index < step ? 'complete' : ''}><span className="setup-step-icon">{index < step ? <Check size={15} /> : <Icon size={15} />}</span><span><b>{item.label}</b><small>{index === step ? 'In progress' : index < step ? 'Complete' : `Step ${index + 1}`}</small></span>{index < step && <Check size={14} className="setup-step-check" />}</li>;
      })}</ol>
      <div className="setup-rail-footer"><ShieldCheck size={16} /><span>Setup follows your owner → hostel → room → bed → admission records.</span></div>
    </aside>

    <section className="setup-main">
      <div className="setup-topline"><span>OWNER ONBOARDING</span><span>Step {step + 1} of {steps.length}</span></div>
      <div className="setup-progress"><span style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
      <form className="setup-form" ref={formRef} onSubmit={continueSetup}>
        {step === 0 && <>
          <SectionIntro eyebrow="YOUR ACCOUNT" title="Your owner account" description="These details identify the owner record associated with this workspace." />
          <div className="setup-form-grid">
            <Field label="Full name" value={form.owner.fullName} onChange={(value) => updateOwner('fullName', value)} required readOnly />
            <Field label="Email address" value={form.owner.email} onChange={(value) => updateOwner('email', value)} type="email" required readOnly />
            <Field label="Phone number" value={form.owner.phone} onChange={(value) => updateOwner('phone', value)} type="tel" required readOnly />
          </div>
          <div className="setup-info"><ShieldCheck size={17} /><p>Your account details are already saved. This setup adds the hostels, rooms, beds, and hosteller records to that account.</p></div>
        </>}

        {step === 1 && <>
          <SectionIntro eyebrow="PROPERTY PROFILE" title="Add your hostels" description="An owner can manage multiple properties. Add the details for each hostel in this workspace." />
          <div className="setup-record-list">{form.hostels.map((hostel, index) => <section className="setup-record-card" key={hostel.id}>
            <div className="setup-record-head"><div className="setup-record-number"><Building2 size={16} /> Hostel {index + 1}</div>{form.hostels.length > 1 && <button type="button" className="setup-remove" onClick={() => removeHostel(hostel.id)}><Trash2 size={15} /> Remove</button>}</div>
            <div className="setup-form-grid">
              <Field label="Hostel name" value={hostel.name} onChange={(value) => updateHostel(hostel.id, 'name', value)} placeholder="e.g. Maple House" required />
              <Field label="Location / area" value={hostel.location} onChange={(value) => updateHostel(hostel.id, 'location', value)} placeholder="Koramangala, Bengaluru" required />
              <Field label="City" value={hostel.city} onChange={(value) => updateHostel(hostel.id, 'city', value)} placeholder="Bengaluru" />
              <Field label="Address" value={hostel.addressLine} onChange={(value) => updateHostel(hostel.id, 'addressLine', value)} placeholder="Street, area, landmark" />
              <Field label="Monthly food expense (₹)" value={hostel.monthlyFoodExpense} onChange={(value) => updateHostel(hostel.id, 'monthlyFoodExpense', value)} type="number" min="0" step="0.01" placeholder="0.00" />
              <Field label="Number of floors" value={hostel.floorCount} onChange={(value) => updateHostel(hostel.id, 'floorCount', value)} type="number" min="1" max="100" required hint="We use this to label imported rooms. You can change each room's floor below." />
            </div>
          </section>)}</div>
          <button type="button" className="setup-add-card" onClick={addHostel}><Plus size={16} /> Add another hostel</button>
        </>}

        {step === 2 && <>
          <SectionIntro eyebrow="PROPERTY LAYOUT" title="Add rooms and beds" description="Add rooms within each hostel, then list their beds. Occupancy is recorded against hosteller admissions in the next step." />
          {importedRows.length > 0 && <section className="setup-import-rooms">
            <div className="setup-import-rooms-head"><div><FileSpreadsheet size={17} /><div><b>{importedRows.length} imported hosteller{importedRows.length === 1 ? '' : 's'}</b><small>{importedRoomGroups.length} room number{importedRoomGroups.length === 1 ? '' : 's'} detected</small></div></div></div>
            <p>Choose the hostel, then assign each room number to a floor. We will create one bed per imported hosteller in that room. You can review and change every assignment before saving.</p>
            <SelectField label="Hostel for these hostellers" value={importTargetHostelId} onChange={setImportTargetHostelId} required>
              {form.hostels.map((hostel) => <option key={hostel.id} value={hostel.id}>{hostel.name || 'Unnamed hostel'}</option>)}
            </SelectField>
            {importedRoomGroups.length > 0 && <div className="setup-import-room-mapping">{importedRoomGroups.map((group) => {
              const hostel = form.hostels.find((item) => item.id === importTargetHostelId);
              const existing = hostel?.rooms.find((room) => room.roomNumber.trim().toLowerCase() === group.roomNumber.toLowerCase());
              const floorCount = Math.max(1, Math.min(100, Number(hostel?.floorCount) || 1));
              return <div className="setup-import-room-row" key={group.roomNumber}>
                <span><b>Room {group.roomNumber}</b><small>{group.count} hosteller{group.count === 1 ? '' : 's'} · {existing ? `${existing.floorName} (existing)` : `${group.count} bed${group.count === 1 ? '' : 's'} to add`}</small></span>
                {existing ? <span className="setup-import-floor-existing">{existing.floorName}</span> : <SelectField label={`Floor for room ${group.roomNumber}`} value={roomFloorSelections[group.roomNumber] ?? '0'} onChange={(value) => setRoomFloorSelections((current) => ({ ...current, [group.roomNumber]: value }))}>
                  {Array.from({ length: floorCount }, (_, floor) => <option key={floor} value={floor}>{floor === 0 ? 'Ground floor' : floor === 1 ? 'First floor' : floor === 2 ? 'Second floor' : floor === 3 ? 'Third floor' : `Floor ${floor}`}</option>)}
                </SelectField>}
              </div>;
            })}</div>}
            {importError && <p className="setup-import-error" role="alert">{importError}</p>}
            <button type="button" className="setup-inline-button" disabled={!importedRoomGroups.length} onClick={applyImportedRooms}><Check size={15} />Assign rooms and beds</button>
          </section>}
          <div className="setup-record-list">{form.hostels.map((hostel, hostelIndex) => <section className="setup-property-layout" key={hostel.id}>
            <div className="setup-property-layout-head"><Building2 size={16} /><div><span>HOSTEL {hostelIndex + 1}</span><strong>{hostel.name || 'Name your hostel'}</strong></div></div>
            {hostel.rooms.map((room, roomIndex) => <section className="setup-record-card" key={room.id}>
              <div className="setup-record-head"><div className="setup-record-number"><DoorOpen size={16} /> Room {roomIndex + 1}</div>{hostel.rooms.length > 1 && <button type="button" className="setup-remove" onClick={() => removeRoom(hostel.id, room.id)} aria-label={`Remove room ${roomIndex + 1}`}><Trash2 size={15} /> Remove</button>}</div>
              <div className="setup-form-grid">
                <Field label="Room number" value={room.roomNumber} onChange={(value) => updateRoom(hostel.id, room.id, 'roomNumber', value)} placeholder="e.g. 101" required />
                <Field label="Floor name" value={room.floorName} onChange={(value) => updateRoom(hostel.id, room.id, 'floorName', value)} placeholder="Ground floor" required />
                <Field label="Floor number" value={room.floorNumber} onChange={(value) => updateRoom(hostel.id, room.id, 'floorNumber', value)} type="number" min="0" required />
                <SelectField label="Room type" value={room.roomType} onChange={(value) => updateRoom(hostel.id, room.id, 'roomType', value)} required>
                  <option value="SINGLE">Single</option><option value="DOUBLE">Double</option><option value="DORMITORY">Dormitory</option><option value="MIXED">Mixed</option><option value="FEMALE">Female</option><option value="MALE">Male</option><option value="OTHER">Other</option>
                </SelectField>
                <Field label="Monthly room expense (₹)" value={room.monthlyRoomExpense} onChange={(value) => updateRoom(hostel.id, room.id, 'monthlyRoomExpense', value)} type="number" min="0" step="0.01" placeholder="0.00" />
              </div>
              <div className="setup-bed-list"><div className="setup-subhead"><div><BedDouble size={15} /><b>Beds in this room</b></div><button type="button" className="setup-inline-button" onClick={() => addBed(hostel.id, room.id)}><Plus size={14} /> Add bed</button></div>
                <div className="setup-bed-fields">{room.beds.map((bed, bedIndex) => <div className="setup-bed-input" key={`${room.id}-bed-${bedIndex}`}><label className="setup-field"><span>Bed {bedIndex + 1}</span><input data-room-without-bed={room.beds.length === 1 ? 'true' : undefined} value={bed} onChange={(event) => updateBed(hostel.id, room.id, bedIndex, event.target.value)} required /></label>{room.beds.length > 1 && <button type="button" className="setup-icon-remove" onClick={() => removeBed(hostel.id, room.id, bedIndex)} aria-label={`Remove bed ${bed}`}><Trash2 size={14} /></button>}</div>)}</div>
              </div>
            </section>)}
            <button type="button" className="setup-add-card" onClick={() => addRoom(hostel.id)}><Plus size={16} /> Add room to {hostel.name || `Hostel ${hostelIndex + 1}`}</button>
          </section>)}</div>
        </>}

        {step === 3 && <>
          <SectionIntro eyebrow="OCCUPANCY" title="Add current hostellers" description="Each hosteller is linked to a bed through an admission. Leave this list empty if the hostels are not occupied yet." />
          <section className="setup-import-source">
            <div><FileSpreadsheet size={17} /><span><b>{importedRows.length ? `${importedRows.length} records read` : 'Import existing hosteller records'}</b><small>Excel, CSV, or a register photo · review and edit before saving</small><small><a href="/templates/hosteller-import-template.csv" download>Download the spreadsheet template</a></small></span></div>
            <label className="setup-inline-button">{importLoading ? <><LoaderCircle size={15} className="setup-import-spinner" />Reading file…</> : <><FileSpreadsheet size={15} />Choose file or photo</>}<input type="file" accept=".xlsx,.csv,.png,.jpg,.jpeg,image/png,image/jpeg" disabled={importLoading} onChange={(event) => { const file = event.target.files?.[0]; if (file) void previewImportFile(file); event.target.value = ''; }} /></label>
          </section>
          {importWarnings.map((warning) => <div className="setup-info setup-info-warm" key={warning}><AlertTriangle size={17} /><p>{warning}</p></div>)}
          {importError && <p className="setup-import-error" role="alert">{importError}</p>}
          {form.hostellers.length === 0 ? <div className="setup-empty"><div><Users size={22} /></div><h3>No hostellers added yet</h3><p>You can add them now or continue with all beds marked available.</p><button type="button" className="secondary-button" onClick={addHosteller}><Plus size={15} /> Add a hosteller</button></div> : <div className="setup-record-list">{form.hostellers.map((person, personIndex) => <section className="setup-record-card" key={person.id}>
            <div className="setup-record-head"><div className="setup-record-number"><Users size={16} /> Hosteller {personIndex + 1}</div><button type="button" className="setup-remove" onClick={() => removeHosteller(person.id)}><Trash2 size={15} /> Remove</button></div>
            <div className="setup-form-grid">
              <Field label="Full name" value={person.fullName} onChange={(value) => updateHosteller(person.id, 'fullName', value)} placeholder="Hosteller's full name" required />
              <Field label="Phone number" value={person.phone} onChange={(value) => updateHosteller(person.id, 'phone', value)} type="tel" placeholder="+91 98765 43210" required pattern="^\\+?[1-9][0-9]{7,14}$" />
              <Field label="Email address" value={person.email} onChange={(value) => updateHosteller(person.id, 'email', value)} type="email" placeholder="Optional" />
              {person.importRoomNumber && <Field label="Room number from file" value={person.importRoomNumber} onChange={(value) => updateHosteller(person.id, 'importRoomNumber', value)} placeholder="Room number" />}
              <SelectField label="Assign bed" value={person.bedKey} onChange={(value) => updateHosteller(person.id, 'bedKey', value)} required><option value="">Choose a bed</option>{beds.map((bed) => <option key={bed.key} value={bed.key} disabled={occupiedBedsForPerson(person.id).has(bed.key)}>{bed.label}</option>)}</SelectField>
              <Field label="Emergency contact name" value={person.emergencyContactName} onChange={(value) => updateHosteller(person.id, 'emergencyContactName', value)} placeholder="Optional" />
              <Field label="Emergency contact phone" value={person.emergencyContactPhone} onChange={(value) => updateHosteller(person.id, 'emergencyContactPhone', value)} type="tel" placeholder="Optional" />
              <Field label="Identity document type" value={person.identityDocumentType} onChange={(value) => updateHosteller(person.id, 'identityDocumentType', value)} placeholder="e.g. Aadhaar, passport" />
              <Field label="Identity document number" value={person.identityDocumentNumber} onChange={(value) => updateHosteller(person.id, 'identityDocumentNumber', value)} placeholder="Optional" />
            </div>
            <div className="setup-subsection-title">Admission & payment details</div>
            <div className="setup-form-grid">
              <Field label="Joining date" value={person.joiningDate} onChange={(value) => updateHosteller(person.id, 'joiningDate', value)} type="date" required />
              <Field label="Expected vacating date" value={person.expectedVacatingDate} onChange={(value) => updateHosteller(person.id, 'expectedVacatingDate', value)} type="date" />
              <Field label="Monthly fee (₹)" value={person.monthlyFee} onChange={(value) => updateHosteller(person.id, 'monthlyFee', value)} type="number" min="0" step="0.01" placeholder="0.00" required />
              <Field label="Advance amount (₹)" value={person.advanceAmount} onChange={(value) => updateHosteller(person.id, 'advanceAmount', value)} type="number" min="0" step="0.01" placeholder="0.00" />
              <Field label="Next due date" value={person.nextDueDate} onChange={(value) => updateHosteller(person.id, 'nextDueDate', value)} type="date" />
              <label className="setup-field setup-field-wide"><span>Notes</span><textarea value={person.notes} onChange={(event) => updateHosteller(person.id, 'notes', event.target.value)} rows="2" placeholder="Optional notes for this admission" /></label>
            </div>
            {person.importIssues?.length > 0 && <p className="setup-import-error" role="alert">Please review: {person.importIssues.join(' ')}</p>}
          </section>)}</div>}
          {form.hostellers.length > 0 && <button type="button" className="setup-add-card" onClick={addHosteller} disabled={occupiedBeds >= totalBeds}><Plus size={16} /> Add another hosteller</button>}
        </>}

        {step === 4 && <>
          <SectionIntro eyebrow="CHECK YOUR DETAILS" title="Review before saving" description="Go back to edit hostel details, room floors, beds, and every hosteller record. Nothing is saved until you finish this step." />
          <div className="setup-review-owner"><div className="setup-review-avatar">{form.owner.fullName.split(/\s+/).map((name) => name[0]).slice(0, 2).join('').toUpperCase() || 'OW'}</div><div><span>OWNER</span><strong>{form.owner.fullName}</strong><small>{form.owner.email} · {form.owner.phone}</small></div></div>
          <div className="setup-review-card"><div className="setup-review-title"><Building2 size={17} /><div><span>OWNER PORTFOLIO</span><strong>{form.hostels.length} {form.hostels.length === 1 ? 'hostel' : 'hostels'}</strong></div></div><div className="setup-review-stats"><div><span>Rooms</span><strong>{totalRooms}</strong></div><div><span>Beds</span><strong>{totalBeds}</strong></div><div><span>Occupied</span><strong>{occupiedBeds}</strong></div><div><span>Available</span><strong>{totalBeds - occupiedBeds}</strong></div></div></div>
          {form.hostels.map((hostel) => <div className="setup-review-card" key={hostel.id}><div className="setup-review-title"><Building2 size={17} /><div><span>HOSTEL</span><strong>{hostel.name}</strong><small>{[hostel.location, hostel.city].filter(Boolean).join(' · ')}</small></div></div><div className="setup-review-room-list">{hostel.rooms.map((room) => <div key={room.id}><span>Room {room.roomNumber || '—'} <small>{room.floorName}</small></span><b>{room.beds.length} {room.beds.length === 1 ? 'bed' : 'beds'}</b></div>)}</div></div>)}
          <div className="setup-review-card"><div className="setup-review-title"><Users size={17} /><div><span>HOSTELLERS & ADMISSIONS</span><strong>{form.hostellers.length} hostellers entered</strong></div></div>{form.hostellers.length > 0 ? <div className="setup-review-room-list">{form.hostellers.map((person) => <div key={person.id}><span>{person.fullName} <small>{person.phone}</small></span><b>{beds.find((bed) => bed.key === person.bedKey)?.label || 'No bed assigned'}</b></div>)}</div> : <p className="setup-review-empty">No hostellers entered. All beds will begin as available in your setup.</p>}</div>
          <div className="setup-info setup-info-warm"><ShieldCheck size={17} /><p>When you finish, your hostels, rooms, beds, hosteller profiles, and active admissions are saved together.</p></div>
        </>}

        {setupError && <p className="setup-import-error" role="alert">{setupError}</p>}
        <footer className="setup-form-footer"><div>{step > 0 && <button type="button" className="setup-back" disabled={saving} onClick={() => setStep((current) => current - 1)}><ChevronLeft size={16} /> Back</button>}</div><div><span className="setup-footer-hint">{step === steps.length - 1 ? 'Review every imported field before saving' : 'Your progress stays on this page'}</span><button type="submit" className="primary-button" disabled={saving || importLoading}>{saving ? <><LoaderCircle size={16} className="setup-import-spinner" /> Saving setup…</> : step === steps.length - 1 ? 'Save hostel setup' : 'Continue'}{!saving && (step === steps.length - 1 ? <Check size={16} /> : <ChevronRight size={16} />)}</button></div></footer>
      </form>
    </section>
  </main>;
}
