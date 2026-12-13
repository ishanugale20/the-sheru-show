import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';
const root=new URL('../',import.meta.url).pathname;let n=0;
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(p.endsWith('.js')){execFileSync(process.execPath,['--check',p]);n++;}}}walk(root+'dist/src');
const html=fs.readFileSync(root+'dist/index.html','utf8');for(const m of html.matchAll(/(?:src|href)="\.\/([^"#]+)"/g))if(!fs.existsSync(root+'dist/'+m[1]))throw Error('Missing HTML asset '+m[1]);
const manifest=JSON.parse(fs.readFileSync(root+'.openai/hosting.json'));if(manifest.project_id!=='appgprj_6b1de00c3ef88191baf9c01577005fef')throw Error('Wrong deployment target');if(manifest.static.directory!=='dist')throw Error('Wrong static directory');
console.log(`Checked ${n} JavaScript modules, HTML assets and isolated deployment manifest.`);
