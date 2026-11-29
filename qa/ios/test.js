void (async () => {
 const report={ok:false,platform:navigator.userAgent,viewport:[innerWidth,innerHeight],results:[]};
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const send=()=>webkit.messageHandlers.result.postMessage(JSON.stringify(report));
 try {
  await wait(600);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) throw Error('Unexpected Reduce Motion on simulator');
  document.documentElement.style.scrollBehavior='auto';
  if(document.body.scrollWidth>innerWidth+1) throw Error('Horizontal overflow');
  async function check(scene, trigger) {
   const entries=[];
   const sheet=scene.querySelector('.motion-layer');
   const first=scrollY;
   for(let i=0;i<9;i++){
    await wait(105);
    const mat=getComputedStyle(sheet).transform;
    const moving=mat!=='none'&&mat!=='matrix(1, 0, 0, 1, 0, 0)';
    entries.push({time:i*105,mat,moving,scroll:scrollY});
   }
   report.results.push({kind:scene.className,trigger,observations:entries});
   if(new Set(entries.map(x=>x.mat)).size<3) throw Error('Missing intermediate motion '+trigger+' '+scene.className);
   if(entries.some(x=>Math.abs(x.scroll-first)>2)) throw Error('Unexpected scroll displacement '+trigger);
  }
  for(const scene of document.querySelectorAll('.specimen')){
   scene.scrollIntoView({behavior:'instant',block:'center'});
   await wait(40);
   await check(scene,'automatic');
   await wait(950);
   scene.querySelector('[data-replay]').click();
   await check(scene,'replay');
   await wait(680);
  }
  if(report.results.length!==6) throw Error('Missing specimens');
  report.ok=true;
 }catch(e){report.error=String(e)}
 send();
})()