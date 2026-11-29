(async () => {
  if(document.hidden || window.__androidMotionProbe) return;
  window.__androidMotionProbe=true;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  console.log('ENGINE ' + JSON.stringify({ua:navigator.userAgent, reduced, width:innerWidth, height:innerHeight, dpr:devicePixelRatio}));
  assert(!reduced, 'normal motion mode unavailable');
  console.log('VISIBILITY '+document.visibilityState+' '+document.hasFocus());
  let count=0, active=true;
  const tick=()=>{ count++; if(active) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  for (let step=0;step<30;step++) {
    const lastCount=count; await wait(500);
    if(document.visibilityState==='visible' && document.hasFocus() && count-lastCount>=8) break;
  }
  console.log('WARMUP '+JSON.stringify({frames:count, focus:document.hasFocus(), visibility:document.visibilityState, time:document.timeline.currentTime}));
  if(document.hidden) return;
  assert(count>=5, 'Android screen draw loop unavailable during startup');
  const scenes = [...document.querySelectorAll('.specimen')];
  const sample = async (scene, mode) => {
    const layer = scene.querySelector('.motion-layer');
    const values = [], positions = [], timeline=[], frameCounts=[];
    const started=performance.now(); let previous=-1;
    while(performance.now()-started<3800 && values.length<120) {
      await wait(25);
      if(count===previous && values.length) continue;
      previous=count;
      values.push(getComputedStyle(layer).transform);
      positions.push(scrollY);
      timeline.push([document.timeline.currentTime,...layer.getAnimations().map(a=>[a.currentTime,a.playState])]);
      frameCounts.push(count);
    }
    const delta=new Set(values).size; if(delta>=3){console.log('MOTION '+mode+' '+scene.className+' '+JSON.stringify({unique:delta, sample:[...new Set(values)].slice(0,4),scroll:[...new Set(positions)]}));} else console.log('FRAMES '+ mode +' '+ scene.className +' '+ JSON.stringify({values,positions,timeline,frameCounts}));
    assert(new Set(values).size >= 3, 'transform failed to advance '+mode+' '+scene.className);
    assert(new Set(positions).size === 1, 'scroll moved during frames');
  };
  assert(scenes.length === 3, 'missing examples');
  for(const [index,scene] of scenes.entries()) {
    scene.scrollIntoView({block:'center', behavior:'instant'});
    await sample(scene,'auto');
    await wait(250);
    const button=scene.querySelector('[data-replay]');
    assert(button && !button.hidden,'Replay missing');
    const rect=button.getBoundingClientRect();
    const cssX=rect.left+rect.width/2,cssY=rect.top+rect.height/2;
    assert(document.elementFromPoint(cssX,cssY)?.closest('[data-replay]')===button,'Replay button obscured in document');
    const x=Math.round(cssX*devicePixelRatio), y=Math.round(cssY*devicePixelRatio);
    await new Promise((resolve,reject)=>{
      let handled=false, assisted=false;
      const hardStop=setTimeout(()=>reject(new Error('native replay tap did not arrive')),14000);
      button.addEventListener('click', async e=>{
        handled=true; clearTimeout(hardStop);
        try {
          assert(e.isTrusted,'expected Android touch event');
          console.log('TRUSTED REPLAY '+index+' '+(assisted?'WebView.dispatchTouchEvent':'adb touchscreen'));
          await sample(scene,'replay');
          resolve();
        } catch(err){reject(err);}
      },{once:true});
      console.log('TAP '+index+' '+MotionTestHost.displayId()+' '+(x+MotionTestHost.offset(true))+' '+(y+MotionTestHost.offset(false)));
      setTimeout(()=>{if(!handled){assisted=true;MotionTestHost.tap(x,y);}},6500);
    });
  }
  active=false;
  console.log('PASS Android actual WebView');
})().catch(e=>console.log('FAIL '+String(e)));