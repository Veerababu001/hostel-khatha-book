import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, ImagePlus, LoaderCircle, Upload, X } from 'lucide-react';
import { api, hostelStructureImportApi } from '../api.js';
import './HostelStructureImportModal.css';

const roomTypes = ['SINGLE', 'DOUBLE', 'DORMITORY', 'MIXED', 'FEMALE', 'MALE', 'OTHER'];

export default function HostelStructureImportModal({ mode, onClose, onImported }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const input = useRef(null);
  const photoMode = mode === 'photo';

  useEffect(() => {
    const close = (event) => { if (event.key === 'Escape' && !loading && !saving) onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [loading, saving, onClose]);

  const roomIssues = useMemo(() => (preview?.rooms || []).map((room, index) => {
    const issues = [];
    if (!String(room.floorName || '').trim()) issues.push('Add a floor name.');
    if (!Number.isInteger(Number(room.floorNumber)) || Number(room.floorNumber) < 0) issues.push('Enter a valid floor number.');
    if (!String(room.roomNumber || '').trim()) issues.push('Add a room number.');
    if (!roomTypes.includes(String(room.roomType || '').toUpperCase())) issues.push('Choose a room type.');
    if (!room.bedNumbers?.length || room.bedNumbers.some((bed) => !String(bed).trim())) issues.push('Add at least one bed.');
    if (new Set((room.bedNumbers || []).map((bed) => String(bed).trim().toLocaleLowerCase())).size !== (room.bedNumbers || []).length) issues.push('Bed numbers must be unique in a room.');
    if (!Number.isFinite(Number(room.monthlyRoomExpense)) || Number(room.monthlyRoomExpense) < 0) issues.push('Enter a valid room expense.');
    if (preview.rooms.findIndex((other, otherIndex) => otherIndex < index
      && String(other.roomNumber || '').trim().toLocaleLowerCase() === String(room.roomNumber || '').trim().toLocaleLowerCase()) >= 0) {
      issues.push('Room numbers must be unique.');
    }
    return issues;
  }), [preview]);
  const bedCount = (preview?.rooms || []).reduce((sum, room) => sum + (room.bedNumbers || []).length, 0);
  const canSave = Boolean(preview?.hostelName?.trim() && preview?.location?.trim() && Number.isFinite(Number(preview.monthlyFoodExpense)) && Number(preview.monthlyFoodExpense) >= 0 && preview.rooms.length
    && roomIssues.every((issues) => issues.length === 0));

  async function readFile() {
    if (!file) return;
    setLoading(true); setError('');
    try { setPreview(await hostelStructureImportApi.preview(file)); }
    catch (caught) { setError(caught.message || 'Could not read this file.'); }
    finally { setLoading(false); }
  }

  function updateHostel(field, value) {
    setPreview((current) => ({ ...current, [field]: value }));
  }

  function updateRoom(index, field, value) {
    setPreview((current) => ({ ...current, rooms: current.rooms.map((room, row) => row === index
      ? { ...room, [field]: field === 'bedNumbers' ? value.split(/[|,;]/).map((bed) => bed.trim()).filter(Boolean) : value }
      : room) }));
  }

  async function createHostel() {
    if (!canSave) return;
    setSaving(true); setError('');
    try {
      await api('/onboarding/initial-setup', { method: 'POST', body: {
        hostels: [{
          hostelName: preview.hostelName.trim(), location: preview.location.trim(),
          addressLine: preview.addressLine?.trim() || null, city: preview.city?.trim() || null,
          monthlyFoodExpense: Number(preview.monthlyFoodExpense || 0),
          rooms: preview.rooms.map((room) => ({
            floorNumber: Number(room.floorNumber), floorName: room.floorName.trim(),
            roomNumber: room.roomNumber.trim(), roomType: room.roomType,
            monthlyRoomExpense: Number(room.monthlyRoomExpense || 0), bedNumbers: room.bedNumbers,
          })),
        }], hostellers: [],
      } });
      setDone(true);
      await onImported?.();
    } catch (caught) { setError(caught.message || 'The hostel structure could not be created.'); }
    finally { setSaving(false); }
  }

  return <div className="hostel-import-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !loading && !saving && onClose()}>
    <section className="hostel-import-dialog" role="dialog" aria-modal="true" aria-labelledby="hostel-import-title">
      <header className="hostel-import-heading">
        <span className="hostel-import-icon">{photoMode ? <ImagePlus size={20} /> : <FileSpreadsheet size={20} />}</span>
        <div><p className="eyebrow">HOSTEL SETUP</p><h2 id="hostel-import-title">{done ? 'Hostel added' : photoMode ? 'Scan a room register photo' : 'Import a hostel sheet'}</h2></div>
        <button className="icon-button" type="button" aria-label="Close dialog" disabled={loading || saving} onClick={onClose}><X size={18} /></button>
      </header>

      {done ? <div className="hostel-import-success"><CheckCircle2 size={32} /><h3>{preview.hostelName} is ready</h3><p>{preview.rooms.length} rooms and {bedCount} beds were created. Hostellers can be added from the Hostellers page.</p><button className="button button-primary" type="button" onClick={onClose}>Done</button></div> : !preview ? <>
        <p className="hostel-import-description">{photoMode
          ? 'Choose a clear photo of a room register or room schedule. Include hostel name and location, then a table with floor number, floor name, room number, room type, room expense, and beds.'
          : 'Upload a spreadsheet with one room per row. Include hostel name, location, floor number, floor name, room number, room type, monthly room expense, and bed numbers.'}</p>
        <p className="hostel-import-template"><a href="/templates/hostel-layout-template.csv" download>Download the hostel layout template</a></p>
        {photoMode && <div className="hostel-import-note"><AlertTriangle size={16} /><span>Photo text recognition can misread details. You can review and correct all rows before saving.</span></div>}
        <label className="hostel-import-dropzone" htmlFor="hostel-structure-file">
          {photoMode ? <ImagePlus size={24} /> : <Upload size={24} />}
          <strong>{file?.name || (photoMode ? 'Choose a room register photo' : 'Choose an Excel or CSV file')}</strong>
          <span>{file ? `${(file.size / 1048576).toFixed(2)} MB` : photoMode ? 'PNG or JPEG · up to 5 MB' : 'XLSX or CSV · up to 5 MB'}</span>
          <input ref={input} id="hostel-structure-file" type="file" accept={photoMode ? '.png,.jpg,.jpeg,image/png,image/jpeg' : '.xlsx,.csv'} onChange={(event) => { setFile(event.target.files?.[0] || null); setError(''); }} />
        </label>
        {error && <p className="inline-error" role="alert">{error}</p>}
        <footer className="hostel-import-footer"><span>No hostel data is saved until you review and confirm.</span><button className="button button-primary" type="button" disabled={!file || loading} onClick={readFile}>{loading ? <><LoaderCircle size={16} /> Reading…</> : photoMode ? 'Scan and preview' : 'Preview sheet'}</button></footer>
      </> : <>
        <div className="hostel-import-summary"><strong>{preview.rooms.length} rooms</strong><span>{bedCount} beds · {preview.sourceType === 'PHOTO_OCR' ? 'photo scan' : 'spreadsheet'}</span></div>
        {(preview.warnings || []).map((warning) => <div className="hostel-import-note" key={warning}><AlertTriangle size={16} /><span>{warning}</span></div>)}
        <div className="hostel-import-form-grid">
          <label><span>Hostel name *</span><input value={preview.hostelName || ''} maxLength={150} onChange={(event) => updateHostel('hostelName', event.target.value)} /></label>
          <label><span>Location *</span><input value={preview.location || ''} maxLength={255} onChange={(event) => updateHostel('location', event.target.value)} /></label>
          <label><span>Address</span><input value={preview.addressLine || ''} maxLength={255} onChange={(event) => updateHostel('addressLine', event.target.value)} /></label>
          <label><span>City</span><input value={preview.city || ''} maxLength={100} onChange={(event) => updateHostel('city', event.target.value)} /></label>
          <label><span>Monthly food expense (INR)</span><input type="number" min="0" step="0.01" value={preview.monthlyFoodExpense ?? 0} onChange={(event) => updateHostel('monthlyFoodExpense', event.target.value)} /></label>
        </div>
        <div className="hostel-import-room-list"><div className="hostel-import-room-title"><strong>Review rooms and beds</strong><span>Fix every highlighted row before saving.</span></div>
          {preview.rooms.map((room, index) => <div className={`hostel-import-room-row${roomIssues[index].length ? ' invalid' : ''}`} key={`${room.floorNumber}-${room.roomNumber}-${index}`}>
            <label><span>Floor</span><input aria-label={`Floor name, room ${index + 1}`} value={room.floorName || ''} onChange={(event) => updateRoom(index, 'floorName', event.target.value)} /></label>
            <label className="floor-number-field"><span>No.</span><input aria-label={`Floor number, room ${index + 1}`} type="number" min="0" value={room.floorNumber ?? ''} onChange={(event) => updateRoom(index, 'floorNumber', event.target.value)} /></label>
            <label><span>Room</span><input aria-label={`Room number, row ${index + 1}`} value={room.roomNumber || ''} onChange={(event) => updateRoom(index, 'roomNumber', event.target.value)} /></label>
            <label><span>Type</span><select aria-label={`Room type, row ${index + 1}`} value={room.roomType || 'OTHER'} onChange={(event) => updateRoom(index, 'roomType', event.target.value)}>{roomTypes.map((type) => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}</select></label>
            <label><span>Room expense</span><input aria-label={`Monthly room expense, row ${index + 1}`} type="number" min="0" step="0.01" value={room.monthlyRoomExpense ?? 0} onChange={(event) => updateRoom(index, 'monthlyRoomExpense', event.target.value)} /></label>
            <label className="beds-field"><span>Beds (separate with |)</span><input aria-label={`Bed numbers, room ${room.roomNumber}`} value={(room.bedNumbers || []).join(' | ')} onChange={(event) => updateRoom(index, 'bedNumbers', event.target.value)} /></label>
            {roomIssues[index].length > 0 && <small className="hostel-import-row-error">{roomIssues[index].join(' ')}</small>}
          </div>)}
        </div>
        {error && <p className="inline-error" role="alert">{error}</p>}
        <footer className="hostel-import-footer"><button className="button button-muted" type="button" disabled={saving} onClick={() => { setPreview(null); setFile(null); }}>Choose another file</button><button className="button button-primary" type="button" disabled={!canSave || saving} onClick={createHostel}>{saving ? 'Creating…' : `Create hostel · ${preview.rooms.length} rooms · ${bedCount} beds`}</button></footer>
      </>}
    </section>
  </div>;
}
