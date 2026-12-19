import {createClient} from '@supabase/supabase-js';
import {buildPDF,downloadPDF} from './rsvp-reports-c37';
import {preparePassShare,bindPassShare,preloadShareCovers,renderPassPreview} from './rsvp-share-c44';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const url=import.meta.env.PUBLIC_SUPABASE_URL,key=import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const sb=url&&key?createClient(url,key,{auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:true,flowType:'implicit'}}):null;
type Event={folio:string,event_name:string,event_date:string,venue:string,invitation_url:string|null,preview_url:string|null};
type Pass={id:string,folio:string,pass_number:number,guest_name:string,capacity:number,confirmed:number|null,confirmed_at:string|null,token:string,active:boolean,photo_choice:1|2,c44_finalized_at?:string|null,c44_requested?:number|null,c44_request_status?:string|null,c44_requested_at?:string|null};
const selected='C-44';
let privateAccess='';
try{privateAccess=localStorage.getItem('cazami_c44_session')||'';}catch{}
function clearPrivateAccess(){privateAccess='';try{localStorage.removeItem('cazami_c44_session');}catch{}}
async function privateRequest(action:string,fields:Record<string,unknown>={}){
 const res=await fetch('/api/rsvp-c44',{method:'POST',headers:{'Content-Type':'application/json','X-Event-Access':privateAccess},body:JSON.stringify({action,...fields}),cache:'no-store'});
 const json=await res.json();if(!res.ok||json.error){if(res.status===401&&action!=='login'){clearPrivateAccess();$('workspace').hidden=true;$('panel').hidden=true;$('gate').hidden=false;$('gateMessage').textContent='Tu sesión venció. Inicia sesión nuevamente.';}throw Error(json.error||'No se pudo acceder al evento.');}return {data:json.data,error:null};
}
let passes:Pass[]=[],active:Event|undefined,seq=0;
const create=$<HTMLFormElement>('create');
let latestPass:Pass|undefined;
let reportSnapshot:ReturnType<typeof reportData>|undefined,reportUrl:string|undefined;
function note(t:string){$('notice').textContent=t;}
function val(f:HTMLFormElement,name:string){return String(new FormData(f).get(name)||'').trim();}
function esc(x:unknown){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c));}
function status(p:Pass){return !p.active?'Cancelado':p.confirmed===null?'Sin respuesta':(p.confirmed===0?'No asistirán':p.confirmed+' asistirán')+(p.c44_finalized_at?' · Pase definitivo':'')+(p.c44_request_status==='pending'?' · SOLICITUD PENDIENTE':'');}
function effective(p:Pass){return p.c44_finalized_at?p.confirmed??0:p.capacity;}
function link(p:Pass){const u=new URL('/pase/'+p.token,'https://cazami-studio-access.vercel.app');if(p.folio==='C-44'){u.searchParams.set('foto',String(effective(p)>=2?2:1));u.searchParams.set('v','10');if(p.c44_finalized_at)u.searchParams.set('r',String(Date.parse(p.c44_finalized_at)));}return u.href;}
let sampleKey='',sampleSequence=0,sampleObjectUrl:string|undefined,sampleTimer:number|undefined;
function updateSample(){
 if(active?.folio!=='C-44')return;
 const capacity=Number(val(create,'capacity')),guest=val(create,'guest')||'Invitado especial',key=capacity+'|'+guest;
 if(!Number.isInteger(capacity)||capacity<1||capacity>1000){sampleKey='';++sampleSequence;if(sampleTimer!==undefined)window.clearTimeout(sampleTimer);$('samplePhoto').hidden=true;$('sampleStatus').textContent='Escribe una cantidad entera de 1 a 1000 personas.';return;}
 if(sampleKey===key)return;sampleKey=key;const seq=++sampleSequence;
 if(sampleTimer!==undefined)window.clearTimeout(sampleTimer);
 const image=$<HTMLImageElement>('samplePhoto'),status=$('sampleStatus');
 status.textContent='Preparando diseño…';image.hidden=true;
 sampleTimer=window.setTimeout(async()=>{try{
  const file=await renderPassPreview(guest,capacity);
  if(seq!==sampleSequence)return;
  if(sampleObjectUrl)URL.revokeObjectURL(sampleObjectUrl);
  sampleObjectUrl=URL.createObjectURL(file);image.src=sampleObjectUrl;image.hidden=false;status.textContent='';
 }catch(e){if(seq!==sampleSequence)return;sampleKey='';status.textContent=e instanceof Error?e.message:'No se pudo cargar el diseño.';}},120);
}
function message(p:Pass){if(p.c44_finalized_at){const n=p.confirmed??0;return '¡Gracias por confirmar tu asistencia a mis XV años! · Lizeth\n\nPase definitivo para: '+p.guest_name+'\n'+n+'/'+n+' · '+(n===1?'persona confirmada':'personas confirmadas')+'\n\nPresenta tu pase aquí:\n'+link(p)+'\nCualquier modificación requiere autorización.';}return '¡Estás invitado a mis XV años! · Lizeth\n\nPase para: '+p.guest_name+'\n'+p.capacity+' '+(p.capacity===1?'lugar reservado':'lugares reservados')+'\nConfirma antes de que termine el 5 de enero de 2027.\n\nAbre tu pase aquí:\n'+link(p);}
async function sharePass(p:Pass){if(!p.active)return;if(p.c44_finalized_at&&!p.confirmed)throw Error('No hay personas confirmadas.');await preparePassShare({pass:{...p,capacity:effective(p),photo_choice:effective(p)>=2?2:1,finalized:!!p.c44_finalized_at},url:link(p),message:message(p)});}
function showLatest(p:Pass){const box=document.getElementById('createdPass');if(!box)return;$('createdGuest').textContent=p.guest_name+' · '+p.capacity+' lugares';box.hidden=false;}
document.getElementById('createdPass')?.addEventListener('click',ev=>{const b=(ev.target as HTMLElement).closest<HTMLButtonElement>('[data-created]');const p=latestPass;if(!b||!p)return;void guard(async()=>{switch(b.dataset.created){case 'open':window.open(link(p),'_blank','noopener,noreferrer');break;case 'share':await sharePass(p);break;case 'later':$('createdPass').hidden=true;note('Pase guardado. Puedes compartirlo después desde Confirmaciones.');break;}})();});
async function authorize(){
 if(privateAccess){try{await privateRequest('authorize');$('gate').hidden=true;$('panel').hidden=false;return true;}catch{clearPrivateAccess();$('gateMessage').textContent='Inicia sesión con tu usuario del evento.';}}
 $('gateMessage').textContent='Inicia sesión con tu usuario del evento.';return false;
}
async function reload(){
 if(!sb&&!privateAccess)return;
 const {data,error}=privateAccess?await privateRequest('event'):await sb!.from('cazami_rsvp_events').select('folio,event_name,event_date,venue,invitation_url,preview_url').eq('folio',selected).maybeSingle();
 if(error)throw error;active=data as Event|undefined;
 if(!active)note('El evento C-44 no está disponible.');
 await loadPasses();
}
async function loadPasses(quiet=false){
 if(!sb&&!privateAccess)return;const ticket=++seq;
 if(!quiet){$('workspace').hidden=!active;passes=[];render();}
 if(!active)return;
 updateSample();
 const rows:Pass[]=[];for(let start=0;;start+=500){const {data,error}=privateAccess?await privateRequest('list',{start}):await sb!.from('cazami_rsvp_passes').select('id,folio,pass_number,guest_name,capacity,confirmed,confirmed_at,token,active,photo_choice,c44_finalized_at,c44_requested,c44_request_status,c44_requested_at').eq('folio',selected).order('pass_number').range(start,start+499);if(ticket!==seq)return;if(error)throw error;rows.push(...(data||[]) as Pass[]);if(!data||data.length<500)break;}
 if(ticket!==seq)return;$('lastSync').textContent='Actualizado: '+new Date().toLocaleString('es-MX');if(quiet&&JSON.stringify(rows)===JSON.stringify(passes))return;passes=rows;render();
}
function counts(){const a=passes.filter(p=>p.active);return {passes:a.length,capacity:a.reduce((n,p)=>n+p.capacity,0),confirmed:a.reduce((n,p)=>n+(p.confirmed??0),0),pending:a.filter(p=>p.confirmed===null).length};}
function render(){const c=counts();$('passesTotal').textContent=String(c.passes);$('capacityTotal').textContent=String(c.capacity);$('confirmedTotal').textContent=String(c.confirmed);$('pendingTotal').textContent=String(c.pending);$('navPending').textContent=c.pending?c.pending+' pendientes':'';
 const q=$<HTMLInputElement>('search').value.toLocaleLowerCase('es-MX').trim(),filter=$<HTMLSelectElement>('filter').value;
 const visible=passes.slice().sort((a,b)=>Number(b.c44_request_status==='pending')-Number(a.c44_request_status==='pending')||a.guest_name.localeCompare(b.guest_name,'es-MX')||a.pass_number-b.pass_number).filter(p=>(p.guest_name+' '+p.folio+' '+p.pass_number).toLocaleLowerCase('es-MX').includes(q)&&(filter==='all'||filter==='cancelled'&&!p.active||p.active&&(filter==='pending'&&p.confirmed===null||filter==='declined'&&p.confirmed===0||p.c44_request_status==='pending'||filter==='confirmed'&&(p.confirmed??0)>0)));
 $('listCount').textContent=visible.length+' de '+passes.length;
 const requests=passes.filter(p=>p.active&&p.c44_request_status==='pending').length;$('navPending').textContent=[c.pending?c.pending+' sin respuesta':'',requests?requests+' solicitudes':''].filter(Boolean).join(' · ');
 const opened=new Set(Array.from($('list').querySelectorAll<HTMLDetailsElement>('details[open]')).map(d=>d.dataset.pass));
 $('list').innerHTML=visible.length?visible.map(p=>'<details class="pass-row" data-pass="'+esc(p.id)+'"'+(opened.has(p.id)?' open':'')+'><summary class="pass-line"><span class="guest-cell"><small>PASE '+String(p.pass_number).padStart(3,'0')+'</small><strong>'+esc(p.guest_name)+'</strong><span class="row-state">'+esc(status(p))+'</span></span><span class="ratio-cell"><small>Confirmados / cupo</small><b>'+(!p.active||p.confirmed===null?'—':p.confirmed)+'<span>/</span>'+p.capacity+'</b></span><span class="resend-cell">'+(p.active&&p.c44_request_status==='pending'?'<small>Solicita: '+p.c44_requested+' personas</small><button type="button" data-act="approve" data-id="'+esc(p.id)+'">Aceptar</button><button type="button" class="secondary" data-act="reject" data-id="'+esc(p.id)+'">Rechazar</button>':p.active&&(p.confirmed??0)>0?'<button type="button" data-act="resend" data-id="'+esc(p.id)+'">Reenviar</button>':'')+'</span><span class="row-chevron" aria-hidden="true"></span></summary><div class="row-extra">'+(p.active?(p.c44_request_status==='pending'?'<div class="change-request"><strong>Solicitud pendiente: '+p.confirmed+' → '+p.c44_requested+' personas</strong><div class="actions"><button data-act="approve" data-id="'+esc(p.id)+'">Aceptar</button><button class="secondary" data-act="reject" data-id="'+esc(p.id)+'">Rechazar</button></div></div>':p.c44_request_status?'<p>Última solicitud: '+(p.c44_request_status==='approved'?'aceptada':'rechazada')+'</p>':'')+(p.c44_finalized_at?'<p>Pase definitivo: '+p.confirmed+'/'+p.confirmed+' · Cupo original: '+p.capacity+'</p>':'')+'<div class="actions"><button class="secondary" data-act="open" data-id="'+p.id+'">Ver pase</button><button data-act="share" data-id="'+p.id+'">'+(p.c44_finalized_at?'Compartir definitivo':'Compartir original')+'</button><button class="secondary" data-act="cancel" data-id="'+p.id+'">Cancelar</button></div>':'<p>Este pase está cancelado y no se incluye en los totales.</p>')+'</div></details>').join(''):'<p>No hay pases en esta lista.</p>';

}
function reportData(){
 const e=active;if(!e)throw Error('El evento no está disponible.');const c=counts();
 const rows:(string|number)[][]=passes.filter(p=>p.active).sort((a,b)=>a.guest_name.localeCompare(b.guest_name,'es-MX')||a.pass_number-b.pass_number).map(p=>[String(p.pass_number).padStart(3,'0'),p.guest_name,p.capacity,p.confirmed===null?'—':p.confirmed,p.confirmed===null?'Sin respuesta':p.confirmed===0?'No asistirán':p.confirmed===p.capacity?'Completo':'Parcial',p.capacity+'/'+(p.confirmed===null?'—':p.confirmed)]);
 rows.push(['','TOTAL GENERAL',c.capacity,c.confirmed,'',c.capacity+'/'+c.confirmed]);
 return {title:e.event_name,folio:e.folio,date:e.event_date,venue:e.venue,summary:'Pases activos: '+c.passes+' | Lugares asignados: '+c.capacity+' | Total confirmado: '+c.confirmed+' | Pases sin respuesta: '+c.pending,headers:['Pase','Invitado / familia','Cupo','Confirmados','Respuesta','Cupo / Conf.'],rows};
}
function clearReport(){if(reportUrl)URL.revokeObjectURL(reportUrl);reportUrl=undefined;reportSnapshot=undefined;$<HTMLAnchorElement>('openPdf').removeAttribute('href');$<HTMLIFrameElement>('pdfFrame').removeAttribute('src');}
function preview(){
 clearReport();const r=reportData();reportSnapshot=r;reportUrl=URL.createObjectURL(new Blob([new Uint8Array(buildPDF(r))],{type:'application/pdf'}));
 $<HTMLAnchorElement>('openPdf').href=reportUrl;$<HTMLIFrameElement>('pdfFrame').src=reportUrl;
 $('reportBody').innerHTML='<small>CAZAMI STUDIO · '+esc(r.folio)+'</small><h2>'+esc(r.title)+'</h2><p>'+esc(r.date+' · '+r.venue)+'</p><p><b>'+esc(r.summary)+'</b></p><table><thead><tr>'+r.headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+r.rows.map(row=>'<tr'+(row[1]==='TOTAL GENERAL'?' class="report-total"':'')+'>'+row.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
 const d=$<HTMLDialogElement>('report');if(!d.open)d.showModal();
}
function guard(fn:()=>Promise<void>){return async()=>{try{await fn();}catch(e){note('Error: '+(e instanceof Error?e.message:String((e as any)?.message||e)));}};}
$('reload').addEventListener('click',guard(async()=>{await reload();if(active)note('Lista actualizada.');}));
create.addEventListener('input',updateSample);create.addEventListener('change',updateSample);
create.addEventListener('submit',async e=>{e.preventDefault();if((!sb&&!privateAccess)||!active)return;const b=create.querySelector('button')!;b.disabled=true;await guard(async()=>{const n=Number(val(create,'capacity'));if(!Number.isInteger(n)||n<1||n>1000)throw Error('Escribe una cantidad entera de 1 a 1000 personas.');const photo=n>=2?2:1;const {data,error}=privateAccess?await privateRequest('create',{guest:val(create,'guest'),capacity:n,photo}):await sb!.from('cazami_rsvp_passes').insert({folio:selected,guest_name:val(create,'guest'),capacity:n,photo_choice:photo}).select('id,folio,pass_number,guest_name,capacity,confirmed,confirmed_at,token,active,photo_choice').single();if(error)throw error;latestPass=data as Pass;++seq;passes=[...passes.filter(p=>p.id!==latestPass!.id),latestPass];render();showLatest(latestPass);create.reset();create.dispatchEvent(new Event('input'));note('Pase '+data.pass_number+' guardado. Compártelo ahora o después.');await loadPasses(true);})() ;b.disabled=false;});
$('search').addEventListener('input',render);$('filter').addEventListener('change',render);
$('list').addEventListener('click',async ev=>{const b=(ev.target as HTMLElement).closest<HTMLButtonElement>('[data-act]'),p=passes.find(x=>x.id===b?.dataset.id);if(!b||!p||!p.active)return;ev.preventDefault();ev.stopPropagation();b.disabled=true;await guard(async()=>{switch(b.dataset.act){case 'resend':{if(!privateAccess||!(p.confirmed??0))return;if(!p.c44_finalized_at&&!confirm('Emitir pase definitivo para '+p.confirmed+' personas. Los cambios posteriores requerirán autorización. ¿Continuar?'))return;const {data}=await privateRequest('finalize',{id:p.id,expected:p.confirmed});await loadPasses(true);await sharePass(data as Pass);note('Pase definitivo preparado. Completa el envío por WhatsApp.');break;}case 'approve':case 'reject':{if(!privateAccess||p.c44_request_status!=='pending')return;const action=b.dataset.act;if(!confirm((action==='approve'?'Aceptar':'Rechazar')+' solicitud de '+p.c44_requested+' personas?'))return;const {data}=await privateRequest(action,{id:p.id,expected:p.c44_requested,request_at:p.c44_requested_at});await loadPasses(true);note(action==='approve'?'Solicitud aceptada. '+((data.confirmed??0)>0?'Usa Reenviar para entregar el nuevo pase.':'No hay asistentes.'):'Solicitud rechazada. El pase anterior sigue válido.');break;}case 'open':window.open(link(p),'_blank','noopener,noreferrer');break;case 'share':await sharePass(p);break;case 'cancel':if((!sb&&!privateAccess)||!confirm('¿Cancelar este pase? Su liga dejará de funcionar.'))return;{const {error}=privateAccess?await privateRequest('cancel',{id:p.id}):await sb!.from('cazami_rsvp_passes').update({active:false}).eq('id',p.id).eq('folio',selected);if(error)throw error;if(latestPass?.id===p.id){latestPass=undefined;const box=document.getElementById('createdPass');if(box)box.hidden=true;}await loadPasses();note('Pase cancelado.');}break;}})();b.disabled=false;});
$('preview').addEventListener('click',guard(async()=>{await loadPasses(true);preview();}));
const downloadList=guard(async()=>{await loadPasses(true);downloadPDF(reportData());});
$('pdf').addEventListener('click',downloadList);$('listPDF').addEventListener('click',downloadList);$('listRefresh').addEventListener('click',guard(async()=>{await loadPasses();note('Confirmaciones actualizadas.');}));document.addEventListener('c44-refresh',guard(()=>loadPasses(true)));
$('closeReport').addEventListener('click',()=>$<HTMLDialogElement>('report').close());
$('report').addEventListener('close',clearReport);
$('printReport').addEventListener('click',()=>{if(reportSnapshot)downloadPDF(reportSnapshot);});
bindPassShare();
let started=false;
async function startWorkspace(){ $('gate').hidden=true;$('panel').hidden=false;preloadShareCovers();await reload();if(!started){started=true;const sync=()=>{if(active&&!document.hidden&&!$('workspace').hidden)void guard(()=>loadPasses(true))();};window.addEventListener('focus',sync);window.setInterval(sync,15000);}}
const login=document.getElementById('eventLogin') as HTMLFormElement;
login?.addEventListener('submit',async e=>{e.preventDefault();const button=login.querySelector('button')!;button.disabled=true;$('gateMessage').textContent='Verificando acceso…';try{const {data}=await privateRequest('login',{username:val(login,'username'),password:val(login,'password')});if(typeof data!=='string')throw Error('Respuesta inválida.');privateAccess=data;try{localStorage.setItem('cazami_c44_session',data);}catch{}login.reset();await startWorkspace();}catch(e){$('gateMessage').textContent=e instanceof Error?e.message:'No se pudo iniciar sesión.';}finally{button.disabled=false;}});
document.getElementById('eventLogout')?.addEventListener('click',async()=>{if(!privateAccess&&sb)await sb.auth.signOut();clearPrivateAccess();active=undefined;passes=[];latestPass=undefined;++seq;location.reload();});
void guard(async()=>{if(await authorize())await startWorkspace();})();
