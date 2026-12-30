import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowDown, ArrowRight, ArrowUpRight, Check, ChevronDown, Heart, Menu, Minus, Plus, Search, ShoppingBag, Sparkles, Star, UserRound, X } from 'lucide-react';
import { addToCart, changeQty, clearCart, removeFromCart, replaceCart, replaceWishlist, setCategory, setQuery, setSort, toggleWishlist } from './store';
import { imageUrl } from './data';
import { useAuth } from './auth/AuthProvider';
import AuthPanel from './auth/AuthPanel';
import VendorApplicationForm from './auth/VendorApplicationForm';
const VendorWorkspace=lazy(()=>import('./dashboards/VendorWorkspace'));
const AdminWorkspace=lazy(()=>import('./dashboards/AdminWorkspace'));
const CheckoutPanel=lazy(()=>import('./checkout/CheckoutPanel'));
const CustomerWorkspace=lazy(()=>import('./dashboards/CustomerWorkspace'));
import PasswordResetPanel from './auth/PasswordResetPanel';
import FashionHome from './FashionHome';
import PolicyPage from './PolicyPage';
import FashionShopNav from './FashionShopNav';
import { fetchLatestArrivals, fetchProduct, fetchPublishedProductPage, fetchVisibleCategories } from './services/catalog';
import { mapCatalogProduct } from './services/catalog';
import { api, unwrapData } from './lib/api';
import { installFormEnhancements } from './lib/formEnhancements';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const ProductDetails=lazy(()=>import('./ProductDetails'));
import { productImage } from './services/productImage';
import { useOverlay } from './useOverlay';

function App(){
 const dispatch=useDispatch(), cart=useSelector(s=>s.cart), wish=useSelector(s=>s.wishlist), filters=useSelector(s=>s.filters);
 const auth=useAuth();
 const user=auth.user,profile=auth.profile,configured=auth.configured,apiConfigured=auth.configured;
 const location=useLocation(),navigate=useNavigate();
 const [cartOpen,setCartOpen]=useState(false),[menuOpen,setMenuOpen]=useState(false),[modal,setModal]=useState(''),[notice,setNotice]=useState(''),[showVendorRegistration,setShowVendorRegistration]=useState(false);
 const [baseCatalog,setCatalog]=useState([]),[catalogError,setCatalogError]=useState(''),[shopCategories,setShopCategories]=useState([]);
 const [catalogPage,setCatalogPage]=useState(1),[catalogTotal,setCatalogTotal]=useState(null),[catalogHasMore,setCatalogHasMore]=useState(false),[catalogLoadingMore,setCatalogLoadingMore]=useState(false),[catalogExpanded,setCatalogExpanded]=useState(false);
 const [latestCatalog,setLatestCatalog]=useState([]);
 const [routeProduct,setRouteProduct]=useState(null),[routeProductLoading,setRouteProductLoading]=useState(false),[routeProductError,setRouteProductError]=useState('');
 const [commerceOwner,setCommerceOwner]=useState(''),[commerceError,setCommerceError]=useState('');
 const catalog=baseCatalog;
 const [categoriesOpen,setCategoriesOpen]=useState(false);
 const [brandFilter,setBrandFilter]=useState(''),[priceFilter,setPriceFilter]=useState(''),[sizeFilter,setSizeFilter]=useState(''),[colorFilter,setColorFilter]=useState('');
 const modalRef=useRef(null),cartRef=useRef(null),searchRef=useRef(null);
 const previousCommerceUser=useRef(user?.id||null);
 const closeModal=React.useCallback(()=>setModal(''),[]);
 const closeCart=React.useCallback(()=>setCartOpen(false),[]);
 useEffect(()=>installFormEnhancements(),[]);
 useEffect(()=>{const current=user?.id||null;if(previousCommerceUser.current&&previousCommerceUser.current!==current){dispatch(clearCart());dispatch(replaceWishlist([]));setCommerceOwner('');setCommerceError('');if(apiConfigured){try{localStorage.removeItem('chroma-cart');localStorage.removeItem('chroma-wishlist');}catch{}}}previousCommerceUser.current=current;},[user?.id,apiConfigured,dispatch]);
 useOverlay(modal,modalRef,closeModal);
 useOverlay(cartOpen,cartRef,closeCart);
 useEffect(()=>{
  const query=new URLSearchParams(location.search);
  if(query.get('login')==='1'){navigate(query.get('redirect')||'/account');return;}
  if(query.get('view')==='wishlist')setModal('wishlist');
  if(query.get('view')==='brands')setModal('brands');
 },[location.search,navigate]);
 useEffect(()=>{
  const focusSearch=event=>{
   if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'&&searchRef.current){event.preventDefault();searchRef.current.focus();}
  };
  window.addEventListener('keydown',focusSearch);
  return()=>window.removeEventListener('keydown',focusSearch);
 },[]);
 const commerceQueue=useRef(Promise.resolve());
 const mode=profile?.is_active===false?'customer':profile?.role==='vendor'?'vendor':profile?.role==='admin'?'admin':'customer';
 useEffect(()=>{let active=true;Promise.all([fetchPublishedProductPage(1,24),fetchVisibleCategories(),fetchLatestArrivals(8)]).then(([productResult,categoryResult,arrivals])=>{if(!active)return;if(productResult.error){setCatalogError(productResult.error.message);setCatalog([]);setCatalogHasMore(false);}else{const rows=productResult.data||[],lastPage=Number(productResult.meta?.last_page||productResult.meta?.lastPage||0),total=Number(productResult.meta?.total)||null;setCatalog(rows);setCatalogPage(1);setCatalogTotal(total);setCatalogHasMore(lastPage?lastPage>1:total?total>rows.length:rows.length>=24);setCatalogError('');}if(categoryResult.error)setCatalogError(current=>current||categoryResult.error.message);else setShopCategories(categoryResult.data||[]);if(!arrivals.error)setLatestCatalog(arrivals.data||[]);});return()=>{active=false;};},[apiConfigured]);
 useEffect(()=>{
  if(!configured||!user){setCommerceOwner('');return;}
  let active=true;
  const restore=async()=>{
   try{
    const guestItems=cart.filter(item=>!item.remoteItemId).map(item=>({product_id:item.id,quantity:item.qty}));
    if(guestItems.length){const merged=await api('/cart/merge',{method:'POST',body:{items:guestItems}});const warnings=merged?.data?.warnings;if(warnings?.length)setCommerceError(warnings.join(' '));}
    const [cartResult,wishlistResult]=await Promise.all([api('/cart'),api('/wishlist/ids')]);
    if(!active)return;
    const cartData=unwrapData(cartResult)||{};
    const restored=(cartData.items||[]).map(item=>{const product=item.product||item;return {...mapCatalogProduct(product),remoteItemId:item.id,qty:Number(item.quantity||1)};});
    const wishData=unwrapData(wishlistResult)||[];
    dispatch(replaceCart(restored));dispatch(replaceWishlist(wishData.map(row=>typeof row==='object'?row.id:row)));setCommerceError('');setCommerceOwner(user.id);
   }catch(error){if(active)setCommerceError(error.message||'Could not load your saved shopping data.');}
  };
  restore();return()=>{active=false;};
 },[configured,user?.id,dispatch]);
 useEffect(()=>{
  if(!configured||!user||commerceOwner!==user.id)return;
  commerceQueue.current=commerceQueue.current.then(async()=>{
   const currentCart=unwrapData(await api('/cart'))||{};
   const remote=currentCart.items||[];
   const localById=new Map(cart.map(item=>[String(item.id),item]));
   for(const item of remote){const productId=String(item.product_id||item.product?.id);const local=localById.get(productId);if(!local){await api(`/cart/items/${item.id}`,{method:'DELETE'});continue;}if(Number(item.quantity)!==Number(local.qty))await api(`/cart/items/${item.id}`,{method:'PUT',body:{quantity:local.qty}});}
   const remoteIds=new Set(remote.map(item=>String(item.product_id||item.product?.id)));
   for(const item of cart)if(!remoteIds.has(String(item.id)))await api('/cart/items',{method:'POST',body:{product_id:item.id,quantity:item.qty}});
   const remoteWish=(unwrapData(await api('/wishlist/ids'))||[]).map(row=>String(typeof row==='object'?row.id:row));
   const localWish=wish.map(String);
   for(const id of remoteWish)if(!localWish.includes(id))await api(`/wishlist/${id}`,{method:'DELETE'});
   for(const id of localWish)if(!remoteWish.includes(id))await api('/wishlist',{method:'POST',body:{product_id:id}});
   setCommerceError('');
  }).catch(error=>setCommerceError(error.message||'Could not save your shopping data.'));
 },[configured,user?.id,commerceOwner,cart,wish]);
 const count=cart.reduce((n,x)=>n+x.qty,0),total=cart.reduce((n,x)=>n+x.price*x.qty,0);
 const brands=useMemo(()=>[...new Set(catalog.map(item=>item.brand).filter(Boolean))].sort(),[catalog]);
 const sizes=useMemo(()=>[...new Set(catalog.flatMap(item=>(item.sizes||'').split(',').map(value=>value.trim()).filter(Boolean)))],[catalog]);
 const colors=useMemo(()=>[...new Set(catalog.flatMap(item=>(item.colors||'').split(',').map(value=>value.trim()).filter(Boolean)))],[catalog]);
 const shown=useMemo(()=>{
  const rows=catalog.filter(p=>{
  const matchesCategory=filters.category==='All'||(filters.category==='Sale'?Number(p.old)>Number(p.price):filters.category==='New In'?p.tag==='NEW':p.category===filters.category||p.subcategory===filters.category)
    ||(filters.category==='Best Sellers'&&p.tag==='BESTSELLER');
  const search=[p.name,p.brand,p.category,p.description].join(' ').toLowerCase();
  return matchesCategory&&search.includes(filters.query.trim().toLowerCase())&&(!brandFilter||p.brand===brandFilter)
    &&(!priceFilter||p.price<=Number(priceFilter))
    &&(!sizeFilter||p.sizes?.split(',').map(value=>value.trim()).includes(sizeFilter))
    &&(!colorFilter||p.colors?.split(',').map(value=>value.trim()).includes(colorFilter));
  });
 const comparisons={'Price: low to high':(a,b)=>a.price-b.price,'Price: high to low':(a,b)=>b.price-a.price,'Top rated':(a,b)=>b.rating-a.rating,'Most reviewed':(a,b)=>b.reviews-a.reviews};
 if(comparisons[filters.sort])rows.sort(comparisons[filters.sort]);
 return rows;
 },[catalog,filters.category,filters.query,filters.sort,brandFilter,priceFilter,sizeFilter,colorFilter]);
 const loadMoreProducts=async()=>{
  if(catalogLoadingMore||!catalogHasMore)return;
  const nextPage=catalogPage+1;setCatalogLoadingMore(true);
  try{
   const result=await fetchPublishedProductPage(nextPage,24);
   if(result.error)throw result.error;
   const rows=result.data||[];
   setCatalog(current=>{const ids=new Set(current.map(item=>String(item.id)));return [...current,...rows.filter(item=>!ids.has(String(item.id)))];});
   setCatalogPage(nextPage);
   if(Number(result.meta?.total))setCatalogTotal(Number(result.meta.total));
   const lastPage=Number(result.meta?.last_page||result.meta?.lastPage||0);
   setCatalogHasMore(lastPage?nextPage<lastPage:rows.length>=24);
  }catch(error){setCatalogError(error.message||'Could not load more products.');}
  finally{setCatalogLoadingMore(false);}
 };
 const goCategory=(name)=>{
  setCatalogExpanded(true);
  dispatch(setCategory(name));dispatch(setQuery(''));setBrandFilter('');setPriceFilter('');setSizeFilter('');setColorFilter('');
  window.requestAnimationFrame(()=>window.requestAnimationFrame(()=>document.getElementById(name==='All'?'shop':'catalog-results')?.scrollIntoView({behavior:'smooth'})));setMenuOpen(false);setCategoriesOpen(false);
 };
 const requestedRole=new URLSearchParams(location.search).get('redirect');
 const workspacePath=mode==='customer'?'/account':'/'+mode;
 const openCheckout=()=>{setCartOpen(false);setModal('checkout');};
 const added=(p)=>{if(p.stock===0)return;dispatch(addToCart(p));setNotice(p.name+' added to your bag');setTimeout(()=>setNotice(''),2100);};
 const openProduct=product=>{const slug=product.slug||product.id;if(slug)navigate(`/product/${encodeURIComponent(slug)}`);};
 const productCard=(p)=> <article className="product-card" key={p.id}><div className="product-image" ><button className="product-open" aria-label={'View '+p.name} onClick={()=>openProduct(p)}><img src={productImage(p)} alt={p.name} loading="lazy" decoding="async"/></button>{p.tag&&<span className="tag">{p.tag}</span>}<button className={'heart '+(wish.includes(p.id)?'liked':'')} aria-label="Add to wishlist" onClick={e=>{e.stopPropagation();dispatch(toggleWishlist(p.id));}}><Heart size={18} fill={wish.includes(p.id)?'currentColor':'none'}/></button><button className="quick-add" onClick={e=>{e.stopPropagation();if(p.sizes||p.colors)openProduct(p);else added(p)}}>Quick add <Plus size={14}/></button></div><div className="product-meta"><span>{p.brand}</span><span className="rating"><Star size={12} fill="currentColor"/> {p.rating}</span></div><h3>{p.name}</h3><div className="product-detail"><span className="shade-dot" style={{background:p.color}}/>{p.shade}<span className="price">₹{p.price}{p.old&&<del>₹{p.old}</del>}</span></div></article>;
 const sectionHeading=(eyebrow,title,sub)=> <div className="section-heading"><div><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{sub&&<p>{sub}</p>}</div><button className="text-link" onClick={()=>goCategory('All')}>Shop all <ArrowRight size={15}/></button></div>;
 const route=location.pathname.replace(/\/$/,'')||'/';
 const productSlug=route.startsWith('/product/')?decodeURIComponent(route.slice('/product/'.length)):'';
 useEffect(()=>{if(!productSlug)return;let active=true;setRouteProduct(null);setRouteProductError('');setRouteProductLoading(true);fetchProduct(productSlug).then(product=>{if(active)setRouteProduct(product);}).catch(failure=>{if(active)setRouteProductError(failure.message);}).finally(()=>{if(active)setRouteProductLoading(false);});return()=>{active=false;};},[productSlug]);
 if(['/shipping-policy','/privacy-policy','/returns-and-refunds','/terms-and-conditions'].includes(route))return <div className="app-shell"><PolicyPage path={route}/><footer className="fashion-footer-bottom"><Link to="/">Return to CromaFS</Link></footer></div>;
 if(productSlug)return <Suspense fallback={<p className="route-gate" role="status">Loading product page…</p>}><ProductDetails product={routeProduct} categories={shopCategories} loading={routeProductLoading} error={routeProductError} saved={routeProduct?wish.includes(routeProduct.id):false} toggleSaved={()=>routeProduct&&dispatch(toggleWishlist(routeProduct.id))} onSelect={openProduct} add={added} buyNow={item=>{added(item);navigate('/');setModal('checkout');}} onCart={()=>setCartOpen(true)} cartOpen={cartOpen} onCartClose={()=>setCartOpen(false)} cart={cart} cartTotal={total} cartRef={cartRef} commerceError={commerceError} onCheckout={()=>{setCartOpen(false);navigate('/');setModal('checkout');}} onCategory={category=>{dispatch(setCategory(category));dispatch(setQuery(''));navigate('/#catalog-results');}} cartCount={count} wishlistCount={wish.length} user={user} workspacePath={workspacePath} searchValue={filters.query} onSearch={query=>{dispatch(setQuery(query));dispatch(setCategory('All'));}} notice={notice}/></Suspense>;
 if(route==='/reset-password')return <div className="standalone-workspace"><header className="standalone-header"><a href={import.meta.env.BASE_URL} className="wordmark">CromaFS<span>✳</span></a></header><PasswordResetPanel onDone={()=>navigate('/')}/></div>;
 if(['/vendor','/admin','/account'].includes(route)){
  const requiredRole=route==='/account'?'customer':route.slice(1);
  const customerSignIn=requiredRole==='customer';
  const allowed=Boolean(user&&profile?.is_active!==false&&profile?.role===requiredRole);
  return <div className={route==='/account'?'standalone-workspace account-shell':'standalone-workspace'}>
   {user&&route!=='/account'&&route!=='/admin'&&route!=='/vendor'&&<header className="standalone-header"><Link to="/" className="wordmark">CromaFS<span>✳</span></Link><div className="workspace-actions"><button className="button button-outline" onClick={async()=>{try{await auth.logout();navigate('/');}catch(error){setNotice(error.message);}}}>Sign out</button><Link className="button button-outline" to="/">Return to shop</Link></div></header>}
   {notice&&<p role="status">{notice}</p>}
   {auth.loading?<p className="route-gate" role="status">Loading account…</p>:!user?<div className="fashion-auth-shell">{customerSignIn&&<div className="profile-promo">CROMAFS STYLE <span>|</span> NEW SEASON <span>|</span> EXPLORE THE COLLECTION</div>}<header className="fashion-header fashion-auth-header">{customerSignIn?<Link to="/" className="fashion-wordmark">CromaFS</Link>:<span className="fashion-wordmark">CromaFS</span>}{customerSignIn&&<><FashionShopNav categories={shopCategories} onCategory={category=>{dispatch(setCategory(category));dispatch(setQuery(''));navigate('/#catalog-results');}}/><form className="fashion-search" onSubmit={event=>{event.preventDefault();navigate('/#shop');}}><input aria-label="Search products" value={filters.query} onChange={event=>{dispatch(setQuery(event.target.value));dispatch(setCategory('All'));}} placeholder="Search the catalog..."/><button aria-label="Search"><Search size={16}/></button></form><Link className="fashion-auth-back" to="/">Return to shop</Link></>}</header><main className="fashion-auth-page"><div className="fashion-auth-image"><img src={imageUrl('photo-1539109136881-3be0616acf4b',1200)} alt="Fashion campaign portrait"/><div><span className="fashion-kicker">WELCOME TO CROMAFS</span><h1>Sign in to<br/>shop your<br/><em>style.</em></h1><p>Use your marketplace account to continue.</p></div></div><section className="fashion-auth-form">{route==='/vendor'&&showVendorRegistration?<div className="fashion-auth-vendor-form"><VendorApplicationForm onComplete={()=>{}}/><button className="auth-links fashion-vendor-back" onClick={()=>setShowVendorRegistration(false)}>Back to vendor sign in</button></div>:<AuthPanel audience={requiredRole} fashionLayout onVendorApply={()=>setShowVendorRegistration(true)} onDone={()=>{}}/>}</section></main></div>
   :!allowed?<div className="route-gate"><h2>Workspace access denied</h2><p>This workspace requires an active {requiredRole} account.</p></div>
   :<Suspense fallback={<p className="route-gate" role="status">Loading workspace…</p>}>{route==='/vendor'?<VendorWorkspace/>:route==='/admin'?<AdminWorkspace/>:<CustomerWorkspace onClose={()=>navigate('/')} onPolicy={path=>navigate(path)} onWishlist={()=>navigate('/?view=wishlist')} categories={shopCategories} onSearch={query=>{dispatch(setQuery(query));dispatch(setCategory('All'));}} onCategory={goCategory}/>}</Suspense> }
  </div>;
 }
 return <div className="app-shell">
  <Suspense fallback={null}>{mode==='vendor'&&<VendorWorkspace/>}{mode==='admin'&&<AdminWorkspace/>}</Suspense>
  <FashionHome categories={shopCategories} latest={latestCatalog} products={catalog} shown={shown} brands={brands} filters={filters} onCategory={goCategory} onSearch={query=>{dispatch(setQuery(query));dispatch(setCategory('All'));setCatalogExpanded(true);}} setModal={setModal} menuOpen={menuOpen} setMenuOpen={setMenuOpen} searchRef={searchRef} productCard={productCard} user={user} workspacePath={workspacePath} navigate={navigate} wishlistCount={wish.length} cartCount={count} onCart={()=>setCartOpen(true)} catalogError={catalogError} catalogExpanded={catalogExpanded||filters.category!=='All'||Boolean(filters.query.trim())} catalogTotal={catalogTotal} catalogHasMore={catalogHasMore} catalogLoadingMore={catalogLoadingMore} onLoadMore={loadMoreProducts}/>
  {cartOpen&&<div className="overlay" onMouseDown={e=>e.target===e.currentTarget&&setCartOpen(false)}><aside className="drawer" role="dialog" aria-modal="true" aria-label="Shopping bag" ref={cartRef}><div className="drawer-head"><div><span className="eyebrow">YOUR GOODIES</span><h2>Your bag <span>({count})</span></h2></div><button className="icon-button" aria-label="Close bag" onClick={()=>setCartOpen(false)}><X/></button></div>{commerceError&&<p className="auth-message" role="status">{commerceError}</p>}{cart.length===0?<div className="cart-empty"><div>✳</div><h3>A little empty in here.</h3><p>Your next favourite is just around the corner.</p><button className="button button-dark" onClick={()=>{setCartOpen(false);goCategory('All')}}>Find your new thing <ArrowRight size={15}/></button></div>:<><div className="cart-items">{cart.map(p=><div className="cart-item" key={p.cartKey||p.id}><img src={productImage(p,250)} alt=""/><div className="cart-item-info"><b>{p.name}</b><small>{p.brand} · {p.shade}</small><div className="qty"><button aria-label="Decrease quantity" onClick={()=>dispatch(changeQty({id:p.cartKey||p.id,delta:-1}))}><Minus size={12}/></button><span>{p.qty}</span><button aria-label="Increase quantity" disabled={p.stock!==undefined&&p.qty>=p.stock} onClick={()=>dispatch(changeQty({id:p.cartKey||p.id,delta:1}))}><Plus size={12}/></button><button className="remove" onClick={()=>dispatch(removeFromCart(p.cartKey||p.id))}>Remove</button></div></div><b>₹{Number(p.price*p.qty).toLocaleString('en-IN')}</b></div>)}</div><div className="cart-bottom"><div className="subtotal"><span>Item subtotal</span><b>₹{total.toLocaleString('en-IN')}</b></div><small>Shipping and applicable charges are calculated by the marketplace at checkout.</small><button className="button button-dark checkout" onClick={openCheckout}>Continue to checkout <ArrowRight size={16}/></button><small>Final total is checked by the marketplace before order placement.</small></div></>}</aside></div>}
  {modal&&<div className="overlay modal-overlay" onMouseDown={e=>e.target===e.currentTarget&&setModal('')}><div ref={modalRef} role="dialog" aria-modal="true" aria-label={modal==='vendor'?'Vendor application':modal} className={`modal ${modal==='customer-dashboard'?'modal-dashboard':''}`}><button aria-label="Close dialog" className="modal-close" onClick={()=>setModal('')}><X size={18}/></button>
   {modal==='wishlist'&&<><span className="eyebrow">LITTLE THINGS YOU LOVE</span><h2>Your saved <em>things.</em></h2><div className="saved-grid">{catalog.filter(p=>wish.includes(p.id)).map(productCard)}</div>{wish.length===0&&<p className="modal-lede">Nothing saved just yet. Tap the little heart on anything you love.</p>}<button className="button button-dark modal-primary" onClick={()=>setModal('')}>Keep looking <ArrowRight size={15}/></button></>}
   {modal==='account'&&<AuthPanel audience={requestedRole==='/admin'?'admin':requestedRole==='/vendor'?'vendor':'customer'} onDone={()=>{setModal('');if(['/account','/vendor','/admin'].includes(requestedRole))navigate(requestedRole);}} onDashboard={()=>{setModal('');navigate(workspacePath);}}/>}
   {modal==='customer-dashboard'&&user?.id&&<Suspense fallback={<p role="status">Loading account…</p>}><CustomerWorkspace onClose={()=>setModal('')} categories={shopCategories} onWishlist={()=>{setModal('');navigate('/?view=wishlist');}} onCategory={goCategory} onSearch={query=>{dispatch(setQuery(query));dispatch(setCategory('All'));}}/></Suspense>}
   {modal==='checkout'&&<Suspense fallback={<p role="status">Preparing checkout…</p>}><CheckoutPanel cart={cart} onComplete={closeModal}/></Suspense>}
   {modal==='vendor'&&<VendorApplicationForm onComplete={next=>setModal(next||'')}/>}
   {modal==='shipping'&&<><h2>Shipping and returns</h2><p>Shipping options appear in checkout. To request a cancellation or return, open your order from your account.</p><button className="button button-outline" onClick={()=>{closeModal();navigate('/account');}}>Open my account</button></>}
   {modal==='faq'&&<><h2>Frequently asked questions</h2><details><summary>Where can I see my order status?</summary><p>Open My account and choose Orders.</p></details><details><summary>Where do I enter a coupon?</summary><p>Enter it under delivery and payment in checkout.</p></details></>}
   {modal==='brands'&&<><span className="eyebrow">CROMAFS MARKETPLACE</span><h2>Brands in the <em>catalog.</em></h2>{brands.length?<div className="modal-brand-list">{brands.map(brand=><span key={brand}>{brand}</span>)}</div>:<p className="modal-lede">No brand records were returned by the catalog API.</p>}</>}
   {modal==='help'&&<><span className="eyebrow">ACCOUNT SUPPORT</span><h2>Support details</h2><p className="modal-lede">The marketplace API does not currently provide a customer support contact or ticket endpoint.</p></>}
  </div></div>}
  {notice&&<div className="toast"><Check size={15}/>{notice}</div>}
 </div>
}
export default App;
