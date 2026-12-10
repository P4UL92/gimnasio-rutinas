const fs=require('node:fs');
const path=require('node:path');
const data=require('../legal-content.js');
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const [kind,file] of [['terms','terms.html'],['privacy','privacy.html']]){
 const d=data[kind];const html=`<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escape(d.title)} · Rendo Fit</title><style>body{font:1rem/1.7 system-ui,sans-serif;max-width:760px;margin:auto;padding:24px;color:#202a24;background:#f7f8f4}nav{display:flex;gap:20px;flex-wrap:wrap}a{color:inherit}h1,h2{line-height:1.25}h2{font-size:1.2rem;margin-top:2rem}.draft{padding:16px;border:2px solid currentColor;border-radius:12px}p{overflow-wrap:anywhere}@media(prefers-color-scheme:dark){body{background:#141b17;color:#edf4ed}}</style></head><body><nav><a href="index.html">Rendo Fit</a><a href="terms.html">Términos</a><a href="privacy.html">Privacidad</a></nav><main><h1>${escape(d.title)}</h1><p class="draft">${escape(data.warning)}</p><p>Versión ${escape(data.version)} · ${escape(data.territory)}</p>${d.sections.map(([h,p])=>`<section><h2>${escape(h)}</h2><p>${escape(p)}</p></section>`).join('')}</main></body></html>
`;fs.writeFileSync(path.join(__dirname,'..',file),html);
}
console.log('Páginas legales generadas: términos y privacidad, estado '+data.status+'.');
