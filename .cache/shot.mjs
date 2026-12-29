import { chromium } from 'playwright-core';
import { createSite } from '../server.mjs';
const site=createSite(); await new Promise(r=>site.listen(0,'127.0.0.1',r)); const url=`http://127.0.0.1:${site.address().port}`;
const b=await chromium.launch({channel:'chrome'});
for (const [w,h] of [[1440,900],[390,844]]) { const c=await b.newContext({viewport:{width:w,height:h},reducedMotion:'reduce'}); const p=await c.newPage();
 p.on('console',m=>console.log(w,m.type(),m.text())); p.on('pageerror',e=>console.log('ERR',e.message)); p.on('requestfailed',r=>console.log('fail',r.url()));
 await p.goto(url); await p.evaluate(async()=>{document.querySelector('.site-header').style.position='static';for(const i of document.images){i.loading='eager'} await Promise.all([...document.images].map(i=>i.decode().catch(e=>console.log('dec',i.src))))}); await p.waitForTimeout(500);
 await p.screenshot({path:`.cache/full-${w}.png`,fullPage:true}); await c.close(); }
await b.close(); site.close(); site.closeAllConnections();
