import { useState } from 'react';
import { ArrowRight, BedDouble, Building2, CircleCheck, DoorOpen, ShieldCheck, Users } from 'lucide-react';
import { authService } from '../services/api';

function AuthField({ label, name, type = 'text', value, onChange, placeholder, required = true, minLength, autoComplete }) {
  return <label className="auth-field"><span>{label}</span><input name={name} type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} minLength={minLength} autoComplete={autoComplete || (name === 'password' ? 'current-password' : name === 'confirmPassword' ? 'new-password' : name)} /></label>;
}

export default function AuthGate({ mode, onModeChange, onSignIn, onSignUp }) {
  const [details, setDetails] = useState({ fullName: '', phone: '', email: '', password: '', confirmPassword: '' });
  const [passwordError, setPasswordError] = useState('');
  const [authError, setAuthError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isSignUp = mode === 'signup';
  const update = (field, value) => {
    setDetails((current) => ({ ...current, [field]: value }));
    setAuthError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    if (isSignUp) {
      if (details.password !== details.confirmPassword) {
        setPasswordError('Passwords do not match.');
        return;
      }
    }
    setSubmitting(true);
    setAuthError('');
    try {
      if (isSignUp) {
        const result = await authService.signup({
          fullName: details.fullName,
          phone: details.phone,
          email: details.email,
          password: details.password,
        });
        onSignUp(result.owner);
      } else {
        const result = await authService.login(details.email, details.password);
        onSignIn(result.owner);
      }
    } catch (error) {
      setAuthError(error.message || 'Unable to continue. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return <main className="auth-shell">
    <section className="auth-showcase">
      <div className="auth-brand"><img src="/brand/hostel-katha-book-mark.png" alt="" /><span>Hostel Katha Book</span></div>
      <div className="auth-showcase-copy"><span className="auth-eyebrow">HOSTEL MANAGEMENT, MADE CLEAR</span><h1>More clarity for every corner of your hostel.</h1><p>See your rooms, beds, hostellers, and occupancy in one considered workspace.</p></div>
      <div className="auth-preview">
        <div className="auth-preview-head"><div><span className="auth-preview-dot" /><span>PORTFOLIO SNAPSHOT</span></div><small>Sample workspace</small></div>
        <div className="auth-preview-stats"><div><Building2 size={16} /><strong>02</strong><span>hostels</span></div><div><DoorOpen size={16} /><strong>24</strong><span>rooms</span></div><div><BedDouble size={16} /><strong>68</strong><span>beds</span></div></div>
        <div className="auth-preview-occupancy"><div><span>Bed occupancy</span><strong>76%</strong></div><span className="auth-preview-track"><i /></span><small><CircleCheck size={13} /> Sample data is ready to explore</small></div>
      </div>
      <div className="auth-showcase-footer"><ShieldCheck size={15} />Your property data, organized around the way hostels work.</div>
    </section>

    <section className="auth-panel-wrap">
      <div className="auth-panel-top"><span>{isSignUp ? 'Already have an account?' : 'New to Hostel Katha Book?'}</span><button type="button" onClick={() => onModeChange(isSignUp ? 'signin' : 'signup')}>{isSignUp ? 'Sign in' : 'Create account'}</button></div>
      <div className="auth-panel">
        <img className="auth-wordmark" src="/brand/hostel-katha-book-logo.png" alt="Hostel Katha Book" />
        <span className="section-kicker">{isSignUp ? 'CREATE YOUR OWNER ACCOUNT' : 'WELCOME BACK'}</span>
        <h2>{isSignUp ? 'Create your owner account' : 'Sign in to your workspace'}</h2>
        <p className="auth-subtitle">{isSignUp ? 'Create your owner profile, then add your hostels and occupancy details.' : 'Enter your account details to continue to your workspace.'}</p>
        <form className="auth-form" onSubmit={submit}>
          {isSignUp && <>
            <AuthField label="Full name" name="name" value={details.fullName} onChange={(value) => update('fullName', value)} placeholder="e.g. Vivek Kumar" autoComplete="name" />
            <AuthField label="Phone number" name="tel" type="tel" value={details.phone} onChange={(value) => update('phone', value)} placeholder="+91 98765 43210" autoComplete="tel" />
          </>}
          <AuthField label="Email address" name="email" type="email" value={details.email} onChange={(value) => update('email', value)} placeholder="you@example.com" autoComplete="email" />
          <AuthField label="Password" name="password" type="password" value={details.password} onChange={(value) => { update('password', value); setPasswordError(''); }} placeholder={isSignUp ? 'At least 10 characters' : 'Enter your password'} minLength={isSignUp ? 10 : undefined} autoComplete={isSignUp ? 'new-password' : 'current-password'} />
          {isSignUp && <>
            <AuthField label="Confirm password" name="confirmPassword" type="password" value={details.confirmPassword} onChange={(value) => { update('confirmPassword', value); setPasswordError(''); }} placeholder="Enter your password again" minLength={10} />
            {passwordError && <p className="auth-error" role="alert">{passwordError}</p>}
          </>}
          {authError && <p className="auth-error" role="alert">{authError}</p>}
          <button type="submit" className="auth-submit" disabled={submitting}>{submitting ? 'Connecting...' : isSignUp ? 'Create account' : 'Sign in'} <ArrowRight size={16} /></button>
        </form>
        <div className="auth-prototype-note"><ShieldCheck size={15} /><p>Sign in with your owner account to load its hostel records. Sample data opens when the backend is unavailable.</p></div>
        <div className="auth-divider"><span>YOUR WORKSPACE INCLUDES</span></div>
        <div className="auth-feature-row"><span><Building2 size={14} /> Hostels</span><span><BedDouble size={14} /> Beds</span><span><Users size={14} /> Hostellers</span></div>
      </div>
      <div className="auth-panel-footer">By continuing, you agree to keep your hostel records accurate and up to date.</div>
    </section>
  </main>;
}
