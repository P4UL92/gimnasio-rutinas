const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const dom=new JSDOM('<!doctype html><html data-theme="light" data-palette="green"><head></head><body></body></html>');
const d=dom.window.document;
const style=d.createElement('style');style.textContent=fs.readFileSync(path.join(root,'interface.css'),'utf8');d.head.append(style);
const properties=['--ui-bg','--ui-soft','--ui-ink','--ui-muted','--ui-line','--ui-shadow','--ui-accent','--ui-accent-ink','--ui-active','--ui-hero-muted','--accent-emerald'];
const colors=()=>Object.fromEntries(properties.map(name=>[name,dom.window.getComputedStyle(d.documentElement).getPropertyValue(name).trim()]));
const green=colors();
for(const palette of ['blue','purple','coral']){
 d.documentElement.dataset.palette=palette;
 const light=colors();
 for(const name of properties){assert.ok(light[name],`${palette}: falta ${name}`);assert.notEqual(light[name],green[name],`${palette}: ${name} no debe heredar el tono verde del modo día`);}
 d.documentElement.dataset.theme='dark';
 assert.notEqual(colors()['--ui-bg'],light['--ui-bg']);
 d.documentElement.dataset.theme='light';
 assert.deepEqual(colors(),light,`${palette}: volver del modo noche debe restaurar todos los tonos de la paleta`);
}
d.documentElement.dataset.palette='green';assert.deepEqual(colors(),green,'Volver a verde debe restaurar su paleta completa');
dom.window.close();
console.log('PASS: fondos, superficies, textos, bordes, sombras y acentos propios por paleta, sin herencia verde en modo día.');
