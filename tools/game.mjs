import {readFileSync as read,writeFileSync,mkdirSync} from 'node:fs';
const base=new URL('../game/',import.meta.url);
const source=f=>read(new URL(f,base),'utf8');
const files=['maru','workshop','attire','hands','guardians','echoes','cast','fauna','valley'];
const sprites=Object.fromEntries(files.map(k=>{
 const ext=['maru','cast','fauna','attire','valley'].includes(k)?'webp':'png';
 return [k,'data:image/'+ext+';base64,'+read(new URL('art/'+k+'.'+ext,base)).toString('base64')];
}));
const page=source('index.html').replace('<link rel="stylesheet" href="play.css">',()=>'<style>'+source('play.css')+'</style>')
 .replace(/<script src="([\w.]+)"><\/script>/g,(_,f)=>'<script>'+source(f).replace("'art/'+name+(['maru','cast','fauna','attire','valley'].includes(name)?'.webp':'.png')",()=> '('+JSON.stringify(sprites)+')[name]')+'</script>');
if((page.match(/data:image\/(?:png|webp);base64,/g)||[]).length!==files.length||page.includes('<script src='))throw Error('Incomplete game package');
mkdirSync(new URL('../dist/',base),{recursive:true});
writeFileSync(new URL('../dist/HITI-Maru.html',base),page);
