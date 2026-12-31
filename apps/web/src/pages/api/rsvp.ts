import type { APIRoute } from 'astro';
import { createClient } from '@supabase/supabase-js';
import { c52RsvpClosed } from '../../lib/c52-rsvp';
import { c49RsvpClosed } from '../../lib/c49-rsvp';
import { c48RsvpClosed } from '../../lib/c48-rsvp';
import { c47RsvpClosed } from '../../lib/c47-rsvp';
export const prerender=false;
const json=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Robots-Tag':'noindex,nofollow'}});
export const POST:APIRoute=async({request})=>{
 if(request.headers.get('origin')!==new URL(request.url).origin||request.headers.get('content-type')?.split(';')[0]!=='application/json')return json({error:'Solicitud inválida'},403);
 try{
 const raw=await request.text();if(raw.length>1024)return json({error:'Solicitud demasiado grande'},413);
 const {token,people}=JSON.parse(raw);
 if(typeof token!=='string'||! /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)||!Number.isInteger(people)||people<0||people>1000)return json({error:'Cantidad inválida'},400);
 const url=import.meta.env.PUBLIC_SUPABASE_URL,key=import.meta.env.SUPABASE_SECRET_KEY;
 if(!url||!key)return json({error:'Servicio no configurado'},503);
 const sb=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const c44=await sb.rpc('cazami_c44_guest_response',{p_token:token,p_people:people});
 if(c44.error)return json({error:'No se pudo procesar la confirmación'},503);
 if(c44.data!==null){if(c44.data.error)return json({error:c44.data.error},400);return json(c44.data);}
 let update=sb.from('cazami_rsvp_passes').update({confirmed:people,confirmed_at:new Date().toISOString()}).eq('token',token).eq('active',true).gte('capacity',people).neq('folio','C-44');
 const now=Date.now();
 // C-52: 3 de abril inclusive, Torreón.
 if(c52RsvpClosed(now))update=update.neq('folio','C-52');
 // C-47: January 7 is inclusive in Ciudad Juárez.
 if(c47RsvpClosed(now))update=update.neq('folio','C-47');
 // C-48: November 18 is inclusive in Sabinas Hidalgo, Nuevo León.
 if(c48RsvpClosed(now))update=update.neq('folio','C-48');
 // C-49: 13 de febrero inclusive, Ciudad Juárez.
 if(c49RsvpClosed(now))update=update.neq('folio','C-49');
 // C-44: January 5 is inclusive in Torreón (UTC-06).
 if(now>=Date.parse('2027-01-06T06:00:00Z'))update=update.neq('folio','C-44');
 // C-42: January 30, 2027 is inclusive in León (UTC-06).
 if(now>=Date.parse('2027-01-31T06:00:00Z'))update=update.neq('folio','C-42');
 if(now>=Date.parse('2027-01-11T06:00:00Z'))update=update.neq('folio','C-36');
 // Torreón (UTC-06): December 23 and 30 are inclusive.
 if(now>=Date.parse('2026-12-31T06:00:00Z'))update=update.neq('folio','C-38');
 else if(now>=Date.parse('2026-12-24T06:00:00Z'))update=update.or('folio.neq.C-38,confirmed.not.is.null');
 const {data,error}=await update.select('confirmed,capacity').maybeSingle();
 if(error)return json({error:'No se pudo guardar'},503);
 if(!data)return json({error:'Pase inválido, cancelado, confirmaciones cerradas o cantidad superior al cupo'},400);
 return json(data);
 }catch{return json({error:'No se pudo procesar la solicitud'},400)}
};
