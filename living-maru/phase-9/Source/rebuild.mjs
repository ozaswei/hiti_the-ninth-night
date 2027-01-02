// Rebuild the offline game without duplicating the shared runtime in git.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {Script} from 'node:vm';
const root = new URL('../',import.meta.url);
const source = file => readFileSync(new URL(file,root),'utf8');
const page = source('index.html').replace(/<script src="([^"]+)"><\/script>/g,(_,path)=>{
  const code = source(path);
  new Script(code,{filename:path});
  return '<script>\n'+code.replaceAll('</script','<\\/script')+'\n</script>';
});
if(page.includes('<script src='))throw Error('Unresolved runtime script');
const output = new URL('../../dist/HITI-Living-Maru-Phase9.5.html',root);
mkdirSync(new URL('.',output),{recursive:true});
writeFileSync(output,page);
console.log(output.pathname);
