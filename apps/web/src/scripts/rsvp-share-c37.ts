type SharePass={id:string,guest_name:string,capacity:number,pass_number:number,photo_choice:1|2};
type ShareInput={pass:SharePass,url:string,message:string};
const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
let current:ShareInput|undefined,file:File|undefined,objectUrl:string|undefined,generation=0;
const imageCache=new Map<number,Promise<HTMLImageElement>>();
function cover(choice:number){
 const n=choice===2?2:1;
 let cached=imageCache.get(n);if(cached)return cached;
 const promise=new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('No se pudo cargar la fotografía del pase.'));img.src='/api/c37-photo?foto='+n+'';});
 imageCache.set(n,promise);void promise.catch(()=>imageCache.delete(n));return promise;
}
export function preloadShareCovers(){void cover(1).catch(()=>{});void cover(2).catch(()=>{});}
function fit(ctx:CanvasRenderingContext2D,text:string,max:number,start:number,min:number,font:string){let size=start;do{ctx.font=size+'px '+font;if(ctx.measureText(text).width<=max||size<=min)break;size-=2;}while(size>=min);}
function wrap(ctx:CanvasRenderingContext2D,text:string,max:number){const lines:string[]=[];let line='';for(const word of text.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>max){lines.push(line);line='';}for(const char of word){if(line&&ctx.measureText(line+char).width>max){lines.push(line);line='';}line+=char;}line+=' ';}if(line.trim())lines.push(line.trim());return lines;}
async function makeImage(input:ShareInput){
 const p=input.pass,img=await cover(p.photo_choice);
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1600;const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo generar la imagen.');
 const W=1080,H=1600;ctx.fillStyle='#fbf6ea';ctx.fillRect(0,0,W,H);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#183f69';ctx.font='24px Arial';ctx.fillText('YAMILLE LIMAS VILLEGAS   ·   PASE '+String(p.pass_number).padStart(3,'0'),540,38);
 const y=76,h=850,scale=Math.max(W/img.naturalWidth,h/img.naturalHeight),sw=W/scale,sh=h/scale,sy=Math.max(0,Math.min(img.naturalHeight-sh,(img.naturalHeight-sh)*(p.photo_choice===2?.43:.33)));
 ctx.drawImage(img,(img.naturalWidth-sw)/2,sy,sw,sh,0,y,W,h);
 const shade=ctx.createLinearGradient(0,400,0,926);shade.addColorStop(0,'rgba(31,25,16,0)');shade.addColorStop(1,'rgba(31,25,16,.85)');ctx.fillStyle=shade;ctx.fillRect(0,y,W,h);
 ctx.strokeStyle='rgba(255,249,237,.8)';ctx.lineWidth=2;ctx.strokeRect(24,y+24,W-48,h-48);
 ctx.fillStyle='#fff2d5';ctx.font='24px Arial';ctx.fillText('MIS XV AÑOS · 27 / III / 2027',540,734);
 fit(ctx,'Yamille Limas Villegas',950,78,36,'Georgia');ctx.fillStyle='#fff9ed';ctx.fillText('Yamille Limas Villegas',540,808);ctx.font='27px Georgia';ctx.fillText('Una noche que guardaré para siempre.',540,875);
 ctx.strokeStyle='#bda77d';ctx.lineWidth=2;ctx.strokeRect(28,950,1024,620);ctx.strokeRect(40,962,1000,596);
 ctx.fillStyle='#183f69';ctx.font='25px Arial';ctx.fillText('RESERVADO PARA',540,1007);
 fit(ctx,p.guest_name,900,58,34,'Georgia');const names=wrap(ctx,p.guest_name,900).slice(0,4);const gap=44;names.forEach((name,i)=>ctx.fillText(name,540,1060+(i-(names.length-1)/2)*gap));
 ctx.strokeStyle='#d8c8a9';ctx.beginPath();ctx.moveTo(230,1150);ctx.lineTo(850,1150);ctx.stroke();
 ctx.fillStyle='#183f69';ctx.font='104px Georgia';ctx.fillText(String(p.capacity),540,1220);ctx.font='24px Arial';ctx.fillText(p.capacity===1?'LUGAR RESERVADO':'LUGARES RESERVADOS',540,1285);
 ctx.fillStyle='#183f69';ctx.font='30px Georgia';ctx.fillText('Sábado 27 de marzo de 2027',540,1354);ctx.font='28px Georgia';ctx.fillText('7th St Event Center · Kansas City, KS',540,1399);
 ctx.font='22px Arial';ctx.fillText('CONFIRMA TU ASISTENCIA EN TU PASE DIGITAL',540,1467);
 ctx.fillStyle='#183f69';ctx.font='19px Arial';ctx.fillText('CAZAMI STUDIO · C-37',540,1528);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo exportar el pase.')),'image/jpeg',.92));
 return new File([blob],'pase-C37-'+String(p.pass_number).padStart(3,'0')+'.jpg',{type:'image/jpeg'});
}
function clear(){generation++;current=undefined;file=undefined;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=undefined;byId<HTMLImageElement>('shareImage').removeAttribute('src');byId<HTMLAnchorElement>('saveShareImage').removeAttribute('href');}
function message(t:string){byId('shareStatus').textContent=t;}
export async function preparePassShare(input:ShareInput){
 const d=byId<HTMLDialogElement>('shareDialog');if(d.open)d.close();clear();const n=generation;current=input;
 byId('shareGuest').textContent=input.pass.guest_name+' · '+input.pass.capacity+' lugares';byId<HTMLAnchorElement>('sharePassLink').href=input.url;byId<HTMLAnchorElement>('whatsShare').href='https://wa.me/?text='+encodeURIComponent(input.message);
 byId('shareImage').hidden=true;byId('saveShareImage').hidden=true;byId<HTMLButtonElement>('nativeShare').disabled=true;byId('nativeShare').hidden=false;byId('linkOnlyShare').hidden=true;
 message('Preparando la imagen personalizada…');d.showModal();
 try{
  const jpg=await makeImage(input);if(n!==generation)return;file=jpg;objectUrl=URL.createObjectURL(jpg);
  const preview=byId<HTMLImageElement>('shareImage');preview.src=objectUrl;preview.hidden=false;
  const download=byId<HTMLAnchorElement>('saveShareImage');download.href=objectUrl;download.download=jpg.name;download.hidden=false;
  const native=byId<HTMLButtonElement>('nativeShare');
  const supported=typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[jpg]});
  native.hidden=!supported;native.disabled=!supported;byId('linkOnlyShare').hidden=supported||typeof navigator.share!=='function';
  message(supported?'Elige una aplicación para enviar la imagen y el enlace.':'Tu navegador no permite adjuntar archivos al menú de compartir. Descarga la imagen y adjúntala en tu aplicación; comparte el enlace por separado.');
 }catch(e){if(n!==generation)return;message(e instanceof Error?e.message:'No se pudo preparar la imagen.');byId('nativeShare').hidden=true;byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}
}
export function bindPassShare(){
 const d=byId<HTMLDialogElement>('shareDialog');byId('closeShare').addEventListener('click',()=>d.close());d.addEventListener('close',()=>{if(!d.open)clear();});
 byId('nativeShare').addEventListener('click',async()=>{if(!file||!current)return;const data={files:[file],title:'Yamille Limas Villegas · Pase digital',text:current.message};try{await navigator.share(data);message('El pase se entregó al menú de compartir. Completa el envío en la aplicación seleccionada.');}catch(e){if((e as Error).name!=='AbortError'){message('No se pudo adjuntar la imagen desde este navegador. Puedes descargarla y enviarla manualmente.');byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}}});
 byId('linkOnlyShare').addEventListener('click',async()=>{if(!current||!navigator.share)return;try{await navigator.share({title:'Yamille Limas Villegas · Pase digital',text:current.message});}catch(e){if((e as Error).name!=='AbortError')message('No se pudo abrir el menú de compartir.');}});
}
