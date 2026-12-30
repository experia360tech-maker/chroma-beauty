import { api, fetchAll, isApiConfigured } from '../lib/api';

const list=value=>Array.isArray(value)?value:[];
const imageUrl=value=>typeof value==='string'?value:(value?.url||value?.image_url||'');

export function mapCatalogProduct(row) {
  const images=list(row.images||row.product_images).map(imageUrl).filter(Boolean);
  const primary=list(row.images).find(item=>item?.is_primary);
  const mainImage=imageUrl(primary)||images[0]||imageUrl(row.image)||'';
  const variants=list(row.variants);
  const options=variants.map(v=>[v.variant_color||v.color,v.variant_size||v.size].filter(Boolean).join(' · ')).filter(Boolean);
  const price=Number(row.price||0);
  const old=Number(row.compare_at_price||row.old_price||0);
  return {
    ...row,
    id:row.id,
    slug:row.slug,
    name:row.name||'',
    brand:row.brand?.name||row.brand_name||row.brand||'',
    category:row.category?.name||row.category_name||'Uncategorized',
    subcategory:row.parent_category?.name||row.subcategory||'',
    price,
    old:old>price?old:null,
    rating:Number(row.rating_average??row.rating??0),
    reviews:Number(row.rating_count??row.review_count??0),
    tag:row.is_new?'NEW':row.is_featured?'FEATURED':'',
    shade:options.join(', ')||row.variant_label||'Standard',
    sizes:variants.map(v=>v.variant_size||v.size).filter(Boolean).join(', '),
    colors:variants.map(v=>v.variant_color||v.color).filter(Boolean).join(', '),
    variants,
    color:variants.find(v=>v.color_hex)?.color_hex||'#d8c6bc',
    stock:Number(row.stock??row.stock_quantity??0),
    image:mainImage,
    images:mainImage?[mainImage,...images.filter(url=>url!==mainImage)]:images,
  };
}

export async function fetchPublishedProducts(params={}) {
  if(!isApiConfigured)return {data:null,error:new Error('Marketplace API is not configured.')};
  try{return {data:(await fetchAll('/products',params)).map(mapCatalogProduct),error:null};}
  catch(error){return {data:null,error};}
}

export async function fetchPublishedProductPage(page=1,perPage=24) {
  if(!isApiConfigured)return {data:null,meta:null,error:new Error('Marketplace API is not configured.')};
  try{
    const response=await api(`/products?${new URLSearchParams({per_page:String(perPage),page:String(page)})}`,{auth:false});
    const rows=Array.isArray(response?.data)?response.data:Array.isArray(response)?response:[];
    return {data:rows.map(mapCatalogProduct),meta:response?.meta||{total:response?.total,last_page:response?.last_page,current_page:response?.current_page},error:null};
  }catch(error){return {data:null,meta:null,error};}
}

function flattenCategories(tree,depth=0,result=[]) {
  for(const category of list(tree)){
    result.push({...category,depth});
    flattenCategories(category.children,depth+1,result);
  }
  return result;
}

export async function fetchVisibleCategories() {
  if(!isApiConfigured)return {data:null,error:new Error('Marketplace API is not configured.')};
  try{
    const colors=['#f3e2db','#e9e3ee','#e7e8dc','#e9dfd5','#dcebe5','#f7e3df','#eee3d4','#e5e7e8','#e9ddda','#e7e2ed'];
    const icons=['♙','♡','✿','♧','↗','✳','✦','◇','❋','◒'];
    const response=await api('/categories',{auth:false});
    const data=response?.data||[];
    const flat=flattenCategories(data);
    return {data:flat.map((item,index)=>({...item,color:colors[index%colors.length],icon:icons[index%icons.length]})),error:null};
  }catch(error){return {data:null,error};}
}

export async function fetchProduct(slug) {
  const response=await api(`/products/${encodeURIComponent(slug)}`,{auth:false});
  return mapCatalogProduct(response?.data||response);
}

export async function fetchLatestArrivals(limit=8) {
  try{const response=await api(`/latest-arrivals?per_page=${Math.max(1,Math.min(50,Number(limit)||8))}`,{auth:false});return {data:(response?.data||[]).map(mapCatalogProduct),error:null};}
  catch(error){return {data:[],error};}
}
