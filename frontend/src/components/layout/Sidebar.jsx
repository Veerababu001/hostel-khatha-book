import { Building2, ChevronRight, CircleDollarSign, Settings, Users } from 'lucide-react';

export default function Sidebar({ active, onHostels, onPayments, onTenants, onSettings, hostelCount = 0, owner }) {
  const ownerName = owner?.fullName || 'Vivek Kumar';
  const initials = ownerName.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'VK';

  return (
    <aside className="sidebar">
      <div className="brand">
        <img className="brand-logo" src="/brand/hostel-katha-book-mark.png" alt="Hostel Katha Book" />
        <span>Hostel Katha Book</span>
      </div>
      <div className="workspace-label">WORKSPACE</div>
      <nav>
        <button
          className={active === 'dashboard' || active === 'hostels' || active === 'explorer' ? 'nav-item active' : 'nav-item'}
          onClick={onHostels}
        >
          <Building2 size={18} /> My hostels <span className="nav-count">{hostelCount}</span>
        </button>
        <button className={active === 'payments' ? 'nav-item active' : 'nav-item'} onClick={onPayments}>
          <CircleDollarSign size={18} /> Payments & Dues
        </button>
        <button className={active === 'tenants' ? 'nav-item active' : 'nav-item'} onClick={onTenants || onHostels}>
          <Users size={18} /> Tenants
        </button>
      </nav>
      <div className="sidebar-bottom">
        <button className={active === 'settings' ? 'nav-item active' : 'nav-item'} onClick={onSettings}>
          <Settings size={18} /> Settings
        </button>
        <div className="user-mini">
          <div className="avatar">{initials}</div>
          <div>
            <strong>{ownerName}</strong>
            <small>Owner account</small>
          </div>
          <ChevronRight size={16} />
        </div>
      </div>
    </aside>
  );
}

