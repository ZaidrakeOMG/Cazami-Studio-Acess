import type {APIRoute} from 'astro';
export const prerender=false;
export const GET:APIRoute=async({url})=>{
 const asset=url.searchParams.get('asset'), n=url.searchParams.get('foto');
 const name=asset==='seal'?'sello_hojas.webp':asset==='rose'?'rosa_borgona.webp':n==='1'?'pareja1.webp':n==='2'?'pareja3.webp':null;
 if(!name)return new Response('Recurso no disponible',{status:404});
 try{
  const upstream=await fetch('https://inv-boda-myr-c36.netlify.app/assets/'+name,{redirect:'error',signal:AbortSignal.timeout(9000)});
  if(!upstream.ok||!upstream.headers.get('content-type')?.startsWith('image/'))return new Response('Imagen no disponible',{status:502});
  return new Response(upstream.body,{headers:{'Content-Type':'image/webp','Cache-Control':'public, max-age=3600, s-maxage=86400','X-Content-Type-Options':'nosniff'}});
 }catch{return new Response('Imagen no disponible',{status:502});}
};