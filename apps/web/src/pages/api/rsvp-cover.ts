import type { APIRoute } from 'astro';
export const prerender=false;
export const GET:APIRoute=({url,redirect})=>{
 const choice=url.searchParams.get('foto')==='2'?'2':'1';
 return redirect('/c26/pareja-'+choice+'.webp',302);
};
