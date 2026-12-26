import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {browserRun,ready,frames,shot} from './play.mjs';
fs.mkdirSync('check/独立运行',{recursive:true});
const standalone='check/独立运行/锦城日记.html';
fs.copyFileSync('index.html',standalone);
const entry=pathToFileURL(process.cwd()+'/'+standalone).href;
await browserRun({viewport:{width:1536,height:864},offline:true},async p=>{
 const requested=[];
 p.on('request',req=>{if(!/^(data|blob):/.test(req.url()))requested.push(req.url())});
 await p.goto(entry);
 await ready(p);
 assert.equal(await p.evaluate(()=>window.sim===undefined),true);
 await frames(p,6);await shot(p,'锦城街景');
 await p.keyboard.press('m');
 await p.locator('[data-id="campus"]').click();await p.locator('#travel').click();
 await p.keyboard.press('e');await p.keyboard.press('e');await p.keyboard.press('1');await p.keyboard.press('1');
 assert.match(await p.locator('#dialogTitle').textContent(),/准考证/);
 await p.keyboard.press('1');await p.keyboard.press('m');await p.locator('#travel').click();
 await p.keyboard.press('e');await p.keyboard.press('e');await p.keyboard.press('1');await p.keyboard.press('1');
 assert.match(await p.locator('#dialogTitle').innerText(),/考研初试/);
 await p.waitForTimeout(330);await shot(p,'考研初试');
 await p.keyboard.press('1');await p.keyboard.press('3');await p.keyboard.press('3');
 assert.match(await p.locator('#dialogTitle').innerText(),/^通过/);
 await p.keyboard.press('1');await p.keyboard.press('m');await p.locator('#travel').click();
 await p.keyboard.press('e');await p.keyboard.press('e');
 assert.match(await p.locator('#dialogTitle').innerText(),/复试/);
 await p.keyboard.press('1');await p.keyboard.press('1');await p.keyboard.press('3');await p.keyboard.press('3');
 assert.match(await p.locator('#dialogTitle').innerText(),/^通过/);
 await p.keyboard.press('1');await p.keyboard.press('1');
 assert.match(await p.locator('#dialogTitle').innerText(),/研究生/);
 await p.keyboard.press('Escape');await p.reload();await ready(p);
 assert.match(await p.locator('#role').innerText(),/研究生/);
 assert.deepEqual(Array.from(new Set(requested)),[entry]);
 console.log('PASS standalone offline file, no dependencies, postgraduate registration / written exam / interview / enrollment / reloading')
});

