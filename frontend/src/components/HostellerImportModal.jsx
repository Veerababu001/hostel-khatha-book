import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileSpreadsheet, ImagePlus, LoaderCircle, Upload, X } from "lucide-react";
import { hostellerImportApi } from "../api.js";
import "./HostellerImport.css";

const phonePattern = /^\+?[1-9][0-9]{7,14}$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function HostellerImportModal({ mode, initialFile = null, onClose, onImported }) {
  const [file, setFile] = useState(initialFile);
  const [rows, setRows] = useState([]);
  const [warnings, setWarnings] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [importedCount, setImportedCount] = useState(0);
  const fileInput = useRef(null);

  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === "Escape" && !loading && !saving) onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [loading, saving, onClose]);

  const rowIssues = useMemo(() => rows.map((row, index) => {
    const issues = [];
    const fullName = String(row.fullName || "").trim();
    const phone = String(row.phone || "").trim();
    const email = String(row.email || "").trim();
    if (!fullName) issues.push("Enter a name.");
    if (!phonePattern.test(phone)) issues.push("Enter a valid phone number.");
    if (email && !emailPattern.test(email)) issues.push("Enter a valid email address.");
    if (phone) {
      const previous = rows.findIndex((other, otherIndex) => otherIndex < index && String(other.phone || "").trim() === phone);
      if (previous >= 0) issues.push("This phone number appears more than once in this file.");
    }
    const changedPhone = phone !== row.originalPhone;
    if (!changedPhone) issues.push(...(row.issues || []));
    return issues;
  }), [rows]);
  const validCount = rowIssues.filter((issues) => issues.length === 0).length;
  const invalidCount = rows.length - validCount;

  function selectFile(nextFile) {
    setFile(nextFile || null);
    setRows([]);
    setWarnings([]);
    setError("");
  }

  function chooseAnotherFile() {
    setRows([]);
    setFile(null);
    setWarnings([]);
    setError("");
    if (fileInput.current) fileInput.current.value = "";
  }

  async function preview() {
    if (!file) { setError("Choose a file first."); return; }
    setLoading(true);
    setError("");
    try {
      const result = await hostellerImportApi.preview(file);
      setRows((result.rows || []).map((row) => ({ ...row, originalPhone: row.phone })));
      setWarnings(result.warnings || []);
    } catch (caught) {
      setError(caught.message || "Could not read this file.");
    } finally {
      setLoading(false);
    }
  }

  function updateRow(index, field, value) {
    setRows((current) => current.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row));
  }

  async function importRows() {
    const selectedRows = rows.filter((_, index) => rowIssues[index].length === 0);
    if (!selectedRows.length) return;
    setSaving(true);
    setError("");
    try {
      const result = await hostellerImportApi.confirm(selectedRows.map(({ fullName, phone, email }) => ({
        fullName: fullName.trim(), phone: phone.trim(), email: email.trim() || null,
      })));
      setImportedCount(result.importedCount || selectedRows.length);
      setRows([]);
      await onImported?.(result);
    } catch (caught) {
      setError(caught.message || "The hostellers could not be imported.");
    } finally {
      setSaving(false);
    }
  }

  const photoMode = mode === "photo";
  const done = importedCount > 0;

  return <div className="hosteller-import-backdrop" onMouseDown={(event) => event.target === event.currentTarget && !loading && !saving && onClose()}>
    <section className="hosteller-import-dialog" role="dialog" aria-modal="true" aria-labelledby="hosteller-import-title">
      <header className="hosteller-import-heading">
        <div className="hosteller-import-heading-icon">{photoMode ? <ImagePlus size={20} /> : <FileSpreadsheet size={20} />}</div>
        <div><p className="eyebrow">HOSTELLER SETUP</p><h2 id="hosteller-import-title">{done ? "Import complete" : photoMode ? "Scan a register photo" : "Import a spreadsheet"}</h2></div>
        <button className="icon-button" type="button" aria-label="Close import dialog" disabled={loading || saving} onClick={onClose}><X size={18} /></button>
      </header>

      {done ? <div className="hosteller-import-success">
        <CheckCircle2 size={32} aria-hidden="true" />
        <h3>{importedCount} hosteller {importedCount === 1 ? "profile was" : "profiles were"} added</h3>
        <p>These profiles are ready. Assign each hosteller to a room and bed from the Hostellers page.</p>
        <button className="button button-primary" type="button" onClick={onClose}>Done</button>
      </div> : <>
        {rows.length === 0 ? <>
          <p className="hosteller-import-description">{photoMode
            ? "Upload one clear JPEG or PNG page. The backend reads the text temporarily; only the details you confirm become hosteller records."
            : "Upload an Excel workbook or CSV. Use columns named Full Name and Phone; Email is optional."}</p>
          {!photoMode && <p className="hosteller-import-profile-note"><a href="/templates/hosteller-import-template.csv" download>Download the spreadsheet template</a></p>}
          {photoMode && <div className="hosteller-import-callout"><AlertTriangle size={16} /><span>Handwriting can be misread. Review and correct every extracted row before importing.</span></div>}
          <label className="hosteller-import-dropzone" htmlFor="hosteller-import-file">
            {photoMode ? <ImagePlus size={25} /> : <Upload size={25} />}
            <strong>{file?.name || (photoMode ? "Choose a register photo" : "Choose an Excel or CSV file")}</strong>
            <span>{file ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : photoMode ? "PNG or JPEG · up to 5 MB" : "XLSX or CSV · up to 5 MB"}</span>
            <input ref={fileInput} id="hosteller-import-file" type="file" accept={photoMode ? ".png,.jpg,.jpeg,image/png,image/jpeg" : ".xlsx,.csv"} onChange={(event) => selectFile(event.target.files?.[0])} />
          </label>
          {warnings.length > 0 && <div className="hosteller-import-callout"><AlertTriangle size={16} /><span>{warnings[0]}</span></div>}
          {error && <p className="inline-error" role="alert">{error}</p>}
          <div className="hosteller-import-footer"><span>Maximum 500 rows · No records are saved until you confirm.</span><button className="button button-primary" type="button" disabled={!file || loading} onClick={preview}>{loading ? <><LoaderCircle size={16} className="import-spinner" /> Reading…</> : photoMode ? "Scan and preview" : "Preview rows"}</button></div>
        </> : <>
          <div className="hosteller-import-summary">
            <div><strong>{rows.length}</strong><span>rows found</span></div>
            <div className="import-ready"><strong>{validCount}</strong><span>ready to import</span></div>
            <div className={invalidCount ? "import-needs-review" : "import-ready"}><strong>{invalidCount}</strong><span>need corrections</span></div>
          </div>
          {warnings.map((warning) => <div className="hosteller-import-callout" key={warning}><AlertTriangle size={16} /><span>{warning}</span></div>)}
          <p className="hosteller-import-description">Edit the detected details below. Rows with errors will be skipped; only the ready rows are saved.</p>
          <div className="hosteller-import-table-wrap">
            <table className="hosteller-import-table"><thead><tr><th>Source row</th><th>Full name</th><th>Phone</th><th>Email (optional)</th><th>Status</th></tr></thead><tbody>
              {rows.map((row, index) => <tr key={`${row.rowNumber}-${index}`} className={rowIssues[index].length ? "has-import-issues" : ""}>
                <td><span className="import-row-number">{row.rowNumber}</span></td>
                <td><label className="sr-only" htmlFor={`import-name-${index}`}>Full name, row {row.rowNumber}</label><input id={`import-name-${index}`} value={row.fullName || ""} maxLength={120} onChange={(event) => updateRow(index, "fullName", event.target.value)} /></td>
                <td><label className="sr-only" htmlFor={`import-phone-${index}`}>Phone, row {row.rowNumber}</label><input id={`import-phone-${index}`} type="tel" value={row.phone || ""} maxLength={16} onChange={(event) => updateRow(index, "phone", event.target.value)} /></td>
                <td><label className="sr-only" htmlFor={`import-email-${index}`}>Email, row {row.rowNumber}</label><input id={`import-email-${index}`} type="email" value={row.email || ""} maxLength={160} onChange={(event) => updateRow(index, "email", event.target.value)} /></td>
                <td>{rowIssues[index].length ? <span className="import-row-status invalid" title={rowIssues[index].join(" ")}><AlertTriangle size={14} /> Fix row</span> : <span className="import-row-status valid"><CheckCircle2 size={14} /> Ready</span>}</td>
              </tr>)}
            </tbody></table>
          </div>
          <p className="hosteller-import-profile-note">This step adds hosteller profiles. You can assign beds and create admissions from the Hostellers page.</p>
          {error && <p className="inline-error" role="alert">{error}</p>}
          <div className="hosteller-import-footer"><button className="button button-muted" type="button" disabled={saving} onClick={chooseAnotherFile}>Choose another file</button><button className="button button-primary" type="button" disabled={!validCount || saving} onClick={importRows}>{saving ? <><LoaderCircle size={16} className="import-spinner" /> Saving…</> : `Import ${validCount} ready ${validCount === 1 ? "hosteller" : "hostellers"}`}</button></div>
        </>}
      </>}
    </section>
  </div>;
}
