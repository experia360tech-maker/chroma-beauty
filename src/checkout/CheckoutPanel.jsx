import React, { useEffect, useState } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { clearCart } from '../store';
import { useDispatch } from 'react-redux';
import { useAuth } from '../auth/AuthProvider';
import AuthPanel from '../auth/AuthPanel';
import { api, unwrapData } from '../lib/api';

const emptyAddress={label:'Home',recipient:'',phone:'',line1:'',line2:'',city:'',state:'',postal_code:'',country:'India'};
const toAddress=row=>({...row,recipient:row.full_name,line1:row.address_line1,line2:row.address_line2});

export default function CheckoutPanel({cart,onComplete}) {
  const {user}=useAuth();const dispatch=useDispatch();
  const [addresses,setAddresses]=useState([]),[addressId,setAddressId]=useState(''),[address,setAddress]=useState(emptyAddress),[coupon,setCoupon]=useState(''),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[order,setOrder]=useState(null),[quote,setQuote]=useState(null),[reviewing,setReviewing]=useState(false);
  useEffect(()=>{if(!user)return;api('/addresses').then(result=>{const rows=(unwrapData(result)||[]).map(toAddress);setAddresses(rows);setAddressId(rows.find(row=>row.is_default)?.id||rows[0]?.id||'');}).catch(failure=>setError(failure.message));},[user?.id]);

  const saveAddress=async()=>{
    if(addressId)return addressId;
    const result=unwrapData(await api('/addresses',{method:'POST',body:{label:address.label,full_name:address.recipient,phone:address.phone,address_line1:address.line1,address_line2:address.line2||undefined,city:address.city,state:address.state,postal_code:address.postal_code,country:address.country,is_default:addresses.length===0}}));
    setAddressId(result.id);setAddresses(rows=>[...rows,{...address,id:result.id,is_default:addresses.length===0}]);return result.id;
  };
  const submit=async event=>{
    event.preventDefault();if(!user||!cart.length)return;setBusy(true);setError('');
    try{
      if(!reviewing){
        const deliveryId=await saveAddress();
        const query=new URLSearchParams({address_id:String(deliveryId)});if(coupon.trim())query.set('coupon_code',coupon.trim());
        setQuote(unwrapData(await api(`/checkout?${query}`)));setReviewing(true);return;
      }
      const deliveryId=await saveAddress();
      const response=unwrapData(await api('/orders',{method:'POST',body:{address_id:deliveryId,payment_method:'cod',...(coupon.trim()?{coupon_code:coupon.trim()}:{}),...(note.trim()?{notes:note.trim()}:{})}}));
      setOrder(response);dispatch(clearCart());
    }catch(failure){setError(`${failure.message}${failure.status?` (HTTP ${failure.status})`:''}${reviewing?' If the request timed out, check your order history before retrying.':''}`);}
    finally{setBusy(false);}
  };

  if(!user)return <div className="checkout-panel"><h2>Sign in to check out</h2><p className="modal-lede">Your order and saved delivery details will be attached to your account.</p><AuthPanel onDone={()=>{}}/></div>;
  if(order)return <div className="checkout-success"><span className="eyebrow">ORDER CONFIRMED · CASH ON DELIVERY</span><h2>Thank you for your order.</h2><p>Your order number is <b>{order.order_number}</b>.</p><p className="modal-lede">Order total verified by the marketplace: ₹{Number(order.grand_total??order.total??0).toLocaleString('en-IN')}.</p><button className="button button-dark modal-primary" onClick={onComplete}>Continue shopping <ArrowRight size={15}/></button></div>;
  if(reviewing)return <form className="checkout-panel" onSubmit={submit}><h2>Review your order</h2>{error&&<div className="data-error" role="alert">{error}</div>}<p>{(addresses.find(row=>String(row.id)===String(addressId))||address).recipient} · {(addresses.find(row=>String(row.id)===String(addressId))||address).line1}, {(addresses.find(row=>String(row.id)===String(addressId))||address).city} {(addresses.find(row=>String(row.id)===String(addressId))||address).postal_code}</p><ul>{cart.map(item=><li key={item.remoteItemId||item.id}>{item.name} × {item.qty}</li>)}</ul>{quote&&<div className="checkout-summary"><span>Server total</span><b>₹{Number(quote.grand_total??quote.total??0).toLocaleString('en-IN')}</b></div>}<p className="modal-lede">Inventory, coupon eligibility, and totals came from the marketplace API.</p><button type="button" className="button button-outline modal-primary" disabled={busy} onClick={()=>setReviewing(false)}>Edit delivery</button><button className="button button-dark modal-primary" disabled={busy||!cart.length}>{busy?'Placing order…':'Place COD order'} <ArrowRight size={15}/></button></form>;
  return <form className="checkout-panel" onSubmit={submit}><span className="eyebrow">SECURE CHECKOUT</span><h2>Delivery & payment</h2>{error&&<div className="data-error" role="alert">{error}</div>}{addresses.length>0&&<fieldset className="address-options"><legend>Choose a delivery address</legend>{addresses.map(item=><label key={item.id}><input type="radio" name="address" checked={String(addressId)===String(item.id)} onChange={()=>setAddressId(item.id)}/><span><b>{item.label} · {item.recipient}</b><small>{item.line1}{item.line2&&`, ${item.line2}`} · {item.city}, {item.state} {item.postal_code}</small></span></label>)}<label><input type="radio" name="address" checked={!addressId} onChange={()=>setAddressId('')}/><span><b>Use a new address</b></span></label></fieldset>}{!addressId&&<><div className="checkout-section-title"><MapPin size={14}/> Delivery address</div><div className="checkout-address-grid">{[['label','Address label'],['recipient','Full name'],['phone','Mobile number'],['line1','Address line 1'],['line2','Address line 2'],['city','City'],['state','State'],['postal_code','PIN code'],['country','Country']].map(([key,label])=><label key={key}>{label}<input value={address[key]} onChange={e=>setAddress(v=>({...v,[key]:e.target.value}))} required={key!=='line2'}/></label>)}</div></>}<label className="checkout-field">Coupon code (optional)<input value={coupon} onChange={e=>setCoupon(e.target.value.toUpperCase())} placeholder="Enter coupon code"/></label><label className="checkout-field">Order note (optional)<textarea rows="2" value={note} onChange={e=>setNote(e.target.value)}/></label><fieldset className="payment-options"><legend>Payment method</legend><label><input type="radio" checked readOnly/><span><b>Cash on Delivery</b><small>Pay the courier when your order arrives.</small></span></label></fieldset><div className="checkout-summary"><span>{cart.length} cart item(s)</span><small>Checkout totals and stock are verified by the API.</small></div><button className="button button-dark modal-primary" disabled={busy||cart.length===0}>{busy?'Checking…':'Review order'} <ArrowRight size={15}/></button></form>;
}
