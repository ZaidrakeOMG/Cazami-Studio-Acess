import {C48_RSVP_LABEL} from '../lib/c48-rsvp';
import {c48Photo,c48PhotoUrl} from '../lib/c48-photos';
import {buildPDF,downloadPDF} from './rsvp-reports-c37';
import {preparePassShare,bindPassShare,preloadShareCovers} from './rsvp-share-c48';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
type Event={folio:string,event_name:string,event_date:string,venue:string,invitation_url:string|null,preview_url:string|null};
type Pass={id:string,folio:string,pass_number:number,guest_name:string,capacity:number,confirmed:number|null,confirmed_at:string|null,token:string,active:boolean,photo_choice:number};
let privateAccess='';
try{privateAccess=localStorage.getItem('cazami_c48_session')||'';}catch{}
function clearPrivateAccess(){privateAccess='';try{localStorage.removeItem('cazami_c48_session');}catch{}}
async function privateRequest(action:string,fields:Record<string,unknown>={}){
 const res=await fetch('/api/rsvp-c48',{method:'POST',headers:{'Content-Type':'application/json','X-Event-Access':privateAccess},body:JSON.stringify({action,...fields}),cache:'no-store'});
 const json=await res.json();if(!res.ok||json.error){if(res.status===401&&action!=='login'){clearPrivateAccess();$('workspace').hidden=true;$('panel').hidden=true;$('gate').hidden=false;$('gateMessage').textContent='Tu sesión venció. Inicia sesión nuevamente.';}throw Error(json.error||'No se pudo acceder al evento.');}return {data:json.data,error:null};
}
let passes:Pass[]=[],active:Event|undefined,seq=0;
const create=$<HTMLFormElement>('create');
let latestPass:Pass|undefined;
let reportSnapshot:ReturnType<typeof reportData>|undefined,reportUrl:string|undefined;
function note(t:string){$('notice').textContent=t;}
function val(f:HTMLFormElement,name:string){return String(new FormData(f).get(name)||'').trim();}
function esc(x:unknown){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c));}
function status(p:Pass){return !p.active?'Cancelado':p.confirmed===null?'Sin respuesta':p.confirmed===0?'No asistirán':p.confirmed+' asistirán';}
const photoUrl=c48PhotoUrl;
function link(p:Pass){const u=new URL('/pase/'+p.token,'https://cazami-studio-access.vercel.app');if(p.folio==='C-48'){u.searchParams.set('foto',String(c48Photo(p.photo_choice)));u.searchParams.set('v','2');}return u.href;}
function updateSample(){const quince=active?.folio==='C-48';$('photoPicker').hidden=!quince;$('sampleHero').hidden=!quince;$('sampleMonogram').hidden=!quince;const mono=document.querySelector<HTMLElement>('.sample .mono');if(mono)mono.hidden=!!quince;const img=$<HTMLImageElement>('samplePhoto');const src=photoUrl(Number(val(create,'photo_choice')));if(quince&&img.getAttribute('src')!==src)img.src=src;}
function message(p:Pass){return '¡Tenemos una invitación especial para ti!\nMaryam & Manuel · Nuestra boda\n\nReservado para: '+p.guest_name+'\n'+p.capacity+' '+(p.capacity===1?'lugar reservado':'lugares reservados')+'\nSábado 18 de diciembre de 2027\nCeremonia religiosa: 5:00 p. m.\nCeremonia civil: 7:00 p. m.\nCelebración: 8:00 p. m. · Salón y quinta MARIO’S, Sabinas Hidalgo, N.L.\nVestimenta: Formal vaquero\n\nFecha límite de confirmación: '+C48_RSVP_LABEL+'\nConfirma tu asistencia en tu pase personal:\n'+link(p)+'\n\nInvitación completa:\n'+(active?.invitation_url||'https://inv-boda-mym-c48.netlify.app/');}
async function sharePass(p:Pass){if(!p.active)return;await preparePassShare({pass:p,url:link(p),message:message(p)});}
function showLatest(p:Pass){const box=document.getElementById('createdPass');if(!box)return;$('createdGuest').textContent=p.guest_name+' · '+p.capacity+' lugares';box.hidden=false;}
document.getElementById('createdPass')?.addEventListener('click',ev=>{const b=(ev.target as HTMLElement).closest<HTMLButtonElement>('[data-created]');const p=latestPass;if(!b||!p)return;void guard(async()=>{switch(b.dataset.created){case 'open':window.open(link(p),'_blank','noopener,noreferrer');break;case 'share':await sharePass(p);break;case 'later':$('createdPass').hidden=true;note('Pase guardado. Puedes compartirlo después desde Confirmaciones.');break;}})();});
async function authorize(){
 if(privateAccess){try{await privateRequest('authorize');$('gate').hidden=true;$('panel').hidden=false;return true;}catch{clearPrivateAccess();$('gateMessage').textContent='Inicia sesión con tu usuario del evento.';}}
 $('gateMessage').textContent='Inicia sesión con tu usuario del evento.';return false;
}
async function reload(){
 if(!privateAccess)return;
 const {data,error}=await privateRequest('event');
 if(error)throw error;active=data as Event|undefined;
 if(!active)note('El evento C-48 no está disponible.');
 await loadPasses();
}
async function loadPasses(quiet=false){
 if(!privateAccess)return;const ticket=++seq;
 if(!quiet){$('workspace').hidden=!active;passes=[];render();}
 if(!active)return;
 $('sampleEvent').textContent=active.event_name;
 const mono=document.querySelector<HTMLElement>('.sample .mono');if(mono)mono.textContent=active.folio==='C-48'?'M · M':'CAZAMI';updateSample();
 const rows:Pass[]=[];for(let start=0;;start+=500){const {data,error}=await privateRequest('list',{start});if(ticket!==seq)return;if(error)throw error;rows.push(...(data||[]) as Pass[]);if(!data||data.length<500)break;}
 if(ticket!==seq)return;$('lastSync').textContent='Actualizado: '+new Date().toLocaleString('es-MX');if(quiet&&JSON.stringify(rows)===JSON.stringify(passes))return;passes=rows;render();
}
function counts(){const a=passes.filter(p=>p.active);return {passes:a.length,capacity:a.reduce((n,p)=>n+p.capacity,0),confirmed:a.reduce((n,p)=>n+(p.confirmed??0),0),pending:a.filter(p=>p.confirmed===null).length};}
function render(){const c=counts();$('passesTotal').textContent=String(c.passes);$('capacityTotal').textContent=String(c.capacity);$('confirmedTotal').textContent=String(c.confirmed);$('pendingTotal').textContent=String(c.pending);$('navPending').textContent=c.pending?c.pending+' pendientes':'';
 const q=$<HTMLInputElement>('search').value.toLocaleLowerCase('es-MX').trim(),filter=$<HTMLSelectElement>('filter').value;
 const visible=passes.slice().sort((a,b)=>a.guest_name.localeCompare(b.guest_name,'es-MX')||a.pass_number-b.pass_number).filter(p=>(p.guest_name+' '+p.folio+' '+p.pass_number).toLocaleLowerCase('es-MX').includes(q)&&(filter==='all'||filter==='cancelled'&&!p.active||p.active&&(filter==='pending'&&p.confirmed===null||filter==='declined'&&p.confirmed===0||filter==='confirmed'&&(p.confirmed??0)>0)));
 $('listCount').textContent=visible.length+' de '+passes.length;
 const opened=new Set(Array.from($('list').querySelectorAll<HTMLDetailsElement>('details[open]')).map(d=>d.dataset.pass));
 $('list').innerHTML=visible.length?visible.map(p=>'<details class="pass-row" data-pass="'+esc(p.id)+'"'+(opened.has(p.id)?' open':'')+'><summary class="pass-line"><span class="guest-cell"><small>PASE '+String(p.pass_number).padStart(3,'0')+'</small><strong>'+esc(p.guest_name)+'</strong><span class="row-state">'+esc(status(p))+'</span></span><span class="ratio-cell"><small>Cupo / confirmados</small><b>'+p.capacity+'<span>/</span>'+(!p.active||p.confirmed===null?'—':p.confirmed)+'</b></span><span class="row-chevron" aria-hidden="true"></span></summary><div class="row-extra">'+(p.active?'<div class="actions"><button class="secondary" data-act="open" data-id="'+p.id+'">Ver pase</button><button data-act="share" data-id="'+p.id+'">Compartir pase</button><button class="secondary" data-act="cancel" data-id="'+p.id+'">Cancelar</button><button class="secondary design-button" data-act="design" data-id="'+p.id+'">Cambiar fotografía · '+String(c48Photo(p.photo_choice)).padStart(2,'0')+'</button></div>':'<p>Este pase está cancelado y no se incluye en los totales.</p>')+'</div></details>').join(''):'<p>No hay pases en esta lista.</p>';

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
create.addEventListener('input',()=>{$('sampleGuest').textContent=val(create,'guest')||'Invitado especial';const n=val(create,'capacity')||'0';$('sampleCapacity').textContent=n;updateSample();});
create.addEventListener('submit',async e=>{e.preventDefault();if((!privateAccess)||!active)return;const b=create.querySelector('button')!;b.disabled=true;await guard(async()=>{const n=Number(val(create,'capacity'));if(!Number.isInteger(n)||n<1||n>1000)throw Error('Cantidad inválida.');const photo=c48Photo(Number(val(create,'photo_choice')));const {data,error}=await privateRequest('create',{guest:val(create,'guest'),capacity:n,photo});if(error)throw error;latestPass=data as Pass;++seq;passes=[...passes.filter(p=>p.id!==latestPass!.id),latestPass];render();showLatest(latestPass);create.reset();create.dispatchEvent(new Event('input'));note('Pase '+data.pass_number+' guardado. Compártelo ahora o después.');await loadPasses(true);})() ;b.disabled=false;});
$('search').addEventListener('input',render);$('filter').addEventListener('change',render);
$('list').addEventListener('click',async ev=>{const b=(ev.target as HTMLElement).closest<HTMLButtonElement>('[data-act]'),p=passes.find(x=>x.id===b?.dataset.id);if(!b||!p||!p.active)return;await guard(async()=>{switch(b.dataset.act){case 'open':window.open(link(p),'_blank','noopener,noreferrer');break;case 'share':await sharePass(p);break;case 'design':if(privateAccess&&p.folio==='C-48')openDesign(p);break;case 'cancel':if((!privateAccess)||!confirm('¿Cancelar este pase? Su liga dejará de funcionar.'))return;{const {error}=await privateRequest('cancel',{id:p.id});if(error)throw error;if(latestPass?.id===p.id){latestPass=undefined;const box=document.getElementById('createdPass');if(box)box.hidden=true;}await loadPasses();note('Pase cancelado.');}break;}})();});
let designPass:Pass|undefined;
const designDialog=$<HTMLDialogElement>('designDialog'),designForm=$<HTMLFormElement>('designForm');
function openDesign(p:Pass){designPass=p;$('designGuest').textContent=p.guest_name;$('designStatus').textContent='';for(const input of designForm.querySelectorAll<HTMLInputElement>('input[name="design_photo"]'))input.checked=Number(input.value)===c48Photo(p.photo_choice);designDialog.showModal();const selected=designForm.querySelector<HTMLInputElement>('input:checked');selected?.closest('label')?.scrollIntoView({block:'nearest',inline:'nearest'});}
$('closeDesign').addEventListener('click',()=>designDialog.close());
designForm.addEventListener('submit',async e=>{e.preventDefault();if(!designPass||!privateAccess)return;const p=designPass,b=designForm.querySelector<HTMLButtonElement>('button[type="submit"]')!;b.disabled=true;$('designStatus').textContent='Guardando…';try{const photo=c48Photo(Number(val(designForm,'design_photo')));await privateRequest('photo',{id:p.id,photo});await loadPasses(true);if(latestPass?.id===p.id){latestPass=passes.find(x=>x.id===p.id);if(latestPass)showLatest(latestPass);}designDialog.close();note('Fotografía actualizada. Comparte la nueva imagen del pase.');}catch(e){$('designStatus').textContent=e instanceof Error?e.message:'No se pudo guardar la fotografía.';}finally{b.disabled=false;}});
$('preview').addEventListener('click',guard(async()=>{await loadPasses(true);preview();}));
const downloadList=guard(async()=>{await loadPasses(true);downloadPDF(reportData());});
$('pdf').addEventListener('click',downloadList);$('listPDF').addEventListener('click',downloadList);$('listRefresh').addEventListener('click',guard(async()=>{await loadPasses();note('Confirmaciones actualizadas.');}));document.addEventListener('c48-refresh',guard(()=>loadPasses(true)));
$('closeReport').addEventListener('click',()=>$<HTMLDialogElement>('report').close());
$('report').addEventListener('close',clearReport);
$('printReport').addEventListener('click',()=>{if(reportSnapshot)downloadPDF(reportSnapshot);});
bindPassShare();
let started=false;
async function startWorkspace(){ $('gate').hidden=true;$('panel').hidden=false;preloadShareCovers();await reload();if(!started){started=true;const sync=()=>{if(active&&!document.hidden&&!$('workspace').hidden)void guard(()=>loadPasses(true))();};window.addEventListener('focus',sync);window.setInterval(sync,15000);}}
const login=document.getElementById('eventLogin') as HTMLFormElement;
login?.addEventListener('submit',async e=>{e.preventDefault();const button=login.querySelector('button')!;button.disabled=true;$('gateMessage').textContent='Verificando acceso…';try{const {data}=await privateRequest('login',{username:val(login,'username'),password:val(login,'password')});if(typeof data!=='string')throw Error('Respuesta inválida.');privateAccess=data;try{localStorage.setItem('cazami_c48_session',data);}catch{}login.reset();await startWorkspace();}catch(e){$('gateMessage').textContent=e instanceof Error?e.message:'No se pudo iniciar sesión.';}finally{button.disabled=false;}});
document.getElementById('eventLogout')?.addEventListener('click',async()=>{clearPrivateAccess();active=undefined;passes=[];latestPass=undefined;++seq;location.reload();});
void guard(async()=>{if(await authorize())await startWorkspace();})();
