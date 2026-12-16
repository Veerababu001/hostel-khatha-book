import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AlertCircle, ArrowLeft, ArrowRight, BedDouble, Building2, CalendarDays, ChartNoAxesCombined, Check, ChevronDown,
  CircleDollarSign, FileSpreadsheet, House, ImagePlus, LogOut, Menu, Plus, ReceiptText, RefreshCw, Search,
  Settings, Trash2, Users, X,
} from "lucide-react";
import { api, authApi, clearToken, getToken, setToken } from "./api.js";
import HostellerImportModal from "./components/HostellerImportModal.jsx";
import HostelStructureImportModal from "./components/HostelStructureImportModal.jsx";
import OwnerSetup from "./components/OwnerSetup.jsx";
import "./ManagedFloorModel.css";
import HostelElevation from "./HostelElevation.jsx";
import OwnerSettings from "./OwnerSettings.jsx";
import ExpensesPage from "./ExpensesPage.jsx";
import OverviewPage from "./OverviewPage.jsx";

const money = (value) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
}).format(Number(value || 0));
const hostelSaveBody = (hostel, elevationDesign = hostel.elevationDesign || 'courtyard') => ({
  hostelName: hostel.hostelName,
  location: hostel.location,
  addressLine: hostel.addressLine || null,
  addressLine2: hostel.addressLine2 || null,
  city: hostel.city || null,
  pincode: hostel.pincode || null,
  state: hostel.state || null,
  country: hostel.country || null,
  locationUrl: hostel.locationUrl || null,
  imageUrl: hostel.imageUrl || null,
  monthlyFoodExpense: Number(hostel.monthlyFoodExpense || 0),
  status: hostel.status || 'ACTIVE',
  elevationDesign,
});
const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const monthStart = () => `${today().slice(0, 7)}-01`;
const messageFrom = (error) => error instanceof Error ? error.message : "Something went wrong. Please try again.";

const navigation = [
  { id: "overview", label: "Overview", icon: ChartNoAxesCombined },
  { id: "hostels", label: "My hostels", icon: Building2 },
  { id: "hostellers", label: "Hostellers", icon: Users },
  { id: "payments", label: "Payments & dues", icon: CircleDollarSign },
  { id: "expenses", label: "Expenses", icon: ReceiptText },
];

const authSlides = [
  { image: '/backgrounds/hostel-courtyard.svg', label: 'HOSTEL OPERATIONS', title: 'Every bed, every detail, in one place.', description: 'Clear records for the people and places you care for.' },
  { image: '/backgrounds/hostel-evening.svg', label: 'A CLEARER WORKSPACE', title: 'Know what is happening across every hostel.', description: 'Track occupancy, collections, and expenses at a glance.' },
  { image: '/backgrounds/hostel-rooms.svg', label: 'MADE FOR OWNERS', title: 'Spend less time searching through records.', description: 'Keep rooms, hostellers, and payments connected.' },
];

function Badge({ children }) {
  const value = String(children || "UNKNOWN");
  return <span className={`badge badge-${value.toLowerCase().replaceAll("_", "-")}`}>{value.replaceAll("_", " ")}</span>;
}

function InlineError({ message }) {
  return <div className="inline-error" role="alert"><AlertCircle size={16} />{message}</div>;
}

function Modal({ title, onClose, children, wide = false }) {
  return createPortal(<div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className={`modal${wide ? " modal-wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-heading"><div><p className="eyebrow">HOSTEL KATHA BOOK</p><h2>{title}</h2></div><button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={18} /></button></div>
      {children}
    </section>
  </div>, document.body);
}

function FormModal({ title, fields, onClose, onSubmit, submitLabel = "Save" }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const values = Object.fromEntries(fields.map((field) => {
      const value = new FormData(event.currentTarget).get(field.name);
      if (field.type === "number") return [field.name, value === "" ? (field.required ? 0 : null) : Number(value)];
      return [field.name, value || null];
    }));
    try {
      await onSubmit(values);
      onClose();
    } catch (caught) {
      setError(messageFrom(caught));
    } finally {
      setSaving(false);
    }
  }
  return <Modal title={title} onClose={onClose}>
    <form className="form-grid" onSubmit={submit}>
      {fields.map((field) => <label className={field.full ? "field field-full" : "field"} key={field.name}>
        <span>{field.label}{field.required && <b className="required"> *</b>}</span>
        {field.type === "select" ? <select name={field.name} defaultValue={field.value ?? ""} required={field.required}>
          {field.options.map((option) => {
            const value = typeof option === "object" ? option.value : option;
            const label = typeof option === "object" ? option.label : option.replaceAll("_", " ");
            return <option value={value} key={value}>{label}</option>;
          })}
        </select> : field.type === "textarea" ? <textarea name={field.name} rows={3} defaultValue={field.value || ""} required={field.required} /> : <input name={field.name} type={field.type || "text"} defaultValue={field.value ?? ""} required={field.required} min={field.type === "number" ? 0 : undefined} step={field.type === "number" ? field.step || "0.01" : undefined} />}
      </label>)}
      {error && <div className="field-full"><InlineError message={error} /></div>}
      <div className="form-actions field-full"><button type="button" className="button button-muted" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={saving}>{saving ? "Saving..." : submitLabel}</button></div>
    </form>
  </Modal>;
}

function AdmissionModal({ hostels, hostellers, initialHostelId, preferredBedId, initialCreateHosteller = false, onClose, onHostellerCreated, onSubmit }) {
  const [hostelId, setHostelId] = useState(String(initialHostelId || ""));
  const [hostellerId, setHostellerId] = useState(hostellers.find((person) => person.status === "ACTIVE")?.hostellerId?.toString() || "");
  const [creatingHosteller, setCreatingHosteller] = useState(initialCreateHosteller);
  const [beds, setBeds] = useState([]);
  const [bedId, setBedId] = useState("");
  const [loadingBeds, setLoadingBeds] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    setBeds([]);
    setBedId("");
    setLoadingBeds(false);
    setError("");
    if (!hostelId) return () => { current = false; };
    setLoadingBeds(true);
    async function loadAvailableBeds() {
      try {
        const rooms = await api(`/hostels/${hostelId}/rooms`);
        const bedLists = await Promise.all(rooms.map((room) => api(`/hostels/${hostelId}/rooms/${room.roomId}/beds`)));
        const available = bedLists.flat().filter((bed) => bed.status === "AVAILABLE");
        if (!current) return;
        setBeds(available.map((bed) => {
          const room = rooms.find((item) => String(item.roomId) === String(bed.roomId));
          return { ...bed, label: `${room?.roomNumber || "Room"} · ${bed.bedNumber}` };
        }));
        setBedId(available.some((bed) => String(bed.bedId) === String(preferredBedId)) ? String(preferredBedId) : "");
      } catch (caught) {
        if (current) setError(messageFrom(caught));
      } finally {
        if (current) setLoadingBeds(false);
      }
    }
    void loadAvailableBeds();
    return () => { current = false; };
  }, [hostelId, preferredBedId]);

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      let selectedHostellerId = hostellerId;
      if (creatingHosteller) {
        const created = await api("/hostellers", {
          method: "POST",
          body: {
            fullName: form.get("fullName"),
            phone: form.get("phone"),
            email: form.get("email") || null,
            emergencyContactName: form.get("emergencyContactName") || null,
            emergencyContactPhone: form.get("emergencyContactPhone") || null,
            status: "ACTIVE",
          },
        });
        selectedHostellerId = String(created.hostellerId);
        onHostellerCreated(created);
        setHostellerId(selectedHostellerId);
        setCreatingHosteller(false);
      }
      await onSubmit({
        hostelId,
        hostellerId: selectedHostellerId,
        bedId,
        joiningDate: form.get("joiningDate"),
        expectedVacatingDate: form.get("expectedVacatingDate") || null,
        monthlyFee: Number(form.get("monthlyFee")),
        advanceAmount: Number(form.get("advanceAmount")),
        nextDueDate: form.get("nextDueDate") || null,
        notes: form.get("notes") || null,
      });
      onClose();
    } catch (caught) {
      setError(messageFrom(caught));
    } finally {
      setSaving(false);
    }
  }

  const activeHostellers = hostellers.filter((person) => person.status === "ACTIVE");
  return <Modal title="Add hosteller" onClose={onClose} wide>
    <form className="form-grid" onSubmit={submit}>
      <label className="field field-full"><span>Hostel<b className="required"> *</b></span><select required value={hostelId} onChange={(event) => setHostelId(event.target.value)}><option value="">Select a hostel</option>{hostels.map((hostel) => <option value={hostel.hostelId} key={hostel.hostelId}>{hostel.hostelName}</option>)}</select></label>
      <label className="field field-full"><span>Hosteller<b className="required"> *</b></span><select required value={creatingHosteller ? "__new__" : hostellerId} onChange={(event) => { const value = event.target.value; setCreatingHosteller(value === "__new__"); if (value !== "__new__") setHostellerId(value); }}><option value="">Select a hosteller</option>{activeHostellers.map((person) => <option value={person.hostellerId} key={person.hostellerId}>{person.fullName} · {person.phone}</option>)}<option value="__new__">＋ Add new hosteller</option></select></label>
      {creatingHosteller && <>
        <label className="field"><span>Full name<b className="required"> *</b></span><input name="fullName" required maxLength={120} /></label>
        <label className="field"><span>Phone number<b className="required"> *</b></span><input name="phone" type="tel" required pattern="^\\+?[1-9][0-9]{7,14}$" placeholder="+919876500001" /></label>
        <label className="field"><span>Email</span><input name="email" type="email" maxLength={160} /></label>
        <label className="field"><span>Emergency contact name</span><input name="emergencyContactName" maxLength={120} /></label>
        <label className="field"><span>Emergency contact phone</span><input name="emergencyContactPhone" type="tel" pattern="^\\+?[1-9][0-9]{7,14}$" /></label>
      </>}
      <label className="field field-full"><span>Available bed<b className="required"> *</b></span><select required value={bedId} onChange={(event) => setBedId(event.target.value)} disabled={!hostelId || loadingBeds || !beds.length}><option value="">{loadingBeds ? "Loading available beds..." : beds.length ? "Select a bed" : "No available beds for this hostel"}</option>{beds.map((bed) => <option value={bed.bedId} key={bed.bedId}>{bed.label}</option>)}</select></label>
      <label className="field"><span>Joining date<b className="required"> *</b></span><input name="joiningDate" type="date" required defaultValue={today()} /></label>
      <label className="field"><span>Expected leaving date</span><input name="expectedVacatingDate" type="date" /></label>
      <label className="field"><span>Monthly fee (INR)<b className="required"> *</b></span><input name="monthlyFee" type="number" min="0" step="0.01" required defaultValue="0" /></label>
      <label className="field"><span>Advance (INR)<b className="required"> *</b></span><input name="advanceAmount" type="number" min="0" step="0.01" required defaultValue="0" /></label>
      <label className="field"><span>Next due date</span><input name="nextDueDate" type="date" defaultValue={today()} /></label>
      <label className="field field-full"><span>Notes</span><textarea name="notes" rows={3} /></label>
      {error && <div className="field-full"><InlineError message={error} /></div>}
      {!loadingBeds && hostelId && !beds.length && !error && <p className="field-full muted">This hostel has no available beds. Choose another hostel or add a bed first.</p>}
      <div className="form-actions field-full"><button type="button" className="button button-muted" onClick={onClose}>Cancel</button><button className="button button-primary" disabled={saving || loadingBeds || !beds.length}>{saving ? "Saving..." : creatingHosteller ? "Add hosteller and assign bed" : "Admit hosteller"}</button></div>
    </form>
  </Modal>;
}

function AuthScreen({ onAuthenticated, initialError }) {
  const [resetToken] = useState(() => new URLSearchParams(window.location.search).get("resetToken") || "");
  const [mode, setMode] = useState(() => new URLSearchParams(window.location.search).has("resetToken") ? "reset" : localStorage.getItem('hkb.authVisited') === 'true' ? 'login' : 'signup');
  const [error, setError] = useState(initialError || "");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [signupImportFile, setSignupImportFile] = useState(null);
  const [activeAuthSlide, setActiveAuthSlide] = useState(0);
  const reduceMotion = useReducedMotion();
  const signup = mode === "signup";
  const authSlide = authSlides[activeAuthSlide];
  useEffect(() => {
    if (reduceMotion) return undefined;
    const timer = window.setInterval(() => setActiveAuthSlide((index) => (index + 1) % authSlides.length), 6500);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);
  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    const body = Object.fromEntries(new FormData(event.currentTarget));
    delete body.initialHostellersFile;
    try {
      if (mode === "forgot") {
        await authApi.requestPasswordReset({ email: body.email });
        setMode("sent");
        setNotice("If an account uses that email, a password reset link will arrive shortly.");
        return;
      }
      if (mode === "reset") {
        if (body.password !== body.confirmPassword) {
          setError("The passwords do not match.");
          return;
        }
        await authApi.resetPassword({ token: resetToken, password: body.password });
        window.history.replaceState({}, document.title, window.location.pathname);
        localStorage.setItem('hkb.authVisited', 'true');
        setMode("login");
        setNotice("Your password has been changed. Sign in with your new password.");
        return;
      }
      const result = signup ? await authApi.signup(body) : await authApi.login(body);
      setToken(result.accessToken);
      localStorage.setItem('hkb.authVisited', 'true');
      onAuthenticated(result.owner, { createdAccount: signup, importFile: signup ? signupImportFile : null });
    } catch (caught) {
      setError(messageFrom(caught));
    } finally {
      setLoading(false);
    }
  }
  return <main className="auth-page auth-layout">
    <motion.section className="auth-visual" initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, ease: "easeOut" }}>
      <AnimatePresence initial={false} mode="sync"><motion.img key={authSlide.image} className="auth-visual-image" src={authSlide.image} alt="" aria-hidden="true" initial={reduceMotion ? false : { opacity: 0, scale: 1.035 }} animate={{ opacity: 1, scale: reduceMotion ? 1 : 1.07 }} exit={{ opacity: 0 }} transition={reduceMotion ? { duration: 0 } : { opacity: { duration: 0.8 }, scale: { duration: 7, ease: 'linear' } }} /></AnimatePresence>
      <div className="auth-visual-shade" />
      <AnimatePresence mode="wait" initial={false}><motion.div key={authSlide.title} className="auth-visual-copy" initial={reduceMotion ? false : { opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={{ duration: 0.35 }}><span>{authSlide.label}</span><h2>{authSlide.title}</h2><p>{authSlide.description}</p><div className="auth-carousel-dots" aria-label="Choose welcome slide">{authSlides.map((slide, index) => <button key={slide.image} type="button" aria-label={`Show slide ${index + 1}`} aria-pressed={activeAuthSlide === index} onClick={() => setActiveAuthSlide(index)} />)}</div></motion.div></AnimatePresence>
    </motion.section>
    <section className="auth-card">
      <div className="auth-brand"><img src="/brand/hkb-mark.svg" alt="" /><span>Hostel Katha <b>Book</b></span></div>
      <p className="eyebrow">OWNER WORKSPACE</p>
      <h1>{signup ? "Create your owner account" : mode === "forgot" ? "Reset your password" : mode === "reset" ? "Choose a new password" : mode === "sent" ? "Check your email" : "Welcome back"}</h1>
      <p className="muted">{signup ? "Set up your owner account to manage your hostels." : mode === "forgot" ? "Enter the email address connected to your owner account." : mode === "reset" ? "Choose a new password with at least 10 characters." : mode === "sent" ? "If the address belongs to an account, a reset link is on its way." : "Sign in to see your live hostel data."}</p>
      {mode === "sent" ? <>
        {notice && <p className="auth-notice" role="status">{notice}</p>}
        <p className="auth-switch"><button type="button" onClick={() => { setError(""); setNotice(""); setMode("login"); }}>Back to sign in</button></p>
      </> : <form className="form-grid auth-form" onSubmit={submit}>
        {signup && <label className="field field-full"><span>Full name</span><input name="fullName" autoComplete="name" required maxLength={120} /></label>}
        {mode !== "reset" && <label className="field field-full"><span>Email</span><input name="email" type="email" autoComplete="email" required maxLength={160} /></label>}
        {signup && <label className="field field-full"><span>Phone</span><input name="phone" type="tel" placeholder="+919876500001" required pattern="^\\+?[1-9][0-9]{7,14}$" /></label>}
        {signup && <label className="field field-full signup-import-field"><span>Have a hosteller spreadsheet or register photo? <small>Optional</small></span><input name="initialHostellersFile" type="file" accept=".xlsx,.csv,.png,.jpg,.jpeg,image/png,image/jpeg" onChange={(event) => setSignupImportFile(event.target.files?.[0] || null)} /><small>{signupImportFile ? `${signupImportFile.name} will be reviewed after account creation.` : <>You can also add this later from the Hostellers page. <a href="/templates/hosteller-import-template.csv" download>Download the spreadsheet template</a>.</>}</small></label>}
        {(signup || mode === "login" || mode === "reset") && <label className="field field-full"><span>{mode === "reset" ? "New password" : "Password"}</span><input name="password" type="password" autoComplete={signup || mode === "reset" ? "new-password" : "current-password"} required minLength={signup || mode === "reset" ? 10 : 1} maxLength={72} /></label>}
        {mode === "reset" && <label className="field field-full"><span>Confirm new password</span><input name="confirmPassword" type="password" autoComplete="new-password" required minLength={10} maxLength={72} /></label>}
        {notice && <p className="auth-notice field-full" role="status">{notice}</p>}
        {error && <div className="field-full"><InlineError message={error} /></div>}
        <button className="button button-primary field-full" disabled={loading}>{loading ? "Please wait..." : signup ? "Create account" : mode === "forgot" ? "Send reset link" : mode === "reset" ? "Save new password" : "Sign in"}<ArrowRight size={17} /></button>
        {mode === "login" && <p className="auth-switch field-full"><button type="button" onClick={() => { setError(""); setNotice(""); setMode("forgot"); }}>Forgot password?</button></p>}
        {mode !== "login" && <p className="auth-switch field-full"><button type="button" onClick={() => { setError(""); setNotice(""); setMode("login"); }}>Back to sign in</button></p>}
        {(mode === "login" || signup) && <p className="auth-switch field-full"><span>{signup ? "Already registered?" : "New to Hostel Katha Book?"}</span> <button type="button" onClick={() => { setError(""); setNotice(""); setSignupImportFile(null); localStorage.setItem('hkb.authVisited', 'true'); setMode(signup ? "login" : "signup"); }}>{signup ? "Sign in" : "Create an account"}</button></p>}
      </form>}
    </section>
  </main>;
}

function PageHeading({ eyebrow, title, action }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div>{action}</div>;
}

function PanelTitle({ title, subtitle, action }) {
  return <div className="panel-title"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{action}</div>;
}

function EmptyState({ title, detail, action }) {
  return <div className="empty-state"><div className="empty-icon"><Building2 size={21} /></div><h3>{title}</h3><p>{detail}</p>{action}</div>;
}

function AddHostelActions({ onManual, onPhoto, onSpreadsheet }) {
  const [open, setOpen] = useState(false);
  const menu = useRef(null);
  useEffect(() => {
    const close = (event) => { if (!menu.current?.contains(event.target)) setOpen(false); };
    const escape = (event) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    window.addEventListener("keydown", escape);
    return () => { document.removeEventListener("mousedown", close); window.removeEventListener("keydown", escape); };
  }, []);
  const run = (action) => { setOpen(false); action(); };
  return <div className="hostel-add-actions" ref={menu}>
    <button type="button" className="button button-primary" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((value) => !value)}><Plus size={16} />Add hostel<ChevronDown size={14} /></button>
    {open && <div className="hostel-add-menu" role="menu">
      <button type="button" role="menuitem" onClick={() => run(onManual)}><Building2 size={16} /><span><b>Add manually</b><small>Enter hostel details and add rooms later</small></span></button>
      <button type="button" role="menuitem" onClick={() => run(onPhoto)}><ImagePlus size={16} /><span><b>Scan a room photo</b><small>Read a room register or schedule</small></span></button>
      <button type="button" role="menuitem" onClick={() => run(onSpreadsheet)}><FileSpreadsheet size={16} /><span><b>Import Excel sheet</b><small>Set up floors, rooms, and beds</small></span></button>
    </div>}
  </div>;
}

function DataTable({ columns, rows, emptyTitle, emptyDetail, className = "" }) {
  const safeRows = Array.isArray(rows) ? rows.filter(Boolean) : [];
  const safeColumns = Array.isArray(columns) ? columns : [];
  if (!safeRows.length) return <EmptyState title={emptyTitle} detail={emptyDetail} />;
  return <div className={`table-scroll ${className}`}><table><thead><tr>{safeColumns.map((column) => <th key={column.label}>{column.label}</th>)}</tr></thead><tbody>{safeRows.map((row, index) => <tr key={row.id ?? index}>{safeColumns.map((column) => <td key={column.label}>{column.render ? column.render(row) : row[column.key] ?? "—"}</td>)}</tr>)}</tbody></table></div>;
}

function App() {
  const reduceMotion = useReducedMotion();
  const [owner, setOwner] = useState(null);
  const [showOwnerSetup, setShowOwnerSetup] = useState(false);
  const [ownerSetupImportFile, setOwnerSetupImportFile] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getToken()) && !new URLSearchParams(window.location.search).has("resetToken"));
  const [page, setPage] = useState("overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [error, setError] = useState("");
  const [hostels, setHostels] = useState([]);
  const [hostellers, setHostellers] = useState([]);
  const [portfolioAdmissions, setPortfolioAdmissions] = useState([]);
  const [selectedHostelId, setSelectedHostelId] = useState("");
  const [managingHostelId, setManagingHostelId] = useState("");
  const [selectedFloorKey, setSelectedFloorKey] = useState("");
  const floorPlanRef = useRef(null);
  const [hostellersDueDateFilter, setHostellersDueDateFilter] = useState(today());
  const [paymentsDueDateFilter, setPaymentsDueDateFilter] = useState("");
  const [paymentsSearch, setPaymentsSearch] = useState("");
  const [dueNotice, setDueNotice] = useState([]);
  const [dueNoticeChecked, setDueNoticeChecked] = useState(false);
  const [rooms, setRooms] = useState([]);
  const [roomBeds, setRoomBeds] = useState({});
  const [admissions, setAdmissions] = useState([]);
  const [modal, setModal] = useState("");
  const [hostellerImportMode, setHostellerImportMode] = useState("");
  const [hostelImportMode, setHostelImportMode] = useState("");
  const [admissionHostelId, setAdmissionHostelId] = useState("");
  const [preferredBedId, setPreferredBedId] = useState("");
  const [admissionCreatesHosteller, setAdmissionCreatesHosteller] = useState(false);
  const [selectedBed, setSelectedBed] = useState(null);
  const [billingAdmission, setBillingAdmission] = useState(null);
  const [billingCycles, setBillingCycles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("hkb.theme") || "dark");
  const elevationDesigns = useMemo(() => Object.fromEntries(hostels.map((hostel) => [
    String(hostel.hostelId), hostel.elevationDesign || 'courtyard',
  ])), [hostels]);

  const selectedHostel = useMemo(() => hostels.find((hostel) => String(hostel.hostelId) === String(selectedHostelId)), [hostels, selectedHostelId]);
  const title = navigation.find((item) => item.id === page)?.label || (page === "settings" ? "Settings" : "My hostels");
  const modalClose = () => setModal("");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("hkb.theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!selectedFloorKey || !floorPlanRef.current) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    floorPlanRef.current.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }, [selectedFloorKey]);

  async function saveElevationDesign(hostelId, design) {
    const hostel = hostels.find((item) => String(item.hostelId) === String(hostelId));
    if (!hostel) throw new Error('Choose a hostel before saving its elevation.');
    setError('');
    const updated = await api(`/hostels/${hostelId}`, {
      method: 'PUT', body: hostelSaveBody(hostel, design),
    });
    setHostels((current) => current.map((item) => String(item.hostelId) === String(hostelId)
      ? { ...item, ...updated } : item));
    return updated;
  }

  const loadWorkspace = useCallback(async () => {
    setWorkspaceLoading(true);
    setError("");
    try {
      let [nextHostels, nextHostellers] = await Promise.all([api("/hostels"), api("/hostellers")]);
      if (owner?.ownerId) {
        const migrationKey = `hkb.elevationsMigrated.${owner.ownerId}`;
        if (!localStorage.getItem(migrationKey)) {
          let previousDesigns = {};
          try { previousDesigns = JSON.parse(localStorage.getItem(`hkb.elevations.${owner.ownerId}`) || '{}'); }
          catch { previousDesigns = {}; }
          const validDesigns = new Set(['courtyard', 'brick', 'modern']);
          try {
            nextHostels = await Promise.all(nextHostels.map(async (hostel) => {
              const previousDesign = previousDesigns[String(hostel.hostelId)];
              if (!validDesigns.has(previousDesign) || previousDesign === hostel.elevationDesign) return hostel;
              return api(`/hostels/${hostel.hostelId}`, {
                method: 'PUT', body: hostelSaveBody(hostel, previousDesign),
              });
            }));
            localStorage.setItem(migrationKey, 'true');
          } catch (migrationError) {
            setError(messageFrom(migrationError));
          }
        }
      }
      const admissionLists = await Promise.all(nextHostels.map((hostel) => api(`/hostels/${hostel.hostelId}/admissions`)));
      setHostels(nextHostels);
      setHostellers(nextHostellers);
      setPortfolioAdmissions(admissionLists.flatMap((list, index) => list.map((admission) => ({
        ...admission, hostelId: nextHostels[index].hostelId, hostelName: nextHostels[index].hostelName,
      }))));
      if (!nextHostels.some((hostel) => String(hostel.hostelId) === String(selectedHostelId))) setSelectedHostelId(nextHostels[0] ? String(nextHostels[0].hostelId) : "");
    } catch (caught) {
      setError(messageFrom(caught));
    } finally {
      setWorkspaceLoading(false);
    }
  }, [selectedHostelId, owner?.ownerId]);

  const loadDetails = useCallback(async (hostelId) => {
    if (!hostelId) {
      setRooms([]); setRoomBeds({}); setAdmissions([]);
      return;
    }
    try {
      const [nextRooms, nextAdmissions] = await Promise.all([
        api(`/hostels/${hostelId}/rooms`), api(`/hostels/${hostelId}/admissions`),
      ]);
      const bedLists = await Promise.all(nextRooms.map((room) => api(`/hostels/${hostelId}/rooms/${room.roomId}/beds`)));
      setRooms(nextRooms);
      setRoomBeds(Object.fromEntries(nextRooms.map((room, index) => [room.roomId, bedLists[index]])));
      setAdmissions(nextAdmissions);
    } catch (caught) {
      setError(messageFrom(caught));
    }
  }, []);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("resetToken")) {
      clearToken();
      setOwner(null);
      setAuthLoading(false);
      return;
    }
    if (!getToken()) { setAuthLoading(false); return; }
    authApi.me().then(setOwner).catch((caught) => { setError(messageFrom(caught)); setOwner(null); }).finally(() => setAuthLoading(false));
  }, []);
  useEffect(() => {
    const unauthorized = () => {
      setOwner(null);
      setShowOwnerSetup(false);
      setOwnerSetupImportFile(null);
    };
    window.addEventListener("hkb:unauthorized", unauthorized);
    return () => window.removeEventListener("hkb:unauthorized", unauthorized);
  }, []);
  useEffect(() => { if (owner) void loadWorkspace(); }, [owner, loadWorkspace]);
  useEffect(() => { if (owner && selectedHostelId) void loadDetails(selectedHostelId); }, [owner, selectedHostelId, loadDetails]);
  useEffect(() => {
    if (!owner || dueNoticeChecked || !portfolioAdmissions.length) return;
    const due = portfolioAdmissions.filter((stay) => stay.nextDueDate === today() && ["ACTIVE", "VACATING"].includes(stay.status));
    if (due.length) setDueNotice(due);
    setDueNoticeChecked(true);
  }, [owner, portfolioAdmissions, dueNoticeChecked]);
  useEffect(() => {
    if (!billingAdmission) return;
    api(`/hostels/${billingAdmission.hostelId || selectedHostelId}/admissions/${billingAdmission.admissionId}/billing-cycles`)
      .then(setBillingCycles).catch((caught) => setError(messageFrom(caught)));
  }, [billingAdmission, selectedHostelId]);

  async function refreshAll() {
    await loadWorkspace();
    if (selectedHostelId) await loadDetails(selectedHostelId);
  }
  async function mutate(action) {
    setBusy(true); setError("");
    try { const result = await action(); await refreshAll(); return result; }
    catch (caught) { setError(messageFrom(caught)); throw caught; }
    finally { setBusy(false); }
  }
  function signOut() {
    clearToken(); setOwner(null); setHostels([]); setHostellers([]); setPortfolioAdmissions([]);
    setSelectedHostelId(""); setManagingHostelId(""); setPage("hostels"); setDueNotice([]); setDueNoticeChecked(false); setError("");
    setShowOwnerSetup(false); setOwnerSetupImportFile(null);
  }
  function handleAuthenticated(authenticatedOwner, options = {}) {
    setOwner(authenticatedOwner);
    setShowOwnerSetup(Boolean(options.createdAccount));
    setOwnerSetupImportFile(options.createdAccount ? options.importFile || null : null);
  }
  function openAdmissionForm(preferred = "", hostelId = selectedHostelId, createHosteller = false) {
    const activeHostels = hostels.filter((hostel) => hostel.status === "ACTIVE");
    if (!activeHostels.length) { setError("Add an active hostel before admitting a hosteller."); return; }
    const selectedHostel = activeHostels.find((hostel) => String(hostel.hostelId) === String(hostelId)) || activeHostels[0];
    setAdmissionHostelId(String(selectedHostel.hostelId));
    setPreferredBedId(String(preferred || ""));
    setAdmissionCreatesHosteller(createHosteller);
    setModal("admission");
  }

  if (authLoading) return <div className="loading-screen"><span className="spinner" />Checking your session...</div>;
  if (!owner) return <AuthScreen onAuthenticated={handleAuthenticated} initialError={error} />;
  if (showOwnerSetup) return <OwnerSetup
    initialOwner={owner}
    initialImportFile={ownerSetupImportFile}
    onComplete={async (payload) => {
      await api("/onboarding/initial-setup", { method: "POST", body: payload });
      setShowOwnerSetup(false);
      setOwnerSetupImportFile(null);
      await refreshAll();
    }}
  />;

  const hostellersDueRows = portfolioAdmissions.filter((stay) => ["ACTIVE", "VACATING"].includes(stay.status) && stay.nextDueDate === hostellersDueDateFilter);
  const paymentsDueRows = portfolioAdmissions.filter((stay) => ["ACTIVE", "VACATING"].includes(stay.status) && stay.nextDueDate === paymentsDueDateFilter);
  const upcoming = (date) => date && date >= today() && date <= new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const activeAdmissionFor = (bedId) => admissions.find((stay) => String(stay.bedId) === String(bedId) && ["ACTIVE", "VACATING"].includes(stay.status));
  const floors = [...new Map(rooms.map((room) => [`${room.floorNumber}-${room.floorName}`, { floorNumber: room.floorNumber, floorName: room.floorName }])).values()].sort((a, b) => a.floorNumber - b.floorNumber);

  let content;
  if (page === "overview") {
    content = <OverviewPage hostels={hostels} admissions={portfolioAdmissions} />;
  } else if (page === "hostels" && !managingHostelId) {
    content = <>
      <PageHeading eyebrow="PROPERTY PORTFOLIO" title="My hostels" action={<AddHostelActions onManual={() => setModal("hostel")} onPhoto={() => setHostelImportMode("photo")} onSpreadsheet={() => setHostelImportMode("spreadsheet")} />} />
      {hostels.length ? <div className="hostel-grid">{hostels.map((hostel) => <article className="panel hostel-tile" key={hostel.hostelId}><div className="tile-top"><span className="hostel-card-icon"><Building2 size={20} /></span><Badge>{hostel.status}</Badge></div><h2>{hostel.hostelName}</h2><p>{hostel.location}{hostel.city ? `, ${hostel.city}` : ""}</p><button className="button button-muted button-wide" onClick={() => { setSelectedHostelId(String(hostel.hostelId)); setManagingHostelId(String(hostel.hostelId)); setSelectedFloorKey(""); }}>Manage hostel <ArrowRight size={16} /></button></article>)}</div> : <section className="panel"><EmptyState title="No hostels yet" detail="Create a hostel to add its floors, rooms, and beds." action={<AddHostelActions onManual={() => setModal("hostel")} onPhoto={() => setHostelImportMode("photo")} onSpreadsheet={() => setHostelImportMode("spreadsheet")} />} /></section>}
    </>;
  } else if (page === "hostels" && managingHostelId) {
    const managedHostel = hostels.find((item) => String(item.hostelId) === String(managingHostelId));
    content = <>
      <PageHeading eyebrow={managedHostel?.location || "HOSTEL MANAGEMENT"} title={managedHostel?.hostelName || "Manage hostel"} action={<div className="page-actions"><button className="button button-muted" onClick={() => setManagingHostelId("")}><ArrowLeft size={15} />All hostels</button><button className="button button-primary" onClick={() => setModal("room")}><Plus size={16} />Add room</button></div>} />
      {managedHostel && <HostelElevation hostel={managedHostel} floors={floors} rooms={rooms} roomBeds={roomBeds} admissions={admissions} design={elevationDesigns[managingHostelId]} selectedFloorKey={selectedFloorKey} onDesignChange={(design) => saveElevationDesign(managingHostelId, design).catch((caught) => setError(messageFrom(caught)))} onFloorSelect={(floor) => setSelectedFloorKey(`${floor.floorNumber}-${floor.floorName}`)} />}
      {floors.length ? selectedFloorKey ? <div className="floor-stack" ref={floorPlanRef}>{floors.filter((floor) => `${floor.floorNumber}-${floor.floorName}` === selectedFloorKey).map((floor) => {
        const floorRooms = rooms.filter((room) => room.floorNumber === floor.floorNumber && room.floorName === floor.floorName);
        return <section className="panel floor-plan managed-floor-plan" key={`${floor.floorNumber}-${floor.floorName}`}>
          <PanelTitle title={floor.floorName} subtitle={`${floorRooms.length} rooms · ${floorRooms.reduce((sum, room) => sum + (roomBeds[room.roomId] || []).length, 0)} beds`} />
          <div className="floor-room-grid">{floorRooms.map((room) => <article className="room-plan-card" key={room.roomId}><div className="room-plan-head"><div><b>Room {room.roomNumber}</b><small>{room.roomType.replaceAll("_", " ")} · {room.bedCount} beds</small></div><button className="icon-button" aria-label={`Add bed to room ${room.roomNumber}`} onClick={() => setModal(`bed:${room.roomId}`)}><Plus size={16} /></button></div><div className="bed-plan-grid">{(roomBeds[room.roomId] || []).map((bed) => { const admission = activeAdmissionFor(bed.bedId); const status = Number(admission?.outstandingDue) > 0 ? "PAYMENT_OVERDUE" : bed.status; return <button className={`bed-plan-item bed-${String(status).toLowerCase().replaceAll("_", "-")}`} key={bed.bedId} onClick={() => setSelectedBed({ room, bed, admission })}><BedDouble size={15} /><b>{bed.bedNumber}</b><small>{admission?.hostellerName || (bed.status === "AVAILABLE" ? "Available" : String(status).replaceAll("_", " "))}</small>{Number(admission?.outstandingDue) > 0 && <strong>{money(admission.outstandingDue)}</strong>}</button>; })}{!roomBeds[room.roomId]?.length && <button className="bed-add-empty" onClick={() => setModal(`bed:${room.roomId}`)}><Plus size={15} />Add bed</button>}</div></article>)}</div>
        </section>;
      })}</div> : <section className="panel floor-selection-prompt"><Building2 size={23} /><p>Click a floor on the 3D elevation above to open its floor plan.</p></section> : <section className="panel"><EmptyState title="No rooms yet" detail="Add rooms and beds to create a floor plan." action={<button className="button button-primary" onClick={() => setModal("room")}><Plus size={16} />Add first room</button>} /></section>}
    </>;
  } else if (page === "hostellers") {
    const rows = hostellers.map((person) => {
      const stay = portfolioAdmissions.find((admission) => String(admission.hostellerId) === String(person.hostellerId) && ["ACTIVE", "VACATING"].includes(admission.status));
      return { ...person, stay, id: person.hostellerId };
    });
    const dueRows = hostellersDueRows.map((stay) => ({ ...stay, id: stay.admissionId }));
    content = <><PageHeading eyebrow="PEOPLE" title="Hostellers" action={<div className="hosteller-page-actions"><button className="button button-muted" onClick={() => setHostellerImportMode("spreadsheet")}><FileSpreadsheet size={15} />Import file</button><button className="button button-muted" onClick={() => setHostellerImportMode("photo")}><ImagePlus size={15} />Scan photo</button><button className="button button-primary" onClick={() => openAdmissionForm("", selectedHostelId, true)}><Plus size={16} />Add hosteller</button></div>} />
      <section className="due-date-toolbar"><label><CalendarDays size={16} /><span>Due date</span><input type="date" value={hostellersDueDateFilter} onChange={(event) => setHostellersDueDateFilter(event.target.value)} /></label><button className="text-button" onClick={() => setHostellersDueDateFilter("")}>All dates</button>{!hostellersDueDateFilter && <button className="text-button" onClick={() => setHostellersDueDateFilter(today())}>Today</button>}</section>
      {hostellersDueDateFilter && <section className="panel due-panel"><PanelTitle title={`Due on ${hostellersDueDateFilter === today() ? "today" : hostellersDueDateFilter}`} subtitle={`${dueRows.length} payment${dueRows.length === 1 ? "" : "s"} scheduled`} /><DataTable emptyTitle="No payments due" emptyDetail="No active hostellers have a due date on this day." rows={dueRows} columns={[{label:"Hosteller",key:"hostellerName"},{label:"Hostel",key:"hostelName"},{label:"Room / bed",render:(stay)=><>{stay.roomNumber} · {stay.bedNumber}</>},{label:"Due",render:(stay)=>money(stay.outstandingDue)},{label:"Next due",key:"nextDueDate"}]} /></section>}
      <section className="panel"><PanelTitle title={`${rows.length} hosteller${rows.length === 1 ? "" : "s"}`} subtitle="Stay dates and balances" /><DataTable className="readable-table" emptyTitle="No hostellers yet" emptyDetail="Add a hosteller record to get started." rows={rows} columns={[{label:"Hosteller",render:(person)=><div className="person-cell">{person.profileImageUrl ? <img className="avatar avatar-photo" src={person.profileImageUrl} alt=""/> : <span className="avatar">{person.fullName.slice(0,1).toUpperCase()}</span>}<span><b>{person.fullName}</b><small>{person.phone}{person.email ? ` · ${person.email}` : ""}</small></span></div>},{label:"Hostel",render:(person)=>person.stay?.hostelName||"Not admitted"},{label:"Joined",render:(person)=>person.stay?.joiningDate||"—"},{label:"Leaving",render:(person)=>person.stay?.expectedVacatingDate||"—"},{label:"Due date",render:(person)=>person.stay?.nextDueDate ? <span className={upcoming(person.stay.nextDueDate)?"due-soon":""}>{person.stay.nextDueDate}</span>:"—"},{label:"Due",render:(person)=>person.stay?money(person.stay.outstandingDue):"—"}]} /></section>
    </>;
  } else if (page === "settings") {
    content = <OwnerSettings owner={owner} hostels={hostels} rooms={rooms} roomBeds={roomBeds} selectedHostelId={selectedHostelId} onSelectHostel={setSelectedHostelId} onDesignChange={saveElevationDesign} theme={theme} onThemeChange={setTheme} onOwnerUpdated={setOwner} onRefresh={refreshAll} onDeactivate={signOut} />;
  } else if (page === "expenses") {
    content = <ExpensesPage hostels={hostels} />;
  } else {
    const allPaymentRows = (paymentsDueDateFilter ? paymentsDueRows : portfolioAdmissions.filter((stay) => ["ACTIVE", "VACATING"].includes(stay.status))).map((stay) => ({ ...stay, id: stay.admissionId }));
    const overduePaymentRows = portfolioAdmissions
      .filter((stay) => ["ACTIVE", "VACATING"].includes(stay.status) && Number(stay.outstandingDue || 0) > 0 && stay.nextDueDate && stay.nextDueDate < today())
      .map((stay) => ({ ...stay, id: stay.admissionId }));
    const searchTerm = paymentsSearch.trim().toLocaleLowerCase();
    const paymentRows = allPaymentRows.filter((stay) => [
      stay.hostellerName, stay.hostelName, stay.roomNumber, stay.bedNumber, stay.paymentStatus, stay.nextDueDate,
    ].some((value) => String(value || "").toLocaleLowerCase().includes(searchTerm)));
    content = <><PageHeading eyebrow="COLLECTIONS" title="Payments & dues" />
      <section className="panel overdue-hostellers-panel"><PanelTitle title="Overdue hostellers" subtitle={`${overduePaymentRows.length} overdue account${overduePaymentRows.length === 1 ? "" : "s"} across all your hostels`} /><DataTable className="readable-table" emptyTitle="No overdue hostellers" emptyDetail="All active hosteller accounts are up to date." rows={overduePaymentRows} columns={[{label:"Hosteller",render:(stay)=><b>{stay.hostellerName}</b>},{label:"Hostel",key:"hostelName"},{label:"Due date",key:"nextDueDate"},{label:"Outstanding",render:(stay)=>money(stay.outstandingDue)},{label:"Action",render:(stay)=><button className="text-button" onClick={()=>{setSelectedHostelId(String(stay.hostelId));setBillingAdmission(stay);}}>Record payment</button>}]} /></section>
      <section className="due-date-toolbar"><label><CalendarDays size={16} /><span>Due date</span><input type="date" value={paymentsDueDateFilter} onChange={(event) => setPaymentsDueDateFilter(event.target.value)} /></label><button className="text-button" onClick={() => setPaymentsDueDateFilter("")}>All dates</button>{!paymentsDueDateFilter && <button className="text-button" onClick={() => setPaymentsDueDateFilter(today())}>Today</button>}<label className="payments-search"><Search size={16} /><input type="search" aria-label="Search payments" placeholder="Search hosteller, hostel, room..." value={paymentsSearch} onChange={(event) => setPaymentsSearch(event.target.value)} /></label></section>
      <section className="panel"><PanelTitle title="Hosteller payments" subtitle="Select a billing record to issue a charge or record a receipt" /><DataTable className="readable-table" emptyTitle={searchTerm ? "No matching payments" : "No hostellers due"} emptyDetail={searchTerm ? "Try another name, hostel, room, or bed." : "No active payments match this date."} rows={paymentRows} columns={[{label:"Hosteller",render:(stay)=><div><b>{stay.hostellerName}</b><small>{stay.hostelName} · {stay.roomNumber} · {stay.bedNumber}</small></div>},{label:"Next due",render:(stay)=><span className={upcoming(stay.nextDueDate)?"due-soon":""}>{stay.nextDueDate||"—"}</span>},{label:"Monthly fee",render:(stay)=>money(stay.monthlyFee)},{label:"Outstanding",render:(stay)=>money(stay.outstandingDue)},{label:"Payment status",render:(stay)=><Badge>{stay.paymentStatus}</Badge>},{label:"Action",render:(stay)=><button className="text-button" onClick={()=>{setSelectedHostelId(String(stay.hostelId));setBillingAdmission(stay);}}>Add payment</button>}]} /></section>
    </>;
  }

  return <div className="app-shell">
    <aside className={`sidebar${mobileNav ? " sidebar-open" : ""}`}>
      <div className="sidebar-brand"><img src="/brand/hkb-mark.svg" alt="" /><span>Hostel Katha<strong>Book</strong></span><button className="icon-button mobile-close" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={18} /></button></div>
      <p className="nav-caption">HOSTEL OPERATIONS</p>
      <nav>{navigation.map((item) => <button key={item.id} className={`nav-link${page === item.id ? " active" : ""}`} onClick={() => { setPage(item.id); setManagingHostelId(""); setMobileNav(false); }}><item.icon size={18} /><span>{item.label}</span>{page === item.id && <span className="active-dot" />}</button>)}</nav>
      <div className="sidebar-bottom"><button className={`nav-link settings-nav-link${page === "settings" ? " active" : ""}`} onClick={() => { setPage("settings"); setManagingHostelId(""); setMobileNav(false); }}><Settings size={18} /><span>Settings</span>{page === "settings" && <span className="active-dot" />}</button><button className="profile-button" onClick={signOut}><span className="avatar avatar-owner">{owner.fullName.slice(0,1).toUpperCase()}</span><span className="profile-copy"><b>{owner.fullName}</b><small>{owner.email}</small></span><LogOut size={17} /></button></div>
    </aside>
    {mobileNav && <button className="mobile-scrim" onClick={() => setMobileNav(false)} aria-label="Close menu" />}
    <main className="main-area">
      <header className="topbar"><button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={20} /></button><div className="breadcrumb"><House size={15}/><span>Hostel Katha Book</span><span>/</span><b>{managingHostelId ? selectedHostel?.hostelName || "Manage hostel" : title}</b></div><span className="today-label">{new Date().toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</span></header>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={`${page}-${managingHostelId}`} className="page-content" initial={reduceMotion ? false : { opacity: 0, y: 12, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={reduceMotion ? undefined : { opacity: 0, y: -8, filter: "blur(3px)" }} transition={reduceMotion ? { duration: 0 } : { duration: 0.3, ease: "easeOut" }}>
          {error && <div className="page-error"><InlineError message={error}/><button className="icon-button" aria-label="Dismiss error" onClick={()=>setError("")}><X size={16}/></button></div>}{workspaceLoading && <div className="refreshing"><span className="spinner spinner-small"/>Refreshing account data...</div>}{content}
        </motion.div>
      </AnimatePresence>
    </main>
    {modal === "hostel" && <FormModal title="Add a hostel" onClose={()=>setModal("")} onSubmit={async(body)=>{await mutate(()=>api("/hostels",{method:"POST",body}));}} submitLabel="Create hostel" fields={[{name:"hostelName",label:"Hostel name",required:true},{name:"location",label:"Location",required:true},{name:"addressLine",label:"Address"},{name:"city",label:"City"},{name:"monthlyFoodExpense",label:"Monthly food expense (INR)",type:"number",value:0},{name:"status",label:"Status",type:"select",options:["ACTIVE","INACTIVE"],value:"ACTIVE"}]} />}
    {hostelImportMode && <HostelStructureImportModal mode={hostelImportMode} onClose={() => setHostelImportMode("")} onImported={refreshAll} />}
    {modal === "room" && <FormModal title={`Add a room${selectedHostel?` · ${selectedHostel.hostelName}`:""}`} onClose={()=>setModal("")} onSubmit={async(body)=>{await mutate(()=>api(`/hostels/${selectedHostelId}/rooms`,{method:"POST",body}));}} submitLabel="Create room" fields={[{name:"floorNumber",label:"Floor number",type:"number",step:"1",required:true,value:0},{name:"floorName",label:"Floor name",required:true},{name:"roomNumber",label:"Room number",required:true},{name:"roomType",label:"Room type",type:"select",options:["SINGLE","DOUBLE","DORMITORY","MIXED","FEMALE","MALE","OTHER"],value:"DOUBLE"},{name:"monthlyRoomExpense",label:"Monthly room expense (INR)",type:"number",required:true,value:0},{name:"status",label:"Status",type:"select",options:["ACTIVE","INACTIVE","UNDER_MAINTENANCE"],value:"ACTIVE"}]} />}
    {modal.startsWith("bed:") && <FormModal title="Add a bed" onClose={()=>setModal("")} onSubmit={async(body)=>{await mutate(()=>api(`/hostels/${selectedHostelId}/rooms/${modal.slice(4)}/beds`,{method:"POST",body}));}} submitLabel="Add bed" fields={[{name:"bedNumber",label:"Bed number",required:true},{name:"status",label:"Status",type:"select",options:["AVAILABLE","UNDER_MAINTENANCE"],value:"AVAILABLE"},{name:"notes",label:"Notes",type:"textarea",full:true}]} />}
    {modal === "admission" && <AdmissionModal hostels={hostels.filter((hostel)=>hostel.status==="ACTIVE")} hostellers={hostellers} initialHostelId={admissionHostelId} preferredBedId={preferredBedId} initialCreateHosteller={admissionCreatesHosteller} onClose={()=>setModal("")} onHostellerCreated={(created)=>setHostellers((current)=>current.some((person)=>String(person.hostellerId)===String(created.hostellerId))?current:[...current,created])} onSubmit={async(body)=>{const {hostelId,...admission}=body;await mutate(()=>api(`/hostels/${hostelId}/admissions`,{method:"POST",body:admission}));setSelectedHostelId(String(hostelId));}} />}
    {hostellerImportMode && <HostellerImportModal mode={hostellerImportMode} onClose={() => setHostellerImportMode("")} onImported={refreshAll} />}
    {selectedBed && modal !== "bed-edit" && <Modal title={`Bed ${selectedBed.bed.bedNumber} · Room ${selectedBed.room.roomNumber}`} onClose={()=>setSelectedBed(null)}>
      <div className="bed-detail-status"><Badge>{selectedBed.admission?.outstandingDue > 0 ? "PAYMENT_OVERDUE" : selectedBed.bed.status}</Badge>{selectedBed.admission && <span>{selectedBed.admission.hostellerName}</span>}</div>
      {selectedBed.admission ? <div className="bed-detail-list"><p><b>Phone</b><span>{hostellers.find((person)=>String(person.hostellerId)===String(selectedBed.admission.hostellerId))?.phone||"—"}</span></p><p><b>Joined</b><span>{selectedBed.admission.joiningDate||"—"}</span></p><p><b>Expected leaving</b><span>{selectedBed.admission.expectedVacatingDate||"—"}</span></p><p><b>Next due</b><span>{selectedBed.admission.nextDueDate||"—"}</span></p><p><b>Balance</b><span>{money(selectedBed.admission.outstandingDue)}</span></p></div> : <p className="muted">This bed is available for a hosteller.</p>}
      <div className="bed-detail-actions">{selectedBed.admission ? <><button className="button button-primary" onClick={()=>{setSelectedHostelId(String(managingHostelId));setBillingAdmission({...selectedBed.admission,hostelId:managingHostelId});setSelectedBed(null);}}><ReceiptText size={15}/>Record payment</button><button className="button button-muted" onClick={()=>{setModal("bed-edit");}}><Check size={15}/>Edit bed</button><button className="button button-muted danger-text" onClick={async()=>{if(!window.confirm(`Check out ${selectedBed.admission.hostellerName} and remove them from this bed?`))return;try{await mutate(()=>api(`/hostels/${selectedHostelId}/admissions/${selectedBed.admission.admissionId}/checkout`,{method:"POST"}));setSelectedBed(null);}catch{}}}><Trash2 size={15}/>Remove hosteller</button></> : <><button className="button button-primary" onClick={()=>{const bedId=selectedBed.bed.bedId;const hostelId=managingHostelId||selectedHostelId;setSelectedBed(null);setPage("hostellers");setManagingHostelId("");setMobileNav(false);openAdmissionForm(bedId,hostelId,true);}}><Plus size={15}/>Add hosteller</button><button className="button button-muted" onClick={()=>setModal("bed-edit")}><Check size={15}/>Edit bed</button><button className="button button-muted danger-text" onClick={async()=>{if(!window.confirm("Remove this empty bed?"))return;try{await mutate(()=>api(`/hostels/${selectedHostelId}/beds/${selectedBed.bed.bedId}`,{method:"DELETE"}));setSelectedBed(null);}catch{}}}><Trash2 size={15}/>Remove bed</button></>}</div>
    </Modal>}
    {modal === "bed-edit" && selectedBed && <FormModal title="Edit bed" onClose={()=>{setModal("");setSelectedBed(null);}} onSubmit={async(body)=>{await mutate(()=>api(`/hostels/${selectedHostelId}/beds/${selectedBed.bed.bedId}`,{method:"PUT",body}));setSelectedBed(null);}} submitLabel="Save bed" fields={[{name:"bedNumber",label:"Bed number",required:true,value:selectedBed.bed.bedNumber},{name:"status",label:"Status",type:"select",options:["AVAILABLE","OCCUPIED","VACATING_SOON","PAYMENT_OVERDUE","UNDER_MAINTENANCE"],value:selectedBed.bed.status},{name:"notes",label:"Notes",type:"textarea",full:true,value:selectedBed.bed.notes||""}]} />}
    {billingAdmission && <BillingModal admission={billingAdmission} hostelId={billingAdmission.hostelId||selectedHostelId} cycles={billingCycles} onClose={()=>setBillingAdmission(null)} onRefresh={async()=>{const id=billingAdmission.hostelId||selectedHostelId;setBillingCycles(await api(`/hostels/${id}/admissions/${billingAdmission.admissionId}/billing-cycles`));await refreshAll();}} />}
    {dueNotice.length>0 && <Modal title="Payments due today" onClose={()=>{setDueNotice([]);setDueNoticeChecked(true);}}><p className="muted">These hostellers have a payment scheduled for today.</p>{dueNotice.map((stay)=><div className="due-notice-row" key={stay.admissionId}><b>{stay.hostellerName}</b><span>{stay.hostelName} · {stay.roomNumber} · {money(stay.outstandingDue)}</span></div>)}<button className="button button-primary button-wide" onClick={()=>{setDueNotice([]);setPage("payments");}}>Review payments</button></Modal>}
  </div>;
}

function BillingModal({ admission, hostelId, cycles, onClose, onRefresh }) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [payCycle, setPayCycle] = useState(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  async function issueCycle() { setSaving(true);setError("");try{const period=monthStart();const dueDate=admission.nextDueDate&&admission.nextDueDate>=period?admission.nextDueDate:today();await api(`/hostels/${hostelId}/admissions/${admission.admissionId}/billing-cycles`,{method:"POST",body:{billingPeriod:period,dueDate}});await onRefresh();}catch(caught){setError(messageFrom(caught));}finally{setSaving(false);} }
  async function recordPayment(event) { event.preventDefault();if(!payCycle)return;setSaving(true);setError("");try{await api(`/hostels/${hostelId}/admissions/${admission.admissionId}/billing-cycles/${payCycle.billingCycleId}/payments`,{method:"POST",body:{amount:Number(amount),paymentDate:today(),paymentMethod:method,referenceNumber:"",notes:""}});setPayCycle(null);await onRefresh();}catch(caught){setError(messageFrom(caught));}finally{setSaving(false);} }
  return <Modal title={`Payments · ${admission.hostellerName}`} onClose={onClose} wide><div className="billing-head"><span>Monthly fee</span><strong>{money(admission.monthlyFee)}</strong><button className="button button-primary" disabled={saving} onClick={issueCycle}><Plus size={16}/>Issue current month</button></div>{error&&<InlineError message={error}/>}<div className="billing-cycle-list">{cycles.map((cycle)=><div className="billing-cycle-row" key={cycle.billingCycleId}><div><b>{new Date(`${cycle.billingPeriod}T00:00:00`).toLocaleDateString("en-IN",{month:"long",year:"numeric"})}</b><small>Due {cycle.dueDate} · {String(cycle.status).replaceAll("_"," ")}</small></div><span>{money(cycle.balance)} due</span>{Number(cycle.balance)>0&&<button className="text-button" onClick={()=>{setPayCycle(cycle);setAmount(String(cycle.balance));}}>Record payment</button>}</div>)}</div>{!cycles.length&&<p className="muted">No billing cycles yet. Issue this month to add a charge.</p>}{payCycle&&<form className="form-grid payment-entry" onSubmit={recordPayment}><label className="field"><span>Amount (balance {money(payCycle.balance)})</span><input type="number" min="0.01" max={payCycle.balance} step="0.01" required value={amount} onChange={(event)=>setAmount(event.target.value)}/></label><label className="field"><span>Method</span><select value={method} onChange={(event)=>setMethod(event.target.value)}><option value="CASH">Cash</option><option value="UPI">UPI</option><option value="BANK_TRANSFER">Bank transfer</option><option value="CARD">Card</option><option value="OTHER">Other</option></select></label><div className="form-actions field-full"><button type="button" className="button button-muted" onClick={()=>setPayCycle(null)}>Cancel</button><button className="button button-primary" disabled={saving}>{saving?"Saving...":"Save payment"}</button></div></form>}</Modal>;
}

export default App;
