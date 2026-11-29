const form = document.querySelector('#inquiry');
const status = document.querySelector('#status');
form.hidden = false;

for (const link of document.querySelectorAll('.service-link')) {
  link.addEventListener('click', () => {
    document.querySelector('#service').value = link.dataset.service;
  });
}

function composeInquiry() {
  const data = new FormData(form);
  const service = data.get('service') || 'General inquiry';
  const body = [
    'Name: ' + data.get('name').trim(),
    'Work email: ' + data.get('email').trim(),
    'Company: ' + (data.get('company').trim() || 'Unspecified'),
    'Service: ' + service,
    '',
    data.get('project').trim(),
  ].join('\r\n');
  return { subject: 'Project inquiry | ' + service, body };
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const { subject, body } = composeInquiry();
  const draft = 'mailto:admin@revenantai.net?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  if (draft.length > 1900) {
    status.textContent = 'This draft is long. Use Copy inquiry and paste it into a new email to admin@revenantai.net.';
    return;
  }
  window.location.href = draft;
  status.textContent = 'Send the draft from your email app. You can also copy the inquiry into webmail.';
});

document.querySelector('#copy').addEventListener('click', async () => {
  if (!form.reportValidity()) return;
  const { subject, body } = composeInquiry();
  try {
    await navigator.clipboard.writeText('To: admin@revenantai.net\nSubject: ' + subject + '\n\n' + body);
    status.textContent = 'Inquiry copied. Paste it into a new email to admin@revenantai.net.';
  } catch {
    status.textContent = 'Clipboard access was unavailable. You can open an email draft or copy your description manually.';
  }
});

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');

function onMotionPreferenceChange(listener) {
  if (motionPreference.addEventListener) motionPreference.addEventListener('change', listener);
  else motionPreference.addListener(listener);
}

// Keep native summary keyboard activation and immediate disclosure without JavaScript.
for (const stage of document.querySelectorAll('.stage')) {
  const summary = stage.querySelector('summary');
  const clip = stage.querySelector('.stage-clip');
  let movement;
  let targetOpen = stage.open;

  summary.addEventListener('click', event => {
    if (motionPreference.matches || !clip.animate) return;
    event.preventDefault();
    targetOpen = movement ? !targetOpen : !stage.open;
    const from = stage.open ? clip.getBoundingClientRect().height : 0;
    movement?.cancel();
    stage.open = true;
    const to = targetOpen ? clip.scrollHeight : 0;
    movement = clip.animate([{ height: from + 'px' }, { height: to + 'px' }], {
      duration: targetOpen ? 680 : 490,
      easing: 'cubic-bezier(.35,0,.2,1)',
      fill: 'both'
    });
    movement.onfinish = () => {
      stage.open = targetOpen;
      movement.cancel();
      movement = undefined;
    };
  });
  onMotionPreferenceChange(() => {
    if (motionPreference.matches && movement) movement.finish();
  });
}

const scenes = [...document.querySelectorAll('[data-scene]')];
const root = document.documentElement;
const readingLine = document.querySelector('.reading-line');
const clampProgress = value => Math.max(0, Math.min(1, value));
let frame = 0;
let sizeObserver;

let ranges = [];
let distance = 1;
let layoutChanged = true;

function measureScenes() {
  const height = root.clientHeight;
  const scroll = window.scrollY;
  distance = Math.max(1, root.scrollHeight - height);
  ranges = scenes.map(scene => {
    const rect = scene.getBoundingClientRect();
    const top = rect.top + scroll;
    let start = top - height * .92;
    let end = top + rect.height - height * .22;
    if (scene.dataset.scene === 'hero') start = Math.max(0, top - height * .76);
    if (scene.dataset.scene === 'service') end = top - height * .48;
    // Time the reveal to the illustrated document, which sits below the copy on phones.
    if (scene.dataset.scene === 'specimen') {
      start = top - height * .84;
      end = top + Math.min(rect.height, height) * .8 - height * .34;
    }
    return { scene, start, length: Math.max(1, end - start) };
  });
  layoutChanged = false;
}

function paintScroll() {
  frame = 0;
  if (layoutChanged) measureScenes();
  const scroll = window.scrollY;
  for (const { scene, start, length } of ranges) {
    setProgress(scene, '--travel', clampProgress((scroll - start) / length));
  }
  setProgress(readingLine, '--read', clampProgress(scroll / distance));
}

function invalidateLayout() {
  layoutChanged = true;
  scheduleScroll();
}

function setProgress(element, name, value) {
  const next = value.toFixed(4);
  if (element.style.getPropertyValue(name) !== next) element.style.setProperty(name, next);
}

function scheduleScroll() {
  if (!frame) frame = requestAnimationFrame(paintScroll);
}

function configureMotion() {
  if (motionPreference.matches) {
    window.removeEventListener('scroll', scheduleScroll);
    window.removeEventListener('resize', invalidateLayout);
    window.removeEventListener('pageshow', invalidateLayout);
    sizeObserver?.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
    root.classList.remove('motion-on');
    return;
  }
  layoutChanged = true;
  paintScroll();
  root.classList.add('motion-on');
  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('resize', invalidateLayout);
  window.addEventListener('pageshow', invalidateLayout);
  if ('ResizeObserver' in window) {
    if (!sizeObserver) sizeObserver = new ResizeObserver(invalidateLayout);
    sizeObserver.observe(document.body);
    sizeObserver.observe(document.querySelector('.stage-list'));
  }
}

configureMotion();
onMotionPreferenceChange(configureMotion);

const illustrations = document.querySelectorAll('.hero-art, .specimen');
let entranceObserver;

function playIllustration(scene) {
  if (scene.classList.contains('motion-playing')) {
    scene.classList.remove('motion-playing');
    // Commit the resting frame before restarting the same CSS keyframes.
    void scene.offsetWidth;
  }
  scene.classList.add('motion-playing');
}

function configureEntrances() {
  if (entranceObserver) entranceObserver.disconnect();
  illustrations.forEach(scene => scene.classList.remove('motion-playing'));
  if (motionPreference.matches || document.hidden || !('IntersectionObserver' in window)) return;

  entranceObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) entry.target.classList.remove('motion-playing');
      else if (entry.intersectionRatio >= .3 && !entry.target.classList.contains('motion-playing')) {
        playIllustration(entry.target);
      }
    }
  }, {threshold: [0, .3]});
  illustrations.forEach(scene => entranceObserver.observe(scene));
}

for (const button of document.querySelectorAll('[data-replay]')) {
  button.hidden = false;
  button.addEventListener('click', () => playIllustration(button.closest('.specimen')));
}
configureEntrances();
onMotionPreferenceChange(configureEntrances);
document.addEventListener('visibilitychange', configureEntrances);
