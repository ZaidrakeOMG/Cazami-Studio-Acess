import type {APIRoute} from 'astro';
export const prerender=false;
const designs=import.meta.glob('../../assets/c44/pase-*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export const GET:APIRoute=({url})=>{
 const n=url.searchParams.get('foto')==='2'?2:1;
 const artwork=designs['../../assets/c44/pase-'+n+'.webp'];
 if(artwork)return Response.redirect(new URL(artwork,url),302);
 const c=n===2?'#71b4c2':'#367a9d';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><defs><linearGradient id="s" x2="1" y2="1"><stop stop-color="#d7f1f1"/><stop offset="1" stop-color="'+c+'"/></linearGradient></defs><g fill="none" stroke="'+c+'" stroke-width="4" opacity=".8"><path d="M15 80Q85 20 155 80T295 80"/><path d="M5 99Q75 39 145 99T285 99"/><circle cx="280" cy="42" r="9"/><circle cx="310" cy="110" r="15"/><circle cx="40" cy="150" r="8"/></g><g transform="translate(110 155)"><path d="M70 140C35 110 0 65 8 37Q18 9 45 25Q53 0 75 7Q98-3 109 22Q138 9 149 40C160 75 118 117 82 140Z" fill="url(#s)" stroke="#b79b65" stroke-width="3"/><g fill="none" stroke="#f5ffff" stroke-width="3"><path d="M76 133L25 42M76 133L51 26M76 133L75 12M76 133L105 26M76 133L136 44"/></g></g><path d="M20 310Q90 267 160 310T300 310" fill="none" stroke="'+c+'" stroke-width="6"/><g fill="#d5bd85"><path d="M285 165l5 16 17 1-13 10 4 16-13-10-14 10 5-16-14-10 17-1z"/><circle cx="58" cy="246" r="4"/><circle cx="305" cy="250" r="4"/></g></svg>';
 return new Response(svg,{headers:{'Content-Type':'image/svg+xml','Cache-Control':'public, max-age=86400','X-Content-Type-Options':'nosniff'}});
};