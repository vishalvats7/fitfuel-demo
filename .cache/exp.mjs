import sharp from 'sharp';
const D='../03-design/home-assets/';
const isBlue=(d,i)=>d[i]===0&&d[i+1]===85&&d[i+2]===255&&d[i+3]===255;
for (const [f,w] of [['v5/bag-slow-ember-chickpeas.webp',460],['v7/band-slow-ember-chickpeas.webp',760],['v7/band-front-row-protein-bar.webp',1100],['v5/pack-front-row-protein-bar.webp',700],['v5/view-front-row-protein-bar.webp',650],['v7/bag.webp',1100]]) {
  const ref=await sharp(D+f).resize({width:w,kernel:'mitchell'}).ensureAlpha().raw().toBuffer();
  let n=0; for(let i=0;i<ref.length;i+=4) n+=isBlue(ref,i);
  const row=[f,w,'blue px',n];
  const mk={lossless:{lossless:true,effort:6},nl60:{nearLossless:true,quality:60,effort:6},nl40:{nearLossless:true,quality:40,effort:6},nl20:{nearLossless:true,quality:20,effort:6},q90:{quality:90,effort:6,smartSubsample:true}};
  for (const [k,o] of Object.entries(mk)) {
    const b=await sharp(D+f).resize({width:w,kernel:'mitchell'}).webp({alphaQuality:100,...o}).toBuffer();
    const d=await sharp(b).ensureAlpha().raw().toBuffer(); let ok=0; for(let i=0;i<ref.length;i+=4) if(isBlue(ref,i)) ok+=isBlue(d,i);
    row.push(`${k}:${(b.length/1024).toFixed(0)}KB ${(100*ok/n).toFixed(1)}%`);
  }
  const a=await sharp(D+f).resize({width:w,kernel:'mitchell'}).avif({quality:75,chromaSubsampling:'4:4:4',effort:5}).toBuffer();
  const d=await sharp(a).ensureAlpha().raw().toBuffer(); let ok=0; for(let i=0;i<ref.length;i+=4) if(isBlue(ref,i)) ok+=isBlue(d,i);
  row.push(`avif:${(a.length/1024).toFixed(0)}KB ${(100*ok/n).toFixed(1)}%`);
  console.log(row.join(' | '));
}
