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

export function setApiSession(nextToken, panel) {
  token = nextToken || undefined;
  tokenPanel = token ? panel : undefined;
}

export function getApiToken() { return token; }
export function getApiPanel() { return tokenPanel; }

export async function api(path, { method='GET', body, auth=true, file=false, headers:extraHeaders={} }={}) {
  if (!isApiConfigured) throw new Error('API is not configured. Set VITE_API_URL in the build environment.');
  const requestUrl=`${apiBase}${path.startsWith('/')?path:`/${path}`}`;
  const headers={Accept:'application/json',...tunnelHeaders,...extraHeaders};
  if(auth&&token)headers.Authorization=`Bearer ${token}`;
  let requestBody=body;
  if(body!==undefined&&!(body instanceof FormData)){
    headers['Content-Type']='application/json';
    requestBody=JSON.stringify(body);
  }
  let response;
  try { response=await fetch(requestUrl,{method,headers,body:requestBody}); }
  catch(failure) { throw new Error(`The browser could not reach ${requestUrl} (${failure.message||'network error'}). Check API DNS/service availability and confirm backend CORS allows this frontend origin and the Authorization header.`); }
  if(response.ok&&file)return response.blob();
  const result=response.status===204?null:await response.json().catch(()=>null);
  if(!response.ok){
    if(response.status===401&&auth){setApiSession(null);window.dispatchEvent(new Event('marketplace:unauthorized'));}
    const error=Object.assign(new Error(result?.message||response.statusText||'API request failed'),{status:response.status,fields:result?.errors||{}});
    throw error;
  }
  return result;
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
