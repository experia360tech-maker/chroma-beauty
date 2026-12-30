import React,{useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {useAuth} from './AuthProvider';

export default function VendorApplicationForm({onComplete}) {
  const {registerVendor}=useAuth();
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[submitted,setSubmitted]=useState(false);
  const submit=async event=>{
    event.preventDefault();setError('');
    const values=Object.fromEntries(new FormData(event.currentTarget));
    if(values.password!==values.password_confirmation){setError('Passwords must match.');return;}
    setBusy(true);
    try{
      await registerVendor({first_name:values.first_name.trim(),last_name:values.last_name.trim(),email:values.email.trim().toLowerCase(),phone:values.phone.trim(),password:values.password,password_confirmation:values.password_confirmation,business_name:values.business_name.trim(),business_phone:values.business_phone.trim(),tax_number:values.tax_number.trim()||undefined,address_line:values.address_line.trim(),city:values.city.trim(),state:values.state.trim(),postal_code:values.postal_code.trim()});
      setSubmitted(true);onComplete?.();
    }catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  };
  if(submitted)return <section className="vendor-application"><span className="eyebrow">APPLICATION RECEIVED</span><h2>Your vendor application was submitted.</h2><p className="modal-lede">The API requires marketplace approval before vendor sign-in is enabled.</p><button className="button button-dark" onClick={()=>onComplete?.()}>Continue <ArrowRight size={15}/></button></section>;
  return <form className="vendor-application" onSubmit={submit}><span className="eyebrow">VENDOR REGISTRATION</span><p className="modal-lede">Complete the business and contact details requested by the marketplace API. Vendor access stays pending until approval.</p><div className="vendor-form-grid"><label>First name<input name="first_name" autoComplete="given-name" required maxLength="100"/></label><label>Last name<input name="last_name" autoComplete="family-name" required maxLength="100"/></label><label>Email<input name="email" type="email" autoComplete="email" required/></label><label>Personal phone<input name="phone" type="tel" autoComplete="tel" required/></label><label>Password<input name="password" type="password" autoComplete="new-password" minLength="8" required/></label><label>Confirm password<input name="password_confirmation" type="password" autoComplete="new-password" minLength="8" required/></label><label>Business name<input name="business_name" required maxLength="160"/></label><label>Business phone<input name="business_phone" type="tel" required/></label><label>Tax number<input name="tax_number" maxLength="80"/></label><label className="wide">Business address<input name="address_line" required maxLength="255"/></label><label>City<input name="city" required/></label><label>State<input name="state" required/></label><label>PIN code<input name="postal_code" required/></label></div>{error&&<p className="data-error" role="alert">{error}</p>}<button className="button button-dark modal-primary" disabled={busy}>{busy?'Submitting…':'Submit vendor registration'} <ArrowRight size={15}/></button><small>The supplied API reference does not define endpoints for bank details or business document uploads.</small></form>;
}
