import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import {existsSync,mkdirSync} from 'node:fs';
export const testURL=pathToFileURL(process.cwd()+'/test.html').href,gameURL=pathToFileURL(process.cwd()+'/index.html').href;
const shellPath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || '';
export async function browserRun(opts,fn){
 const browser=await chromium.launch({headless:true,...(existsSync(shellPath)?{executablePath:shellPath}:{}),args:['--enable-gpu',...(process.platform==='win32'?['--use-angle=d3d11']:[]),'--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-first-run']});
 try{
 const errors=[];
 const page=await browser.newPage({viewport:{width:1440,height:900},...opts});
 page.on('pageerror',e=>{errors.push(e.stack);console.log('ERROR',e.stack.slice(0,2300))});page.on('console',m=>{if(!m.text().includes('GPU stall'))console.log(m.type(),m.text().slice(0,1850));if(m.type()==='error')errors.push(m.text())});
 await fn(page,errors);
 if(errors.length)throw new Error(errors.join('\n').slice(0,2100))
 }finally{await browser.close()}
}
export const ready=page=>page.waitForFunction(()=>document.getElementById('loading')?.hidden,null,{timeout:45000});
export async function shot(page,n){if(!existsSync('check'))mkdirSync('check');await page.screenshot({path:'check/'+n+'.jpg',quality:93,timeout:26000})}
export const frames=(page,n=2)=>page.evaluate(count=>new Promise(resolve=>{const f=()=>--count<=0?resolve():requestAnimationFrame(f);requestAnimationFrame(f)}),n);

