import type {APIRoute} from 'astro';
import {createClient} from '@supabase/supabase-js';
import {createHash,createHmac,timingSafeEqual} from 'node:crypto';
export const prerender=false;
const folio='C-44';
const same=(a:string,b:string)=>timingSafeEqual(createHash('sha256').update(a).digest(),createHash('sha256').update(b).digest());
const columns='id,folio,pass_number,guest_name,capacity,confirmed,confirmed_at,token,active,photo_choice,c44_finalized_at,c44_requested,c44_request_status,c44_requested_at';
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export const POST:APIRoute=async({request,url})=>{
 const origin=request.headers.get('origin');
 if(origin&&origin!==url.origin)return json({error:'Origen no autorizado.'},403);
 const dbUrl=import.meta.env.PUBLIC_SUPABASE_URL,key=import.meta.env.SUPABASE_SECRET_KEY;
 if(!dbUrl||!key)return json({error:'Servicio no configurado.'},503);
 const db=createClient(dbUrl,key,{auth:{persistSession:false,autoRefreshToken:false}});
 try{
  const body=await request.json();
  if(!body||typeof body!=='object')return json({error:'Solicitud inválida.'},400);
  const pin=import.meta.env.CAZAMI_C44_PIN||process.env.CAZAMI_C44_PIN;
  if(!pin)return json({error:'Acceso del evento no configurado.'},503);
  const sign=(value:string)=>createHmac('sha256',key).update('C-44:'+pin+':'+value).digest('base64url');
  if(body.action==='login'){
   const ip=(request.headers.get('x-vercel-forwarded-for')||request.headers.get('x-real-ip')||'unknown').split(',')[0].trim();
   const bucket=createHash('sha256').update('C-44:'+ip).digest('hex');
   const limit=await db.rpc('cazami_c26_login_attempt',{p_bucket:bucket});
   if(limit.error)return json({error:'No se pudo verificar el acceso.'},503);
   if(limit.data!==true)return json({error:'Demasiados intentos. Intenta en 15 minutos.'},429);
   if(typeof body.username!=='string'||typeof body.password!=='string'||body.username.trim().toUpperCase()!=='C-44'||!same(body.password,pin))return json({error:'Usuario o contraseña incorrectos.'},401);
   const expiry=String(Date.now()+7*24*60*60*1000);
   return json({data:expiry+'.'+sign(expiry)});
  }
  const token=request.headers.get('x-event-access')||'';
  const parts=token.split('.');
  if(parts.length!==2||!/^\d{13}$/.test(parts[0])||Number(parts[0])<Date.now()||!same(parts[1],sign(parts[0])))return json({error:'Sesión del evento vencida o no autorizada.'},401);
  let result;
  switch(body.action){
   case 'authorize':return json({data:true});
   case 'event':
    result=await db.from('cazami_rsvp_events').select('folio,event_name,event_date,venue,invitation_url,preview_url').eq('folio',folio).maybeSingle();break;
   case 'list':{
    const start=body.start;
    if(!Number.isSafeInteger(start)||start<0||start>1000000)return json({error:'Página inválida.'},400);
    result=await db.from('cazami_rsvp_passes').select(columns).eq('folio',folio).order('pass_number').range(start,start+499);break;}
   case 'create':{
    const guest=typeof body.guest==='string'?body.guest.trim():'',capacity=body.capacity;
    if(!guest||guest.length>160||!Number.isInteger(capacity)||capacity<1||capacity>1000)return json({error:'Datos del pase inválidos.'},400);
    result=await db.from('cazami_rsvp_passes').insert({folio,guest_name:guest,capacity,photo_choice:capacity>=2?2:1}).select(columns).single();break;}
   case 'finalize':
   case 'approve':
   case 'reject':{
    if(typeof body.id!=='string'||!/^[0-9a-f-]{36}$/i.test(body.id)||!Number.isInteger(body.expected)||body.expected<0||body.expected>1000)return json({error:'Datos inválidos.'},400);
    if(body.action!=='finalize'&&(typeof body.request_at!=='string'||!Number.isFinite(Date.parse(body.request_at))))return json({error:'Solicitud inválida.'},400);
    const res=await db.rpc('cazami_c44_manage',{p_id:body.id,p_action:body.action,p_expected:body.expected,p_request_at:body.action==='finalize'?null:body.request_at});
    if(res.error)return json({error:'No se pudo completar la operación.'},500);
    if(res.data?.error)return json({error:res.data.error},409);
    return json({data:res.data});}
   case 'cancel':{
    if(typeof body.id!=='string'||!/^[0-9a-f-]{36}$/i.test(body.id))return json({error:'Pase inválido.'},400);
    const changes={active:false};
    result=await db.from('cazami_rsvp_passes').update(changes).eq('id',body.id).eq('folio',folio).eq('active',true).select('id').maybeSingle();
    if(!result.error&&!result.data)return json({error:'Pase no disponible.'},404);break;}
   default:return json({error:'Acción no permitida.'},400);
  }
  if(result.error)return json({error:'No se pudo completar la operación.'},500);
  return json({data:result.data});
 }catch{return json({error:'No se pudo procesar la solicitud.'},400);}
};
