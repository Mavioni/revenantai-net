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
  motionPreference.addEventListener('change', () => {
    if (motionPreference.matches && movement) movement.finish();
  });
}

const sampleCases = [
  {
    "key": "quote",
    "label": "Customer inquiry",
    "source": "Website inquiry",
    "input": "“Could you paint our six-room office next Friday? We need a price before we can book.”",
    "draft": "“Thanks for reaching out. Could you send approximate room sizes and let us know when the office is available for a walkthrough? We’ll check the schedule and prepare an estimate.”",
    "note": "The room count is known. Surface area, site access, and crew availability still need confirmation.",
    "question": "What should the estimator do?",
    "choices": [
      "Send the follow-up",
      "Promise a Friday start"
    ],
    "results": [
      "Ready for review and send. The draft asks for the details an estimator needs before quoting or reserving a crew.",
      "Check the schedule first. The inquiry gives a preferred date, but it doesn’t establish that a crew is available."
    ],
    "measure": "Time to first reply and how often an estimator edits the draft."
  },
  {
    "key": "handbook",
    "label": "Staff question",
    "source": "Staff question & sample policy",
    "input": "“Can I expense an airport taxi?”\n\nTravel guide, §4.2 — Ground transport for business travel is reimbursable with an itemized receipt.",
    "draft": "“Yes, for business travel. Keep your itemized receipt and attach it to the expense report. The receipt requirement is in Travel guide §4.2.”",
    "note": "The source confirms the expense and receipt rule. It gives no instructions for filing an expense report.",
    "question": "Which answer should the team publish?",
    "choices": [
      "Publish the full draft",
      "Keep only the sourced guidance"
    ],
    "results": [
      "One sentence needs checking. The sample guide says nothing about attaching a receipt to an expense report. Verify that instruction first.",
      "Use the supported answer. Business travel is covered with an itemized receipt. Link §4.2 and ask finance about submission steps."
    ],
    "measure": "Share of answers supported by the cited policy and questions routed to a policy owner."
  },
  {
    "key": "invoice",
    "label": "Invoice intake",
    "source": "Invoice & purchase order",
    "input": "Invoice INV-1048\n12 monitor stands at $25 each\nInvoice total   $340\n\nPurchase order PO-77\n12 monitor stands   $300",
    "draft": "Invoice INV-1048 matches purchase order PO-77 on item, quantity, and unit price. The stated invoice total is $40 higher than the line items.",
    "note": "12 × $25 = $300. The sample invoice has no separate freight or tax line to explain the difference.",
    "question": "What should accounts payable do?",
    "choices": [
      "Post the $340 total",
      "Hold for clarification"
    ],
    "results": [
      "The $40 difference is unresolved. Posting now would carry it into the books without an explanation.",
      "Hold the entry. Ask the supplier to explain the extra $40 or send a corrected invoice before posting."
    ],
    "measure": "Field accuracy and discrepancies caught before posting."
  }
];
const workbench = document.querySelector('.workbench');
const casePicker = workbench.querySelector('.case-picker');
const decisions = [...workbench.querySelectorAll('[data-decision]')];
const feedback = workbench.querySelector('.decision-result');
let currentCase = sampleCases[0];

function showCase() {
  const selected = casePicker.querySelector('input:checked');
  currentCase = sampleCases.find(item => item.key === selected.value);
  for (const field of ['source','input','draft','note','question','measure']) {
    document.querySelector('#case-' + field).textContent = currentCase[field];
  }
  decisions.forEach((button, index) => {
    button.textContent = currentCase.choices[index];
    button.setAttribute('aria-pressed', 'false');
  });
  feedback.textContent = '';
}

casePicker.hidden = false;
workbench.querySelector('.case-review').hidden = false;
casePicker.addEventListener('change', () => {
  showCase();
  const papers = workbench.querySelector('.case-papers');
  if (!motionPreference.matches && papers.animate) {
    papers.animate([{ opacity: .65 }, { opacity: 1 }], { duration: 260 });
  }
});
decisions.forEach((button, index) => {
  button.addEventListener('click', () => {
    decisions.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    feedback.textContent = currentCase.results[index];
  });
});
window.addEventListener('pageshow', showCase);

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
    sizeObserver.observe(workbench);
  }
}

configureMotion();
motionPreference.addEventListener('change', configureMotion);
