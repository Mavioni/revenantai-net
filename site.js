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

const examples = [
  {
    "title": "From inquiry to reply",
    "steps": [
      [
        "A customer asks for a quote",
        "Your website collects the request and contact details."
      ],
      [
        "AI drafts a follow-up",
        "The draft summarizes the job and asks for missing details."
      ],
      [
        "Your team approves the reply",
        "A person confirms the scope and price before sending."
      ]
    ],
    "measure": "Time to first reply and edits per draft."
  },
  {
    "title": "From question to source",
    "steps": [
      [
        "An employee asks a question",
        "Use an approved handbook or procedure as the source."
      ],
      [
        "AI finds a passage",
        "The assistant drafts an answer and links to the relevant section."
      ],
      [
        "A person handles gaps",
        "When the source is missing or unclear, the question goes to its owner."
      ]
    ],
    "measure": "Answers backed by the right source and questions escalated."
  },
  {
    "title": "From invoice to review",
    "steps": [
      [
        "A supplier sends an invoice",
        "Start with sample PDFs and the fields your team enters today."
      ],
      [
        "AI extracts the details",
        "Vendor, invoice number and total appear beside the original document."
      ],
      [
        "Finance reviews the entry",
        "A reviewer corrects exceptions before anything is posted."
      ]
    ],
    "measure": "Field accuracy and time spent correcting each invoice."
  }
];
const picker = document.querySelector('.example-picker');
const choice = document.querySelector('#example-choice');
const example = document.querySelector('.example');
const nodes = [...example.querySelectorAll('.nodes li')];
picker.hidden = false;
function updateExample() {
  const { title, steps, measure } = examples[choice.selectedIndex];
  document.querySelector('#example-title').textContent = title;
  steps.forEach(([action, explanation], index) => {
    nodes[index].querySelector('strong').textContent = action;
    nodes[index].querySelector('small').textContent = explanation;
  });
  example.querySelector('.example-measure span').textContent = measure;
}
choice.addEventListener('change', updateExample);
window.addEventListener('pageshow', updateExample);

// Derive every scene from geometry so the exact same scroll position restores the exact same frame.
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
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
    if (scene.dataset.scene === 'workflow') end = top + rect.height - height * .5;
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
    sizeObserver ??= new ResizeObserver(invalidateLayout);
    sizeObserver.observe(document.body);
    sizeObserver.observe(document.querySelector('.stage-list'));
    sizeObserver.observe(example);
  }
}

configureMotion();
motionPreference.addEventListener('change', configureMotion);
