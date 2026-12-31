export const C52_PHOTOS=[{id:1,label:'Retrato cinematográfico'},{id:2,label:'Monograma en relieve'}];
export function isC52Photo(value:unknown):value is number{return typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=C52_PHOTOS.length;}
export const c52Photo=(value:unknown)=>isC52Photo(value)?value:1;
export const c52PhotoUrl=(value:unknown)=>'/c52/portada-'+c52Photo(value)+'.jpg';
