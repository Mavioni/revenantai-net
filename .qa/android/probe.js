(async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const assert = (ok, message) => { if (!ok) throw new Error(message); };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  console.log('ENGINE ' + JSON.stringify({ua:navigator.userAgent, reduced, width:innerWidth, height:innerHeight, dpr:devicePixelRatio}));
  assert(!reduced, 'normal motion mode unavailable');
  const scenes = [...document.querySelectorAll('.specimen')];
  const sample = async (scene, mode) => {
    const layer = scene.querySelector('.motion-layer');
    const values = [], positions = [];
    for(let i=0; i<7; ++i) {
      await wait(100);
      values.push(getComputedStyle(layer).transform);
      positions.push(scrollY);
    }
    console.log('FRAMES '+ mode +' '+ scene.className +' '+ JSON.stringify({values,positions}));
    assert(new Set(values).size >= 3, 'transform failed to advance '+mode+' '+scene.className);
    assert(new Set(positions).size === 1, 'scroll moved during frames');
  };
  assert(scenes.length === 3, 'missing examples');
  for(const scene of scenes) {
    scene.scrollIntoView({block:'center', behavior:'instant'});
    await sample(scene,'auto');
    await wait(950);
  }
  const scene = scenes[2], button = scene.querySelector('[data-replay]');
  assert(button && !button.hidden, 'Replay missing');
  const r = button.getBoundingClientRect();
  button.addEventListener('click', async e => {
    try {
      assert(e.isTrusted,'expected platform touch');
      await sample(scene,'replay');
      console.log('PASS Android actual WebView');
    } catch(e) { console.log('FAIL '+String(e)); }
  }, {once:true});
  console.log('TAP '+Math.round((r.left+r.width/2)*devicePixelRatio)+' '+Math.round((r.top+r.height/2)*devicePixelRatio));
})().catch(e=>console.log('FAIL '+String(e)));