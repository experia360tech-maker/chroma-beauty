import React, { useEffect, useId, useState } from 'react';
import { ShoppingBag, Star } from 'lucide-react';
import {useAuth} from './auth/AuthProvider';
import {api,unwrapData} from './lib/api';
import {mapCatalogProduct} from './services/catalog';

export function productImage(product,width) {
  return product.image||'';
}

export default function ProductDetails({ product, add, saved, toggleSaved, onSelect }) {
  const {user}=useAuth();
  const sizeId=useId(),colorId=useId();
  const [image,setImage]=useState('');
  const [size,setSize]=useState('');
  const [color,setColor]=useState('');
  const [quantity,setQuantity]=useState(1);
  const [message,setMessage]=useState('');
  const [related,setRelated]=useState([]);
  useEffect(()=>{let active=true;if(!product.slug)return;api(`/products/${encodeURIComponent(product.slug)}/recommendations?limit=4`,{auth:false}).then(result=>{if(active)setRelated((unwrapData(result)||[]).map(mapCatalogProduct));}).catch(()=>{if(active)setRelated([]);});if(user)api('/recently-viewed',{method:'POST',body:{product_id:product.id}}).catch(()=>{});return()=>{active=false;};},[product.id,product.slug,user?.id]);
  const variants=product.variants||[];
  const sizes=product.sizes ? product.sizes.split(',').map(value=>value.trim()).filter(Boolean) : [];
  const colors=product.colors ? product.colors.split(',').map(value=>value.trim()).filter(Boolean) : [];
  const selectedVariant=variants.find(variant=>(!size||(variant.variant_size||variant.size)===size)&&(!color||(variant.variant_color||variant.color)===color));
  return <div className="product-modal">
    <div><img src={image||productImage(product,600)} alt={product.name}/>{product.images?.length>1&&<div className="shade-options">{product.images.map((url,index)=><button key={url} aria-pressed={(image||product.image)===url} onClick={()=>setImage(url)}>Photo {index+1}</button>)}</div>}</div>
    <div className="product-details-panel"><p className="eyebrow">{product.category} / {product.brand}</p><h2>{product.name}</h2>
      <div className="modal-rating"><Star size={14} fill="currentColor"/> {product.rating} · {product.reviews} reviews</div>
      {product.description&&<p>{product.description}</p>}
      <p>{product.shade}</p><div className="modal-price">₹{product.price}{product.old&&<del>₹{product.old}</del>}</div>
      {sizes.length>0&&<label htmlFor={sizeId}>Size<select id={sizeId} aria-label="Size" value={size} onChange={event=>setSize(event.target.value)}><option value="">Choose size</option>{sizes.map(value=><option key={value}>{value}</option>)}</select></label>}
      {colors.length>0&&<label htmlFor={colorId}>Color<select id={colorId} aria-label="Color" value={color} onChange={event=>setColor(event.target.value)}><option value="">Choose color</option>{colors.map(value=><option key={value}>{value}</option>)}</select></label>}
      <label>Quantity<input type="number" min="1" max={product.stock>0?product.stock:undefined} value={quantity} onChange={event=>setQuantity(event.target.value)}/></label>
      <button className="button button-outline" aria-pressed={saved} onClick={toggleSaved}>{saved?'Remove from wishlist':'Save to wishlist'}</button>
      <button className="button button-dark modal-primary" disabled={product.stock===0} onClick={()=>{
        if ((sizes.length&&!size)||(colors.length&&!color)) {setMessage('Choose a size and color where available.');return;}
        if (!Number.isInteger(Number(quantity))||Number(quantity)<1||(product.stock>0&&Number(quantity)>product.stock)){setMessage('Enter an available quantity.');return;}
        const chosen=selectedVariant?.id?{...product,...selectedVariant,id:selectedVariant.id}:product;
        add({...chosen,shade:[size,color].filter(Boolean).join(' · ')||product.shade,quantity:Number(quantity)});
      }}>{product.stock===0?'Out of stock':'Add to bag'} <ShoppingBag size={15}/></button>
      {message&&<p className="data-error" role="alert">{message}</p>}
      {related.length>0&&<section className="workspace-card"><h3>Related products</h3><div className="order-list">{related.map(item=><article key={item.id}><div><b>{item.name}</b><small>{item.brand} · ₹{Number(item.price).toLocaleString('en-IN')}</small></div><button className="table-action" onClick={()=>onSelect?.(item)}>View</button></article>)}</div></section>}
    </div>
  </div>;
}
