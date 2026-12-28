import React, { useState } from 'react';
import { ArrowRight, LogOut } from 'lucide-react';
import { useAuth } from './AuthProvider';

export default function AuthPanel({ onDone, onDashboard, onVendorApply, initialMode = 'signin', audience = 'customer', fashionLayout = false }) {
  const auth = useAuth();
  const user = auth.user;
  const profile = auth.profile;
  const [mode, setMode] = useState(initialMode);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function changeMode(next) {
    setMode(next);
    setMessage('');
    setError('');
  }

  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const email = fields.email?.trim().toLowerCase();
    const phone = fields.phone?.trim();
    setMessage('');
    setError('');
    if (['signup','new-password'].includes(mode) && fields.password !== fields.confirm) {
      setError('Passwords must match.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const names=fields.full_name.trim().split(/\s+/);
        await auth.register({first_name:names.shift(),last_name:names.join(' '),email,phone,password:fields.password,password_confirmation:fields.confirm});
        changeMode('registered');
      } else if (mode === 'reset') {
        await auth.forgotPassword(email);
        setMessage('If this address is registered, a reset link will arrive by email.');
      } else if (mode === 'new-password') {
        const params=new URLSearchParams(window.location.search);
        const resetEmail=params.get('email')||email;
        const resetToken=params.get('token');
        if(!resetToken||!resetEmail)throw new Error('Open the password reset link from your email to verify the request.');
        await auth.resetPassword({token:resetToken,email:resetEmail,password:fields.password,password_confirmation:fields.confirm});
        changeMode('signin');
        setMessage('Your password has been reset. Sign in with the new password.');
      } else {
        const panel=audience==='vendor'?'vendor':audience==='admin'?'admin':'website';
        await auth.login(email,fields.password,panel);
        onDone?.();
      }
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try{await auth.logout();}catch(failure){setError(failure.message);return;}
    setMessage('You are signed out.');
  }

  if (!auth.configured) return <div className="auth-panel"><p className="data-error">Marketplace API is not configured. Set VITE_API_URL and rebuild the site.</p></div>;
  if (user && mode !== 'registered') return <div className="auth-panel"><h3>{profile?.full_name || user.email}</h3><p>{user.email}</p>{onDashboard && <button className="button button-outline modal-primary" onClick={onDashboard}>Open dashboard <ArrowRight size={15}/></button>}<button className="button button-dark modal-primary" onClick={logout}>Sign out <LogOut size={15}/></button>{error&&<p role="alert">{error}</p>}</div>;
  if (mode === 'registered') return <div className="auth-panel"><h3>Registration complete</h3><p role="status">Check your inbox to confirm your email address.</p><button className="button button-dark" onClick={() => user ? onDone?.() : changeMode('signin')}>{user?'Continue':'Continue to sign in'}</button></div>;

  const passwordMode = mode !== 'reset';
  const confirm = mode === 'signup' || mode === 'new-password';
  const title = { signin: audience === 'customer' ? 'Welcome back' : audience === 'vendor' ? 'Vendor sign in' : 'Admin sign in', signup: 'Create your account', reset: 'Forgot password', 'new-password': 'Choose a new password' }[mode];

  return <div className={fashionLayout?'auth-panel fashion-auth-panel':'auth-panel'}>
    {fashionLayout&&audience==='customer'&&<div className="fashion-auth-tabs"><button className={mode==='signin'||mode==='reset'?'active':''} onClick={()=>changeMode('signin')}>Sign In</button><button className={mode==='signup'?'active':''} onClick={()=>changeMode('signup')}>Create Account</button></div>}
    {fashionLayout&&audience==='vendor'&&<div className="fashion-auth-tabs"><button className="active" type="button">Vendor Sign In</button><button type="button" onClick={onVendorApply}>Seller Registration</button></div>}
    {fashionLayout&&audience==='admin'&&<div className="fashion-auth-tabs"><button className="active" type="button">Admin Sign In</button></div>}
    <span className="eyebrow">CHROMA BEAUTY ACCOUNT</span><h3>{title}</h3>
    <form key={mode} onSubmit={submit}>
      {mode==='signup' && <label>Full name<input name="full_name" autoComplete="name" maxLength={100} required/></label>}
      {mode!=='new-password' && <label>Email<input name="email" type="email" autoComplete="email" required/></label>}
      {mode==='signup' && <label>Mobile number<input name="phone" type="tel" autoComplete="tel" pattern="[0-9]{7,15}" required/></label>}
      {passwordMode && <label>Password<input name="password" type={visible?'text':'password'} autoComplete={confirm?'new-password':'current-password'} minLength={8} required/></label>}
      {confirm && <label>Confirm password<input name="confirm" type={visible?'text':'password'} autoComplete="new-password" minLength={8} required/></label>}
      {passwordMode && <label className="check-label"><input type="checkbox" checked={visible} onChange={event=>setVisible(event.target.checked)}/>Show passwords</label>}
      {mode==='signup' && <label className="check-label"><input type="checkbox" required/>I accept the terms and conditions.</label>}
      <button className="button button-dark modal-primary" disabled={busy}>{busy?'Please wait…':{ signin:'Sign in', signup:'Create account', reset:'Send reset link', 'new-password':'Update password' }[mode]} <ArrowRight size={15}/></button>
    </form>
    {message&&<p className="auth-message" role="status">{message}</p>}
    {error&&<p className="data-error" role="alert">{error}</p>}
    <div className="auth-links">
      {mode==='signin'&&<button onClick={()=>changeMode('reset')}>Forgot password?</button>}
      {mode==='signin'&&audience==='customer'&&!fashionLayout?<button onClick={()=>changeMode('signup')}>Create an account</button>:mode!=='signin'&&<button onClick={()=>changeMode('signin')}>Back to sign in</button>}
    </div>
  </div>;
}
