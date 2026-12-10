const data=require('../legal-content.js');
const pending=[];
if(data.status!=='published')pending.push('Documentos en borrador; falta revisión y aprobación del titular.');
for(const key of ['name','address','email'])if(!data.provider[key]?.trim())pending.push('Falta identificar al responsable: '+key+'.');
pending.push('Revisar mercados habilitados, bases jurídicas/consentimientos, atención de derechos y reclamos, aviso de IA y canal de reporte antes de publicar.');
console.log(JSON.stringify({ready:false,version:data.version,pending},null,2));
// This check must never certify production merely because placeholders were filled.
if(process.argv.includes('--production'))process.exitCode=1;
