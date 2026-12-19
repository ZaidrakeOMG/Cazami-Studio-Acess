type SharePass={id:string,guest_name:string,capacity:number,pass_number:number,photo_choice:1|2};
type ShareInput={pass:SharePass,url:string,message:string};
const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
let current:ShareInput|undefined,file:File|undefined,objectUrl:string|undefined,generation=0;
const imageCache=new Map<number,Promise<HTMLImageElement>>();
function cover(choice:number){
 const n=choice===2?2:1;
 let cached=imageCache.get(n);if(cached)return cached;
 const promise=new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('No se pudo cargar la fotografía del pase.'));img.src='/api/c44-photo?foto='+n+'&v=3';});
 imageCache.set(n,promise);void promise.catch(()=>imageCache.delete(n));return promise;
}
export function preloadShareCovers(){void cover(1).catch(()=>{});void cover(2).catch(()=>{});}
function fit(ctx:CanvasRenderingContext2D,text:string,max:number,start:number,min:number,font:string){let size=start;do{ctx.font=size+'px '+font;if(ctx.measureText(text).width<=max||size<=min)break;size-=2;}while(size>=min);}
function wrap(ctx:CanvasRenderingContext2D,text:string,max:number){const lines:string[]=[];let line='';for(const word of text.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>max){lines.push(line);line='';}for(const char of word){if(line&&ctx.measureText(line+char).width>max){lines.push(line);line='';}line+=char;}line+=' ';}if(line.trim())lines.push(line.trim());return lines;}
async function makeImage(input:ShareInput){
 const p=input.pass,img=await cover(p.capacity===2?2:1);
 const portrait=img.naturalHeight>img.naturalWidth*1.4;
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=portrait?1920:1440;const ctx=canvas.getContext('2d');if(!ctx)throw Error('No se pudo generar la imagen.');
 if(portrait){
  const W=canvas.width,H=canvas.height,one=p.capacity!==2,mid=one?775:445,max=one?505:650;
  ctx.drawImage(img,0,0,W,H);
  const panelX=mid-max/2-12,panelY=one?82:120,panelH=one?720:980;
  ctx.fillStyle=one?'#ffffffe6':'#f6fcffdc';ctx.fillRect(panelX,panelY,max+24,panelH);
  ctx.textAlign='center';ctx.textBaseline='middle';
  const draw=(t:string,y:number,size:number,font='Georgia',color='#173b51')=>{ctx.fillStyle=color;fit(ctx,t,max,size,15,font);ctx.fillText(t,mid,y,max);};
  draw('MIS XV AÑOS',panelY+42,27,'Arial','#205e78');
  draw('Lizeth',panelY+124,90);
  draw('16 · ENERO · 2027',panelY+191,29,'Arial','#205e78');
  draw('RESERVADO PARA',panelY+253,22,'Arial','#205e78');
  let nameSize=46,lines:string[]=[];do{ctx.font=nameSize+'px Georgia';lines=wrap(ctx,p.guest_name,max);if(lines.length<=3||nameSize<=20)break;nameSize-=2;}while(nameSize>=20);
  ctx.fillStyle='#173b51';lines.forEach((line,i)=>ctx.fillText(line,mid,panelY+324+(i-(lines.length-1)/2)*(nameSize+2),max));
  draw(String(p.capacity),panelY+440,100,'Georgia','#205e78');
  draw(p.capacity===1?'LUGAR RESERVADO':'LUGARES RESERVADOS',panelY+505,25,'Arial','#205e78');
  draw('Jardín Los Arcos · 6:30 p. m.',panelY+559,27);
  draw('Fecha límite de confirmación',panelY+607,25,'Arial','#205e78');
  draw('5 de enero de 2027',panelY+641,30);
  draw('CAZAMI STUDIO · C-44 / '+String(p.pass_number).padStart(3,'0'),panelY+687,18,'Arial','#205e78');
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo exportar el pase.')),'image/jpeg',.94));
  return new File([blob],'pase-C44-'+String(p.pass_number).padStart(3,'0')+'.jpg',{type:'image/jpeg'});
 }
 const W=1080,H=1440,mid=W/2,wine='#205e78',ink='#173b51',gold='#b79b65',blush=p.capacity===2;
 const paper=ctx.createRadialGradient(mid,650,100,mid,650,900);paper.addColorStop(0,'#fffdf8');paper.addColorStop(1,blush?'#c9e5eb':'#e2f2f5');ctx.fillStyle=paper;ctx.fillRect(0,0,W,H);
 const flower=(x:number,y:number,size:number,rotation:number)=>{const ratio=Math.min(size/img.naturalWidth,size/img.naturalHeight),w=img.naturalWidth*ratio,h=img.naturalHeight*ratio;ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.globalAlpha=.8;ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();};
 flower(125,130,340,0);flower(955,1310,340,Math.PI);
 ctx.strokeStyle=gold;ctx.lineWidth=2.5;ctx.strokeRect(33,33,W-66,H-66);ctx.lineWidth=1;ctx.strokeRect(46,46,W-92,H-92);
 ctx.textAlign='center';ctx.textBaseline='middle';
 const line=(y:number,half:number)=>{ctx.strokeStyle=gold;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(mid-half,y);ctx.lineTo(mid-17,y);ctx.moveTo(mid+17,y);ctx.lineTo(mid+half,y);ctx.stroke();ctx.fillStyle=gold;ctx.font='27px Georgia';ctx.fillText('✧',mid,y);};
 ctx.fillStyle=wine;ctx.font='23px Arial';ctx.fillText('U N A   I N V I T A C I Ó N   E S P E C I A L',mid,115);
 ctx.fillStyle=gold;ctx.font='112px Georgia';ctx.fillText('XV',mid,245);
 ctx.fillStyle=ink;ctx.font='94px Georgia';ctx.fillText('Lizeth',mid,408);ctx.fillStyle=wine;ctx.font='italic 42px Georgia';ctx.fillText('Mis XV años',mid,485);
 ctx.fillStyle=wine;ctx.font='24px Arial';ctx.fillText('1 6   ·   E N E R O   ·   2 0 2 7',mid,548);line(605,250);
 ctx.fillStyle=wine;ctx.font='22px Arial';ctx.fillText('R E S E R V A D O   P A R A',mid,662);
 let nameSize=58;let names:string[]=[];do{ctx.font=nameSize+'px Georgia';names=wrap(ctx,p.guest_name,858);if(names.length<=3||nameSize<=30)break;nameSize-=2;}while(nameSize>=30);
 ctx.fillStyle=ink;const gap=Math.min(nameSize+4,150/Math.max(1,names.length));names.forEach((name,i)=>ctx.fillText(name.trim(),mid,749+(i-(names.length-1)/2)*gap));
 ctx.strokeStyle='#accfd9';ctx.lineWidth=1.5;ctx.strokeRect(156,852,768,203);
 ctx.fillStyle=wine;ctx.font='104px Georgia';ctx.fillText(String(p.capacity),mid,931);ctx.font='22px Arial';ctx.fillText(p.capacity===1?'LUGAR RESERVADO':'LUGARES RESERVADOS',mid,1014);
 ctx.fillStyle=ink;ctx.font='32px Georgia';ctx.fillText('Sábado 16 de enero de 2027',mid,1113);ctx.font='29px Georgia';ctx.fillText('Jardín Los Arcos · 6:30 p. m.',mid,1158);
 ctx.fillStyle=wine;ctx.font='italic 30px Georgia';ctx.fillText('¡Me encantará celebrar contigo!',mid,1222);
 ctx.font='19px Arial';ctx.fillText('CONFIRMA TU ASISTENCIA ANTES DEL 6 DE ENERO',mid,1272);ctx.fillText('FECHA LÍMITE: 5 DE ENERO DE 2027',mid,1304);
 ctx.fillStyle=wine;ctx.font='18px Arial';ctx.fillText('CAZAMI STUDIO  ·  C-44  /  '+String(p.pass_number).padStart(3,'0'),mid,1370);
 const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('No se pudo exportar el pase.')),'image/jpeg',.92));
 return new File([blob],'pase-C44-'+String(p.pass_number).padStart(3,'0')+'.jpg',{type:'image/jpeg'});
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
 byId('nativeShare').addEventListener('click',async()=>{if(!file||!current)return;const data={files:[file],title:'Lizeth · Mis XV años · Pase digital',text:current.message};try{await navigator.share(data);message('El pase se entregó al menú de compartir. Completa el envío en la aplicación seleccionada.');}catch(e){if((e as Error).name!=='AbortError'){message('No se pudo adjuntar la imagen desde este navegador. Puedes descargarla y enviarla manualmente.');byId('linkOnlyShare').hidden=typeof navigator.share!=='function';}}});
 byId('linkOnlyShare').addEventListener('click',async()=>{if(!current||!navigator.share)return;try{await navigator.share({title:'Lizeth · Mis XV años · Pase digital',text:current.message});}catch(e){if((e as Error).name!=='AbortError')message('No se pudo abrir el menú de compartir.');}});
}
