import React,{useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {useAuth} from './AuthProvider';

export default function PasswordResetPanel({onDone}) {
  const {resetPassword}=useAuth();
  const params=new URLSearchParams(window.location.search);
  const email=params.get('email')||'';
  const token=params.get('token')||'';
  const [password,setPassword]=useState(''),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  const submit=async event=>{event.preventDefault();if(password!==confirm){setError('Passwords must match.');return;}setBusy(true);setError('');try{await resetPassword({email,token,password,password_confirmation:confirm});setMessage('Your password has been reset. Sign in with your new password.');setPassword('');setConfirm('');}catch(failure){setError(failure.message);}finally{setBusy(false);}};
  return <main className="password-reset"><span className="eyebrow">CROMAFS ACCOUNT SECURITY</span><h1>Choose a new password</h1>{token&&email?<form onSubmit={submit}><label>New password<input type="password" minLength="8" required value={password} onChange={e=>setPassword(e.target.value)}/></label><label>Confirm new password<input type="password" minLength="8" required value={confirm} onChange={e=>setConfirm(e.target.value)}/></label><button className="button button-dark" disabled={busy}>{busy?'Updating…':'Update password'} <ArrowRight size={15}/></button></form>:<p className="data-error">Open this page from the password reset email so we can verify its token and email address.</p>}{error&&<p className="data-error" role="alert">{error}</p>}{message&&<p className="workspace-message" role="status">{message}</p>}<button className="table-action" onClick={onDone}>Return to the shop</button></main>;
}
