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

// Derive every scene from geometry so the exact same scroll position restores the exact same frame.
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const scenes = [...document.querySelectorAll('[data-scene]')];
const root = document.documentElement;
const readingLine = document.querySelector('.reading-line');
const clampProgress = value => Math.max(0, Math.min(1, value));
let frame = 0;
let sizeObserver;

function paintScroll() {
  frame = 0;
  const height = root.clientHeight;
  const scroll = window.scrollY;
  const distance = root.scrollHeight - height;
  const progress = scenes.map(scene => {
    const rect = scene.getBoundingClientRect();
    const top = rect.top + scroll;
    let start = top - height * .92;
    let end = top + rect.height - height * .22;
    if (scene.dataset.scene === 'hero') start = Math.max(0, top - height * .76);
    if (scene.dataset.scene === 'service') end = top - height * .48;
    if (scene.dataset.scene === 'workflow') end = top + rect.height - height * .5;
    return clampProgress((scroll - start) / Math.max(1, end - start));
  });
  // Batch writes after every layout read and skip frames whose values haven't changed.
  scenes.forEach((scene, index) => setProgress(scene, '--travel', progress[index]));
  setProgress(readingLine, '--read', clampProgress(scroll / Math.max(1, distance)));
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
    window.removeEventListener('resize', scheduleScroll);
    window.removeEventListener('pageshow', scheduleScroll);
    sizeObserver?.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
    root.classList.remove('motion-on');
    return;
  }
  paintScroll();
  root.classList.add('motion-on');
  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('resize', scheduleScroll);
  window.addEventListener('pageshow', scheduleScroll);
  if ('ResizeObserver' in window) {
    sizeObserver ??= new ResizeObserver(scheduleScroll);
    sizeObserver.observe(document.body);
  }
}

configureMotion();
motionPreference.addEventListener('change', configureMotion);
