import {c50Photo,c50PhotoUrl} from '../lib/c50-photos';
type SharePass={id:string,guest_name:string,capacity:number,pass_number:number,photo_choice:number};
type ShareInput={pass:SharePass,url:string,message:string};
const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
let current:ShareInput|undefined,file:File|undefined,objectUrl:string|undefined,generation=0;
let clipboardPng:Promise<Blob>|undefined;
function canCopyImage(){return typeof ClipboardItem!=='undefined'&&typeof navigator.clipboard?.write==='function';}
const imageCache=new Map<number,Promise<HTMLImageElement>>();
function cover(choice:number){
 const n=c50Photo(choice);
 let cached=imageCache.get(n);if(cached)return cached;
 const promise=new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('No se pudo cargar la diseño del pase.'));img.src=c50PhotoUrl(n);});
 imageCache.set(n,promise);void promise.catch(()=>imageCache.delete(n));return promise;
}
export function preloadShareCovers(){void cover(1).catch(()=>{});void cover(2).catch(()=>{});}
function fit(ctx:CanvasRenderingContext2D,text:string,max:number,start:number,min:number,font:string){let size=start;do{ctx.font=size+'px '+font;if(ctx.measureText(text).width<=max||size<=min)break;size-=2;}while(size>=min);}
function wrap(ctx:CanvasRenderingContext2D,text:string,max:number){const lines:string[]=[];let line='';for(const word of text.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>max){lines.push(line);line='';}for(const char of word){if(line&&ctx.measureText(line+char).width>max){lines.push(line);line='';}line+=char;}line+=' ';}if(line.trim())lines.push(line.trim());return lines;}
async function makeImage(input:ShareInput){
 const p=input.pass,img=await cover(p.photo_choice);
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1440;const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo generar la imagen.');
 const W=1080,H=1440,mid=W/2;
 ctx.fillStyle='#f5ece0';ctx.fillRect(0,0,W,H);
 const scale=Math.max(W/img.naturalWidth,H/img.naturalHeight),iw=img.naturalWidth*scale,ih=img.naturalHeight*scale;
 ctx.drawImage(img,(W-iw)/2,(H-ih)/2,iw,ih);
 ctx.fillStyle='#fffaf0df';ctx.fillRect(116,102,W-232,H-204);
 ctx.strokeStyle='#bda579';ctx.lineWidth=2;ctx.strokeRect(100,86,W-200,H-172);ctx.strokeRect(116,102,W-232,H-204);
 ctx.textAlign='center';ctx.textBaseline='middle';
 const dark='#57432d',gold='#9d7e4b';
 ctx.fillStyle=gold;ctx.font='24px Arial';ctx.fillText('N U E S T R A   B O D A',mid,172);
 ctx.beginPath();ctx.arc(mid,299,81,0,Math.PI*2);ctx.strokeStyle=gold;ctx.stroke();
 ctx.font='italic 80px Georgia';ctx.fillText('Z & J',mid,302);
 ctx.fillStyle=dark;fit(ctx,'Zuly & Jonatan',800,76,43,'Georgia');ctx.fillText('Zuly & Jonatan',mid,438);
 ctx.fillStyle=gold;ctx.font='26px Arial';ctx.fillText('01 · 05 · 2027',mid,505);
 const line=(y:number)=>{ctx.strokeStyle='#bda579';ctx.beginPath();ctx.moveTo(260,y);ctx.lineTo(490,y);ctx.moveTo(590,y);ctx.lineTo(820,y);ctx.stroke();ctx.fillStyle=gold;ctx.font='32px Georgia';ctx.fillText('✧',mid,y);};
 line(570);ctx.fillStyle=gold;ctx.font='22px Arial';ctx.fillText('R E S E R V A D O   P A R A',mid,623);
 let nameSize=58;let names:string[]=[];do{ctx.font=nameSize+'px Georgia';names=wrap(ctx,p.guest_name,770);if(names.length<=3||nameSize<=24)break;nameSize-=2;}while(nameSize>=24);
 ctx.fillStyle=dark;const gap=Math.min(nameSize+5,138/Math.max(1,names.length));names.forEach((name,i)=>ctx.fillText(name,mid,710+(i-(names.length-1)/2)*gap));
 ctx.fillStyle=gold;ctx.font='116px Georgia';ctx.fillText(String(p.capacity),mid,861);ctx.font='24px Arial';ctx.fillText(p.capacity===1?'LUGAR RESERVADO':'LUGARES RESERVADOS',mid,941);
 line(993);ctx.fillStyle=dark;ctx.font='32px Georgia';ctx.fillText('Sábado 1 de mayo de 2027 · 7:00 p. m.',mid,1054);
 ctx.font='48px Georgia';ctx.fillText('Vintage Ámbar',mid,1122);
 ctx.font='26px Georgia';ctx.fillText('Calle Mariano Arista #919, cruz con Calzada Madero',mid,1176);
 ctx.font='23px Arial';ctx.fillText('Vestimenta semiformal · Solo adultos',mid,1230);
 ctx.fillStyle=gold;ctx.font='18px Arial';ctx.fillText('CAZAMI STUDIO  ·  C-50 / '+String(p.pass_number).padStart(3,'0'),mid,1303);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo exportar el pase.')),'image/jpeg',.92));
 const jpg=new File([blob],'pase-C50-'+String(p.pass_number).padStart(3,'0')+'.jpg',{type:'image/jpeg'});
 const png=canCopyImage()?new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo copiar la imagen.')),'image/png')):undefined;
 void png?.catch(()=>{});return {jpg,png};
}
function clear(){generation++;current=undefined;file=undefined;clipboardPng=undefined;if(objectUrl)URL.revokeObjectURL(objectUrl);objectUrl=undefined;byId<HTMLImageElement>('shareImage').removeAttribute('src');byId<HTMLAnchorElement>('saveShareImage').removeAttribute('href');}
function message(t:string){byId('shareStatus').textContent=t;}
export async function preparePassShare(input:ShareInput){
 const d=byId<HTMLDialogElement>('shareDialog');if(d.open)d.close();clear();const n=generation;current=input;
 byId('shareGuest').textContent=input.pass.guest_name+' · '+input.pass.capacity+' lugares';byId<HTMLTextAreaElement>('shareCaption').value=input.message;byId<HTMLButtonElement>('copyPassImage').disabled=true;byId('copyPassImage').hidden=!canCopyImage();byId<HTMLAnchorElement>('sharePassLink').href=input.url;byId<HTMLAnchorElement>('whatsShare').href='https://wa.me/?text='+encodeURIComponent(input.message);
 byId('shareImage').hidden=true;byId('saveShareImage').hidden=true;byId('downloadAndCopy').hidden=true;byId<HTMLButtonElement>('downloadAndCopy').disabled=true;byId<HTMLButtonElement>('nativeShare').disabled=true;byId('nativeShare').hidden=false;byId('linkOnlyShare').hidden=true;
 message('Preparando la imagen personalizada…');d.showModal();
 try{
  const {jpg,png}=await makeImage(input);if(n!==generation)return;file=jpg;clipboardPng=png;objectUrl=URL.createObjectURL(jpg);byId<HTMLButtonElement>('copyPassImage').disabled=!png;
  const preview=byId<HTMLImageElement>('shareImage');preview.src=objectUrl;preview.hidden=false;
  const download=byId<HTMLAnchorElement>('saveShareImage');download.href=objectUrl;download.download=jpg.name;download.hidden=false;byId('downloadAndCopy').hidden=false;byId<HTMLButtonElement>('downloadAndCopy').disabled=false;
  const native=byId<HTMLButtonElement>('nativeShare');
  const supported=typeof navigator.share==='function'&&(typeof navigator.canShare!=='function'||navigator.canShare({files:[jpg],text:input.message}));
  native.hidden=!supported;native.disabled=!supported;byId('linkOnlyShare').hidden=supported||typeof navigator.share!=='function';
  message(supported?'Toca Compartir imagen + mensaje y elige WhatsApp. Revisa que aparezcan la imagen, el mensaje y los enlaces antes de enviarlos.':'Usa Descargar imagen y copiar mensaje; adjunta el JPG en WhatsApp y pega la descripción. También puedes compartir solo el enlace con su vista previa.');
 }catch(e){if(n!==generation)return;message(e instanceof Error?e.message:'No se pudo preparar la imagen.');byId('nativeShare').hidden=true;byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}
}
export function bindPassShare(){
 const d=byId<HTMLDialogElement>('shareDialog');
 byId('copyPassImage').addEventListener('click',async()=>{if(!file||!clipboardPng)return;try{await navigator.clipboard.write([new ClipboardItem({'image/png':clipboardPng})]);message('Imagen copiada. Pégala en el chat de WhatsApp con Ctrl + V; después copia y pega el mensaje en la descripción de la foto.');}catch{message('El navegador no permitió copiar la imagen. Descarga el JPG y adjúntalo al chat; luego pega el mensaje como descripción.');}});
 byId('copyPassMessage').addEventListener('click',async()=>{if(!current)return;try{await navigator.clipboard.writeText(current.message);message('Mensaje y enlace copiados. Pégalos en la descripción de la imagen.');}catch{const caption=byId<HTMLTextAreaElement>('shareCaption');caption.focus();caption.select();message('Mensaje seleccionado. Cópialo y pégalo en la descripción de la imagen.');}});
 byId('downloadAndCopy').addEventListener('click',async()=>{if(!current||!file)return;const caption=byId<HTMLTextAreaElement>('shareCaption');let copying:Promise<void>|undefined;try{copying=navigator.clipboard?.writeText(current.message);}catch{}byId<HTMLAnchorElement>('saveShareImage').click();try{if(!copying)throw Error();await copying;message('Imagen descargada y mensaje copiado. Abre WhatsApp, adjunta el JPG y pega el mensaje en la descripción.');}catch{caption.focus();caption.select();message('Imagen descargada. Copia el mensaje seleccionado y pégalo como descripción al adjuntar la imagen en WhatsApp.');}});
 byId('closeShare').addEventListener('click',()=>d.close());d.addEventListener('close',()=>{if(!d.open)clear();});
 byId('nativeShare').addEventListener('click',async()=>{if(!file||!current)return;const data={files:[file],text:current.message};try{await navigator.share(data);message('Se abrió el menú para compartir la imagen. Selecciona WhatsApp y revisa que el enlace también aparezca en la descripción antes de enviar.');}catch(e){if((e as Error).name!=='AbortError'){message('No se pudo adjuntar la imagen desde este navegador. Copia o descarga el JPG y adjúntalo en WhatsApp, con el mensaje como descripción.');byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}}});
 byId('linkOnlyShare').addEventListener('click',async()=>{if(!current||!navigator.share)return;try{await navigator.share({title:'Zuly & Jonatan · Pase digital',text:current.message});}catch(e){if((e as Error).name!=='AbortError')message('No se pudo abrir el menú de compartir.');}});
}
