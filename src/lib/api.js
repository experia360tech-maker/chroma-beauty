const configuredUrl = import.meta.env.VITE_API_URL?.trim();
export const isApiConfigured = Boolean(configuredUrl);

function resolveBase(value) {
  if (!value) return '';
  const url = new URL(value);
  return `${url.origin}/api/v1`;
}

// Local Vite requests go through its proxy to avoid browser CORS during development.
export const apiBase = import.meta.env.DEV ? '/api/v1' : resolveBase(configuredUrl);
const origin = configuredUrl ? new URL(configuredUrl).origin : '';
const tunnelHeaders = origin && new URL(origin).hostname.endsWith('.ngrok-free.dev')
  ? { 'ngrok-skip-browser-warning': 'true' } : {};
let token;
let tokenPanel;
let sessionVersion=0;
let cacheEpoch=0;
const memoryCache=new Map();
const inFlight=new Map();
const PUBLIC_CACHE_PREFIX='cromafs-api-cache-v1:';
const PUBLIC_CACHE_TTL=90_000;
const PRIVATE_CACHE_TTL=15_000;
const MAX_MEMORY_ENTRIES=120;

function cloneJson(value) {
  if(value===undefined||value===null)return value;
  return JSON.parse(JSON.stringify(value));
}

function clearPublicCache() {
  try {
    for(let index=sessionStorage.length-1;index>=0;index--){
      const key=sessionStorage.key(index);
      if(key?.startsWith(PUBLIC_CACHE_PREFIX))sessionStorage.removeItem(key);
    }
  } catch { /* Storage can be disabled by the browser. */ }
}

export function clearApiCache() {
  cacheEpoch+=1;
  memoryCache.clear();
  inFlight.clear();
  clearPublicCache();
}

function readSessionCache(key) {
  try {
    const raw=sessionStorage.getItem(key);
    if(!raw)return undefined;
    const entry=JSON.parse(raw);
    if(entry.expiresAt<=Date.now()){
      sessionStorage.removeItem(key);
      return undefined;
    }
    return entry.value;
  } catch {
    return undefined;
  }
}

function writeSessionCache(key,value) {
  try { sessionStorage.setItem(key,JSON.stringify({expiresAt:Date.now()+PUBLIC_CACHE_TTL,value})); }
  catch { /* Storage quota or browser privacy settings: memory cache still works. */ }
}

function remember(key,value,ttl) {
  memoryCache.delete(key);
  memoryCache.set(key,{value:cloneJson(value),expiresAt:Date.now()+ttl});
  while(memoryCache.size>MAX_MEMORY_ENTRIES)memoryCache.delete(memoryCache.keys().next().value);
}

function readMemoryCache(key) {
  const entry=memoryCache.get(key);
  if(!entry)return undefined;
  if(entry.expiresAt<=Date.now()){
    memoryCache.delete(key);
    return undefined;
  }
  memoryCache.delete(key);
  memoryCache.set(key,entry);
  return cloneJson(entry.value);
}

function isPersistablePublicRequest(path,auth,file) {
  return !auth&&!file&&/^\/api\/v1\/(?:products(?:\/|\?|$)|categories(?:\/|\?|$)|latest-arrivals(?:\/|\?|$)|brands(?:\/|\?|$))/.test(path);
}

export function setApiSession(nextToken, panel) {
  const next=nextToken||undefined;
  const nextPanel=next?panel:undefined;
  if(token!==next||tokenPanel!==nextPanel){
    token=next;
    tokenPanel=nextPanel;
    sessionVersion+=1;
    cacheEpoch+=1;
    memoryCache.clear();
    inFlight.clear();
  }
}

export function getApiToken() { return token; }
export function getApiPanel() { return tokenPanel; }

export async function api(path, { method='GET', body, auth=true, file=false, headers:extraHeaders={} }={}) {
  if (!isApiConfigured) throw new Error('API is not configured. Set VITE_API_URL in the build environment.');
  const requestUrl=`${apiBase}${path.startsWith('/')?path:`/${path}`}`;
  const requestMethod=method.toUpperCase();
  const canCache=requestMethod==='GET'&&!file;
  const persistPublic=isPersistablePublicRequest(requestUrl,auth,file);
  const cacheKey=`${persistPublic?'public':`private:${sessionVersion}`}:${configuredUrl||''}:${requestUrl}`;
  const sessionKey=`${PUBLIC_CACHE_PREFIX}${encodeURIComponent(`${configuredUrl||''}:${requestUrl}`)}`;
  const requestEpoch=cacheEpoch;
  if(canCache){
    const cached=readMemoryCache(cacheKey);
    if(cached!==undefined)return cached;
    if(persistPublic){
      const persisted=readSessionCache(sessionKey);
      if(persisted!==undefined){remember(cacheKey,persisted,PUBLIC_CACHE_TTL);return cloneJson(persisted);}
    }
    if(inFlight.has(cacheKey))return cloneJson(await inFlight.get(cacheKey));
  }
  const request=(async()=>{
  const headers={Accept:'application/json',...tunnelHeaders,...extraHeaders};
  if(auth&&token)headers.Authorization=`Bearer ${token}`;
  let requestBody=body;
  if(body!==undefined&&!(body instanceof FormData)){
    headers['Content-Type']='application/json';
    requestBody=JSON.stringify(body);
  }
  let response;
  try { response=await fetch(requestUrl,{method:requestMethod,headers,body:requestBody}); }
  catch(failure) { throw new Error(`The browser could not reach ${requestUrl} (${failure.message||'network error'}). Check API DNS/service availability and confirm backend CORS allows this frontend origin and the Authorization header.`); }
  if(response.ok&&file)return response.blob();
  const result=response.status===204?null:await response.json().catch(()=>null);
  if(!response.ok){
    if(response.status===401&&auth){setApiSession(null);window.dispatchEvent(new Event('marketplace:unauthorized'));}
    const error=Object.assign(new Error(result?.message||response.statusText||'API request failed'),{status:response.status,fields:result?.errors||{}});
    throw error;
  }
  if(requestMethod!=='GET')clearApiCache();
  else if(canCache&&requestEpoch===cacheEpoch){
    const ttl=persistPublic?PUBLIC_CACHE_TTL:PRIVATE_CACHE_TTL;
    remember(cacheKey,result,ttl);
    if(persistPublic)writeSessionCache(sessionKey,result);
  }
  return result;
  })();
  if(canCache)inFlight.set(cacheKey,request);
  try { return await request; }
  finally { if(canCache&&inFlight.get(cacheKey)===request)inFlight.delete(cacheKey); }
}

export function unwrapData(result) { return result&&Object.hasOwn(result,'data')?result.data:result; }

export async function fetchAll(path, params={}, {auth=false}={}) {
  const rows=[];
  let page=1,lastPage=1;
  do {
    const query=new URLSearchParams({...params,per_page:String(params.per_page||50),page:String(page)});
    const result=await api(`${path}${path.includes('?')?'&':'?'}${query}`,{auth});
    const data=Array.isArray(result?.data)?result.data:[];
    rows.push(...data);
    lastPage=Number(result?.meta?.last_page||result?.last_page||1);
    page+=1;
  } while(page<=lastPage&&page<=200);
  return rows;
}
