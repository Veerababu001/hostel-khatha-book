import { ArrowLeft, Menu } from 'lucide-react';

export default function Topbar({ title, onBack, onOpenMenu, owner }) {
  const ownerName = owner?.fullName || 'Vivek Kumar';
  const initials = ownerName.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'VK';

  return (
    <header className="topbar">
      <button className="mobile-menu" onClick={onOpenMenu} aria-label="Toggle navigation menu">
        <Menu size={20} />
      </button>
      {onBack && (
        <button className="back-button" onClick={onBack}>
          <ArrowLeft size={17} /> Back
        </button>
      )}
      <div className="topbar-title">{title}</div>
      <div className="topbar-actions">
        <div className="avatar" title={ownerName}>{initials}</div>
      </div>
    </header>
  );
}

