/* Node 18+. No dependencies for edits to the game script. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { Script } from 'node:vm';
const source=dirname(fileURLToPath(import.meta.url));
const read=file=>readFileSync(join(source,file),'utf8');
// The checkout works directly from disk. Recombine the same scripts and
// inline data to produce the portable, single-file edition.
const page=read('../index.html');
const scripts=Array.from(page.matchAll(/<script src="([^"]+)"><\/script>/g));
if(!scripts.length)throw Error('No runtime scripts in index.html');
const inline=name=>read('../'+name);
function merge(table,kind,separator){
 const files=scripts.map(m=>m[1]).filter(p=>p.startsWith('Runtime/'+kind+'-'));
 let text=inline(files[0]).trimEnd();
 for(const file of files.slice(1)){
  const part=inline(file).trimEnd(),lead="'use strict';\nObject.assign("+table+",{";
  if(!part.startsWith(lead)||!part.endsWith('});'))throw Error('Invalid data module '+file);
  text=text.slice(0,-2)+separator+part.slice(lead.length,-3)+'};';
 }
 return text;
}
const assets=merge('sources','sprites',',')+inline('Runtime/bindings.js')+
 merge('library3D','meshes',',')+inline('Runtime/water.js');
let renderer=inline('Runtime/renderer.js');
const wrap=(tag,code)=>{
 new Script(code,{filename:tag+'.js'});
 return '/* BEGIN MARU '+tag+' */'+code.replaceAll('</script','<\\/script')+'/* END MARU '+tag+' */';
};
let game=read('Maru-Game.js')+read('Maru-Street.js');
if(process.argv.includes('--rig')){
 const data=readFileSync(join(source,'rig.wasm'));
 new WebAssembly.Module(data);
 const pattern=/(new WebAssembly\.Module\(Uint8Array\.from\(atob\(')[a-zA-Z0-9+/=]+(')/;
 if(!pattern.test(game))throw Error('Embedded rig missing');
 game=game.replace(pattern,(_,a,b)=>a+data.toString('base64')+b);
}
if(process.argv.includes('--renderer')){
 const {build}=await import('esbuild');
 const result=await build({entryPoints:[join(source,'Maru-Renderer.js')],bundle:true,minify:true,format:'iife',globalName:'MaruRenderer',write:false});
 renderer=result.outputFiles[0].text;
}
const last=scripts.at(-1);
const html=page.slice(0,scripts[0].index)+'<script>'+wrap('RENDERER',renderer)+'</script>\n<script>\n'+assets+
 wrap('GAME',game)+'</script>'+page.slice(last.index+last[0].length);
const out=join(source,'../HITI-Local.html');
writeFileSync(out,html);
console.log(out);
