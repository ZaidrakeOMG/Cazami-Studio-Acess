import {c38Photo} from './c38-photo';
type SharePass={id:string,guest_name:string,capacity:number,pass_number:number,photo_choice:1|2};
type ShareInput={pass:SharePass,url:string,message:string};
const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
let current:ShareInput|undefined,file:File|undefined,objectUrl:string|undefined,generation=0;
export function preloadShareCovers(){}
function fit(ctx:CanvasRenderingContext2D,text:string,max:number,start:number,min:number,font:string){let size=start;do{ctx.font=size+'px '+font;if(ctx.measureText(text).width<=max||size<=min)break;size-=2;}while(size>=min);}
function wrap(ctx:CanvasRenderingContext2D,text:string,max:number){const lines:string[]=[];let line='';for(const char of text){if(line&&ctx.measureText(line+char).width>max){lines.push(line.trim());line='';}line+=char;}if(line.trim())lines.push(line.trim());return lines;}
async function makeImage(input:ShareInput){
 const p=input.pass,canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1500;const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo generar la imagen.');
 const W=1080,H=1500;const paper=ctx.createLinearGradient(0,0,W,H);paper.addColorStop(0,'#fcfcfb');paper.addColorStop(1,'#e7e7e5');ctx.fillStyle=paper;ctx.fillRect(0,0,W,H);ctx.fillStyle='#171717';ctx.textAlign='center';ctx.textBaseline='middle';
 const line=(y:number,w=3)=>{ctx.fillRect(65,y,950,w)};
 ctx.strokeStyle='#171717';ctx.lineWidth=3;ctx.strokeRect(27,27,1026,1446);ctx.strokeRect(38,38,1004,1424);
 ctx.font='22px Arial';ctx.fillText('EDICIÓN EXTRAORDINARIA  /  VOL. I  /  PASE '+String(p.pass_number).padStart(3,'0'),540,83);line(112,2);
 fit(ctx,'The Wedding Times',950,88,60,'Georgia');ctx.fillText('The Wedding Times',540,184);line(250,5);line(259,1);
 ctx.font='23px Arial';ctx.fillText('TORREÓN, COAHUILA  ·  SÁBADO, 13 DE MARZO DE 2027',540,295);line(325,2);
 ctx.font='bold 60px Georgia';ctx.fillText('¡NOS CASAMOS!',540,375);
 ctx.font='italic 82px Georgia';ctx.fillText('Teresa & Carlos',540,460);line(515,3);
 const photo=new Image();photo.src=c38Photo;await photo.decode();
 ctx.drawImage(photo,65,540,365,400);ctx.strokeRect(65,540,365,400);
 ctx.fillRect(451,540,2,400);ctx.textAlign='left';
 ctx.font='bold 25px Arial';ctx.fillText('LA NOTICIA DEL AÑO',477,564);
 ctx.font='italic 33px Georgia';wrap(ctx,'“Lo que Dios unió en amor, hoy lo convertimos en una promesa para toda la vida.”',525).forEach((n,i)=>ctx.fillText(n,477,617+i*40));
 ctx.font='bold 36px Georgia';ctx.fillText('Itinerario',477,786);ctx.font='27px Georgia';ctx.fillText('18:00 hrs. · Ceremonia',477,835);ctx.fillText('20:00 hrs. · Recepción',477,880);
 ctx.textAlign='center';ctx.font='bold 19px Arial';ctx.fillText('EL COMIENZO DE NUESTRA HISTORIA',247,960);
 line(985,4);ctx.font='bold 29px Georgia';ctx.fillText('13 DE MARZO DE 2027 · TORREÓN, COAHUILA',540,1019);line(1050,2);
 ctx.font='21px Arial';ctx.fillText('RESERVADO PARA · PASE PERSONAL',540,1086);
 fit(ctx,p.guest_name,920,52,29,'Georgia');const names=wrap(ctx,p.guest_name,920).slice(0,4);names.forEach((n,i)=>ctx.fillText(n,540,1150+(i-(names.length-1)/2)*33));
 ctx.font='bold 94px Georgia';ctx.fillText(String(p.capacity),540,1255);ctx.font='22px Arial';ctx.fillText(p.capacity===1?'LUGAR RESERVADO':'LUGARES RESERVADOS',540,1320);
 line(1350,3);ctx.font='bold 22px Georgia';ctx.fillText('CONFIRMA HASTA EL 23 DIC. 2026 · CAMBIOS HASTA EL 30 DIC. 2026',540,1376);ctx.font='20px Arial';ctx.fillText('VESTIMENTA FORMAL · ALL BLACK',540,1402);
 ctx.font='20px Arial';ctx.fillText('CAZAMI STUDIO  ·  C-38  ·  871 797 7576',540,1435);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo exportar el pase.')),'image/png'));
 return new File([blob],'pase-C38-'+String(p.pass_number).padStart(3,'0')+'.png',{type:'image/png'});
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
 byId('nativeShare').addEventListener('click',async()=>{if(!file||!current)return;const data={files:[file],title:'Teresa y Carlos · Pase digital',text:current.message};try{await navigator.share(data);message('El pase se entregó al menú de compartir. Completa el envío en la aplicación seleccionada.');}catch(e){if((e as Error).name!=='AbortError'){message('No se pudo adjuntar la imagen desde este navegador. Puedes descargarla y enviarla manualmente.');byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}}});
 byId('linkOnlyShare').addEventListener('click',async()=>{if(!current||!navigator.share)return;try{await navigator.share({title:'Teresa y Carlos · Pase digital',text:current.message});}catch(e){if((e as Error).name!=='AbortError')message('No se pudo abrir el menú de compartir.');}});
}
