import {readFileSync as read,writeFileSync,mkdirSync} from 'node:fs';
const base=new URL('../game/',import.meta.url);
const source=f=>read(new URL(f,base),'utf8');
const sprites=Object.fromEntries(['square','workshop','rig','hands','guardians','echoes'].map(k=>[k,'data:image/png;base64,'+read(new URL('art/'+k+'.png',base)).toString('base64')]));
const page=source('index.html').replace('<link rel="stylesheet" href="play.css">',()=>'<style>'+source('play.css')+'</style>')
 .replace(/<script src="([\w.]+)"><\/script>/g,(_,f)=>'<script>'+source(f).replace("'art/'+name+'.png'",()=> '('+JSON.stringify(sprites)+')[name]')+'</script>');
if((page.match(/data:image\/png;base64,/g)||[]).length!==6||page.includes('<script src='))throw Error('Incomplete game package');
mkdirSync(new URL('../dist/',base),{recursive:true});
writeFileSync(new URL('../dist/HITI-Maru.html',base),page);
