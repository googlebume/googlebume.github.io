// Contact sheet of chosen moments, from the dev server on port 5180.
// node scripts/look.mjs out.jpg /uk/ 1440 900 '#marichka:.5' '#avg:.6:break,send' '#avg:plate'
// Each moment: selector, then the progress through the opening (0..1) or `plate`
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const [out,url,w,h,...at]=process.argv.slice(2);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome-stable',args:['--use-angle=gl','--enable-gpu','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h},hasTouch:+w<800,isMobile:+w<800,deviceScaleFactor:1}); p.on('console',m=>['error','warning','info'].includes(m.type())&&console.log(m.type(),m.text())); p.on('pageerror',e=>console.log('pageerror',e.message));
await p.goto('http://localhost:5180'+url); await p.waitForTimeout(3500); const tiles=[];
for(const a of at){ const [s,q='0',click]=a.split(':'); await p.evaluate(([s,q])=>{const e=document.querySelector(s),o=e.querySelector('.opening')??e,t=o.getBoundingClientRect().top+scrollY,n=q==='plate'?e.querySelector('.plate').getBoundingClientRect().top+scrollY:t+(o.offsetHeight-innerHeight)*+q; scrollTo({top:n,behavior:'instant'})},[s,q]); await p.waitForTimeout(1800);
 tiles.push(await sharp(await p.screenshot()).resize({width:+w<800?360:at.length>1?900:1440}).toBuffer()); }
const m=await sharp(tiles[0]).metadata(),cols=+w<800?5:at.length>1?2:1; await sharp({create:{width:cols*(m.width+6),height:Math.ceil(tiles.length/cols)*(m.height+6),channels:3,background:'#f0f'}}).composite(tiles.map((input,i)=>({input,left:(i%cols)*(m.width+6),top:Math.floor(i/cols)*(m.height+6)}))).jpeg({quality:86}).toFile(out); await b.close();
