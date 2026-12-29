import { chromium } from 'playwright-core';
import { createSite } from '../server.mjs';
const site=createSite(); await new Promise(r=>site.listen(0,'127.0.0.1',r)); const url=`http://127.0.0.1:${site.address().port}`;
const b=await chromium.launch({channel:'chrome'});
for (let k=0;k<8;k++){ const c=await b.newContext({viewport:{width:1440,height:900}}); const p=await c.newPage(); await p.goto(url); await p.waitForTimeout(100); const out=[];
 for (const n of ['Snacks','Protein','Energy']) { await p.locator('.band',{hasText:n}).focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(1800);
  out.push(await p.evaluate(()=>[Math.round(document.querySelector('#products').getBoundingClientRect().top*10)/10,scrollY,document.querySelector('.filters [aria-pressed=true]').textContent].join('/'))); }
 console.log(out.join('  ')); await c.close(); }
await b.close(); site.close(); site.closeAllConnections();
