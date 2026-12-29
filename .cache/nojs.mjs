import { chromium } from 'playwright-core';
import { createSite } from '../server.mjs';
const site=createSite(); await new Promise(r=>site.listen(0,'127.0.0.1',r)); const url=`http://127.0.0.1:${site.address().port}`;
const b=await chromium.launch({channel:'chrome'});
for (const w of [375,1440]) { const c=await b.newContext({viewport:{width:w,height:800},javaScriptEnabled:false}); const p=await c.newPage(); await p.goto(url);
 console.log(await p.getByText('Turn on JavaScript to shop by category.').count(), await p.locator('.no-script-note').count(), await p.locator('.no-script-note').first().isVisible());
 for (const m of await p.getByText('Turn on JavaScript to shop by category.').all()) console.log(await m.evaluate(e=>e.outerHTML.slice(0,200)));
 await p.screenshot({path:`.cache/nojs-${w}.png`,fullPage:true}); await c.close(); }
await b.close(); site.close(); site.closeAllConnections();
