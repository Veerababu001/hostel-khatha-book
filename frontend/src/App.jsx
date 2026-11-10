import { useEffect, useState } from 'react';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import Sidebar from './components/layout/Sidebar';
import AuthGate from './components/AuthGate';
import OwnerSetup from './components/OwnerSetup';
import DashboardPage from './pages/DashboardPage';
import ExplorerPage from './pages/ExplorerPage';
import PaymentsPage from './pages/PaymentsPage';
import TenantsPage from './pages/TenantsPage';
import SettingsPage from './pages/SettingsPage';
import { hostelService } from './services/api';

export default function App() {
  const [view, setView] = useState('signin');
  const [ownerProfile, setOwnerProfile] = useState({
    fullName: 'Vivek Kumar',
    email: 'vivek.kumar@example.com',
    phone: '+91 98765 43210',
  });
  const [hostel, setHostel] = useState(null);
  const [hostels, setHostels] = useState([]);
  const [hostelsLoading, setHostelsLoading] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('hkb_theme') || 'light');
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const preventContextMenu = (event) => event.preventDefault();
    document.addEventListener('contextmenu', preventContextMenu);
    return () => document.removeEventListener('contextmenu', preventContextMenu);
  }, []);

  useEffect(() => {
    if (view === 'signin' || view === 'signup' || view === 'setup') return;
    let active = true;
    if (!hostels.length) setHostelsLoading(true);
    hostelService.getHostels().then((items) => {
      if (active) {
        setHostels(items);
        setHostelsLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [view]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('hkb_theme', theme);
  }, [theme]);

  const refreshHostels = async () => {
    const items = await hostelService.getHostels();
    setHostels(items);
    setHostel((current) => current
      ? items.find((item) => String(item.id) === String(current.id)) || null
      : current);
    return items;
  };

  const openDashboard = () => {
    setMobileNav(false);
    setView('dashboard');
    setHostel(null);
  };

  const openHostels = () => {
    setMobileNav(false);
    setView('dashboard');
    setHostel(null);
  };

  const openPayments = () => {
    setMobileNav(false);
    setView('payments');
    setHostel(null);
  };

  const selectHostel = (selected) => {
    setMobileNav(false);
    setHostel(selected);
    setView('explorer');
  };

  const handleSignUp = (profile) => {
    setOwnerProfile(profile);
    setView('setup');
  };

  const handleSignIn = (profile) => {
    if (profile) setOwnerProfile(profile);
    setView('dashboard');
  };

  // Auth gate
  if (view === 'signin' || view === 'signup') {
    return (
      <AuthGate
        mode={view}
        onModeChange={setView}
        onSignIn={handleSignIn}
        onSignUp={handleSignUp}
      />
    );
  }

  // Multi-step Owner onboarding setup
  if (view === 'setup') {
    return (
      <OwnerSetup
        initialOwner={ownerProfile}
        onComplete={() => setView('dashboard')}
      />
    );
  }

  const pageKey = view === 'explorer' ? `explorer-${hostel?.id || 'none'}` : view;

  return (
    <MotionConfig reducedMotion="user">
    <div className={mobileNav ? 'app mobile-nav-open' : 'app'}>
      <Sidebar
        active={view}
        onHostels={openHostels}
        onPayments={openPayments}
        onTenants={() => { setMobileNav(false); setView('tenants'); }}
        onSettings={() => { setMobileNav(false); setView('settings'); }}
        hostelCount={hostels.length}
        owner={ownerProfile}
      />

      {mobileNav && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileNav(false)}
          aria-label="Close menu"
        />
      )}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          className="page-transition"
          key={pageKey}
          initial={reduceMotion ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
          transition={{ duration: reduceMotion ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          {view === 'dashboard' && (
            <DashboardPage
              hostels={hostels}
              loading={hostelsLoading}
              onSelectHostel={selectHostel}
              onOpenMenu={() => setMobileNav(true)}
              owner={ownerProfile}
            />
          )}

          {view === 'explorer' && hostel && (
            <ExplorerPage
              hostel={hostel}
              onDashboard={openDashboard}
              onHostels={openHostels}
              onDataChanged={refreshHostels}
              onOpenMenu={() => setMobileNav(true)}
              owner={ownerProfile}
            />
          )}

          {view === 'payments' && (
            <PaymentsPage
              hostels={hostels}
              onBack={openDashboard}
              onOpenMenu={() => setMobileNav(true)}
              owner={ownerProfile}
            />
          )}

          {view === 'tenants' && (
            <TenantsPage
              hostels={hostels}
              onBack={openDashboard}
              onOpenMenu={() => setMobileNav(true)}
              onDataChanged={refreshHostels}
              owner={ownerProfile}
            />
          )}

          {view === 'settings' && (
            <SettingsPage
              hostels={hostels}
              owner={ownerProfile}
              theme={theme}
              onThemeChange={setTheme}
              onOwnerUpdated={setOwnerProfile}
              onDataChanged={refreshHostels}
              onDeactivated={() => { setOwnerProfile(null); setView('signin'); }}
              onBack={openDashboard}
              onOpenMenu={() => setMobileNav(true)}
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
