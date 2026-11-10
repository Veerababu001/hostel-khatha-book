import { useMemo, useRef, useState } from 'react';
import { ArrowRight, BedDouble, Building2, Check, ChevronLeft, ChevronRight, ClipboardList, DoorOpen, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';

const steps = [
  { label: 'Owner profile', icon: ShieldCheck },
  { label: 'Hostel details', icon: Building2 },
  { label: 'Rooms & beds', icon: DoorOpen },
  { label: 'Hostellers', icon: Users },
  { label: 'Review', icon: ClipboardList },
];

const makeId = () => Math.random().toString(36).slice(2, 10);
const newRoom = () => ({ id: makeId(), floorNumber: '0', floorName: 'Ground floor', roomNumber: '', roomType: 'DORMITORY', monthlyRoomExpense: '', beds: ['B1'] });
const newHostel = () => ({ id: makeId(), name: '', location: '', addressLine: '', city: '', monthlyFoodExpense: '', rooms: [newRoom()] });
const newHosteller = () => ({
  id: makeId(), fullName: '', phone: '', email: '', emergencyContactName: '', emergencyContactPhone: '',
  identityDocumentType: '', identityDocumentNumber: '', bedKey: '', admissionStatus: 'ACTIVE', joiningDate: '',
  expectedVacatingDate: '', monthlyFee: '', advanceAmount: '', outstandingDue: '0', nextDueDate: '', paymentStatus: 'PENDING', notes: '',
});

function Field({ label, value, onChange, type = 'text', placeholder, required = false, min, step, hint }) {
  return <label className="setup-field"><span>{label}{required && <b> *</b>}</span><input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} min={min} step={step} />{hint && <small>{hint}</small>}</label>;
}

function SelectField({ label, value, onChange, children, required = false }) {
  return <label className="setup-field"><span>{label}{required && <b> *</b>}</span><select value={value} onChange={(event) => onChange(event.target.value)} required={required}>{children}</select></label>;
}

function SectionIntro({ eyebrow, title, description }) {
  return <div className="setup-section-intro"><span className="section-kicker">{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>;
}

export default function OwnerSetup({ onComplete, initialOwner = {} }) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => ({
    owner: { fullName: initialOwner.fullName || '', email: initialOwner.email || '', phone: initialOwner.phone || '' },
    hostels: [newHostel()],
    hostellers: [],
  }));
  const formRef = useRef(null);

  const beds = useMemo(() => form.hostels.flatMap((hostel) => hostel.rooms.flatMap((room) => room.beds.map((bed) => ({
    key: `${hostel.id}:${room.id}:${bed}`,
    label: `${hostel.name || 'Hostel'} · ${room.roomNumber ? `Room ${room.roomNumber}` : 'Room not numbered'} · ${bed}`,
  })))), [form.hostels]);

  const occupiedBedKeys = new Set(form.hostellers.map((person) => person.bedKey).filter(Boolean));
  const occupiedBeds = occupiedBedKeys.size;
  const totalBeds = beds.length;
  const totalRooms = form.hostels.reduce((sum, hostel) => sum + hostel.rooms.length, 0);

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
  const updateHosteller = (id, field, value) => setForm((current) => ({ ...current, hostellers: current.hostellers.map((person) => person.id === id ? { ...person, [field]: value } : person) }));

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

  const continueSetup = (event) => {
    event.preventDefault();
    if (!formRef.current?.reportValidity()) return;
    if (step === 2 && form.hostels.some((hostel) => hostel.rooms.length === 0 || hostel.rooms.some((room) => room.beds.length === 0))) {
      formRef.current.querySelector('[data-room-without-bed]')?.focus();
      return;
    }
    if (step < steps.length - 1) setStep((current) => current + 1);
    else onComplete(form);
  };

  const occupiedBedsForPerson = (personId) => new Set(form.hostellers.filter((person) => person.id !== personId).map((person) => person.bedKey).filter(Boolean));

  return <main className="setup-shell">
    <aside className="setup-rail">
      <div className="setup-brand"><img className="setup-brand-mark" src="/brand/hostel-katha-book-mark.png" alt="" /><span>Hostel Katha Book</span></div>
      <div className="setup-rail-copy"><span className="section-kicker">OWNER WORKSPACE</span><h1>Start with a clear picture of your hostel.</h1><p>Add your property and occupancy details. You can refine them later when database actions are connected.</p></div>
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
          <SectionIntro eyebrow="YOUR ACCOUNT" title="A little about you" description="These details identify the owner record associated with this workspace." />
          <div className="setup-form-grid">
            <Field label="Full name" value={form.owner.fullName} onChange={(value) => updateOwner('fullName', value)} placeholder="e.g. Vivek Kumar" required />
            <Field label="Email address" value={form.owner.email} onChange={(value) => updateOwner('email', value)} type="email" placeholder="you@example.com" required />
            <Field label="Phone number" value={form.owner.phone} onChange={(value) => updateOwner('phone', value)} type="tel" placeholder="+91 98765 43210" required />
          </div>
          <div className="setup-info"><ShieldCheck size={17} /><p>Your sign-up details are prefilled here. You can review or edit them before continuing; this prototype does not save the profile yet.</p></div>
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
            </div>
          </section>)}</div>
          <button type="button" className="setup-add-card" onClick={addHostel}><Plus size={16} /> Add another hostel</button>
        </>}

        {step === 2 && <>
          <SectionIntro eyebrow="PROPERTY LAYOUT" title="Add rooms and beds" description="Add rooms within each hostel, then list their beds. Occupancy is recorded against hosteller admissions in the next step." />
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
          {form.hostellers.length === 0 ? <div className="setup-empty"><div><Users size={22} /></div><h3>No hostellers added yet</h3><p>You can add them now or continue with all beds marked available.</p><button type="button" className="secondary-button" onClick={addHosteller}><Plus size={15} /> Add a hosteller</button></div> : <div className="setup-record-list">{form.hostellers.map((person, personIndex) => <section className="setup-record-card" key={person.id}>
            <div className="setup-record-head"><div className="setup-record-number"><Users size={16} /> Hosteller {personIndex + 1}</div><button type="button" className="setup-remove" onClick={() => removeHosteller(person.id)}><Trash2 size={15} /> Remove</button></div>
            <div className="setup-form-grid">
              <Field label="Full name" value={person.fullName} onChange={(value) => updateHosteller(person.id, 'fullName', value)} placeholder="Hosteller's full name" required />
              <Field label="Phone number" value={person.phone} onChange={(value) => updateHosteller(person.id, 'phone', value)} type="tel" placeholder="+91 98765 43210" required />
              <Field label="Email address" value={person.email} onChange={(value) => updateHosteller(person.id, 'email', value)} type="email" placeholder="Optional" />
              <SelectField label="Assign bed" value={person.bedKey} onChange={(value) => updateHosteller(person.id, 'bedKey', value)} required><option value="">Choose a bed</option>{beds.map((bed) => <option key={bed.key} value={bed.key} disabled={occupiedBedsForPerson(person.id).has(bed.key)}>{bed.label}</option>)}</SelectField>
              <Field label="Emergency contact name" value={person.emergencyContactName} onChange={(value) => updateHosteller(person.id, 'emergencyContactName', value)} placeholder="Optional" />
              <Field label="Emergency contact phone" value={person.emergencyContactPhone} onChange={(value) => updateHosteller(person.id, 'emergencyContactPhone', value)} type="tel" placeholder="Optional" />
              <Field label="Identity document type" value={person.identityDocumentType} onChange={(value) => updateHosteller(person.id, 'identityDocumentType', value)} placeholder="e.g. Aadhaar, passport" />
              <Field label="Identity document number" value={person.identityDocumentNumber} onChange={(value) => updateHosteller(person.id, 'identityDocumentNumber', value)} placeholder="Optional" />
            </div>
            <div className="setup-subsection-title">Admission & payment details</div>
            <div className="setup-form-grid">
              <SelectField label="Admission status" value={person.admissionStatus} onChange={(value) => updateHosteller(person.id, 'admissionStatus', value)} required><option value="ACTIVE">Active</option><option value="VACATING">Vacating</option></SelectField>
              <Field label="Joining date" value={person.joiningDate} onChange={(value) => updateHosteller(person.id, 'joiningDate', value)} type="date" required />
              <Field label="Expected vacating date" value={person.expectedVacatingDate} onChange={(value) => updateHosteller(person.id, 'expectedVacatingDate', value)} type="date" />
              <Field label="Monthly fee (₹)" value={person.monthlyFee} onChange={(value) => updateHosteller(person.id, 'monthlyFee', value)} type="number" min="0" step="0.01" placeholder="0.00" required />
              <Field label="Advance amount (₹)" value={person.advanceAmount} onChange={(value) => updateHosteller(person.id, 'advanceAmount', value)} type="number" min="0" step="0.01" placeholder="0.00" />
              <Field label="Outstanding due (₹)" value={person.outstandingDue} onChange={(value) => updateHosteller(person.id, 'outstandingDue', value)} type="number" min="0" step="0.01" placeholder="0.00" />
              <Field label="Next due date" value={person.nextDueDate} onChange={(value) => updateHosteller(person.id, 'nextDueDate', value)} type="date" />
              <SelectField label="Payment status" value={person.paymentStatus} onChange={(value) => updateHosteller(person.id, 'paymentStatus', value)}><option value="PAID">Paid</option><option value="PENDING">Pending</option><option value="OVERDUE">Overdue</option><option value="PARTIALLY_PAID">Partially paid</option></SelectField>
              <label className="setup-field setup-field-wide"><span>Notes</span><textarea value={person.notes} onChange={(event) => updateHosteller(person.id, 'notes', event.target.value)} rows="2" placeholder="Optional notes for this admission" /></label>
            </div>
          </section>)}</div>}
          {form.hostellers.length > 0 && <button type="button" className="setup-add-card" onClick={addHosteller} disabled={occupiedBeds >= totalBeds}><Plus size={16} /> Add another hosteller</button>}
        </>}

        {step === 4 && <>
          <SectionIntro eyebrow="CHECK YOUR DETAILS" title="Your hostel setup at a glance" description="Review what you entered. Completing this step opens the sample dashboard; these details are not saved yet." />
          <div className="setup-review-owner"><div className="setup-review-avatar">{form.owner.fullName.split(/\s+/).map((name) => name[0]).slice(0, 2).join('').toUpperCase() || 'OW'}</div><div><span>OWNER</span><strong>{form.owner.fullName}</strong><small>{form.owner.email} · {form.owner.phone}</small></div></div>
          <div className="setup-review-card"><div className="setup-review-title"><Building2 size={17} /><div><span>OWNER PORTFOLIO</span><strong>{form.hostels.length} {form.hostels.length === 1 ? 'hostel' : 'hostels'}</strong></div></div><div className="setup-review-stats"><div><span>Rooms</span><strong>{totalRooms}</strong></div><div><span>Beds</span><strong>{totalBeds}</strong></div><div><span>Occupied</span><strong>{occupiedBeds}</strong></div><div><span>Available</span><strong>{totalBeds - occupiedBeds}</strong></div></div></div>
          {form.hostels.map((hostel) => <div className="setup-review-card" key={hostel.id}><div className="setup-review-title"><Building2 size={17} /><div><span>HOSTEL</span><strong>{hostel.name}</strong><small>{[hostel.location, hostel.city].filter(Boolean).join(' · ')}</small></div></div><div className="setup-review-room-list">{hostel.rooms.map((room) => <div key={room.id}><span>Room {room.roomNumber || '—'} <small>{room.floorName}</small></span><b>{room.beds.length} {room.beds.length === 1 ? 'bed' : 'beds'}</b></div>)}</div></div>)}
          <div className="setup-review-card"><div className="setup-review-title"><Users size={17} /><div><span>HOSTELLERS & ADMISSIONS</span><strong>{form.hostellers.length} hostellers entered</strong></div></div>{form.hostellers.length > 0 ? <div className="setup-review-room-list">{form.hostellers.map((person) => <div key={person.id}><span>{person.fullName} <small>{person.phone}</small></span><b>{beds.find((bed) => bed.key === person.bedKey)?.label || 'No bed assigned'}</b></div>)}</div> : <p className="setup-review-empty">No hostellers entered. All beds will begin as available in your setup.</p>}</div>
          <div className="setup-info setup-info-warm"><ShieldCheck size={17} /><p>Database tables are ready, but this prototype does not yet write to them. The business/API layer will connect this form and real sign-in later.</p></div>
        </>}

        <footer className="setup-form-footer"><div>{step > 0 && <button type="button" className="setup-back" onClick={() => setStep((current) => current - 1)}><ChevronLeft size={16} /> Back</button>}</div><div><span className="setup-footer-hint">{step === steps.length - 1 ? 'Continue to the sample dashboard' : 'Your progress stays on this page'}</span><button type="submit" className="primary-button">{step === steps.length - 1 ? 'Open sample dashboard' : 'Continue'}{step === steps.length - 1 ? <ArrowRight size={16} /> : <ChevronRight size={16} />}</button></div></footer>
      </form>
    </section>
  </main>;
}
