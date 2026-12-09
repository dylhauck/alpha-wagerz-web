import { readdir,readFile,writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
const root=path.resolve('public/data');
const index={};
async function scan(dir) {
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const file=path.join(dir,entry.name);
    if(entry.isDirectory()) await scan(file);
    else if(entry.isFile()&&entry.name.endsWith('.json')) {
      const raw=await readFile(file);
      const key=path.relative(root,file).split(path.sep).join('/');
      index[key]={bytes:raw.length,sha256:createHash('sha256').update(raw).digest('hex')};
    }
  }
}
await scan(root);
await writeFile('lib/data/bundled-data-index.json',JSON.stringify(index,null,2)+'\n');
console.log(`Indexed ${Object.keys(index).length} bundled sports files`);
