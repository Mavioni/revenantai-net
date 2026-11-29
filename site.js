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

if ('IntersectionObserver' in window && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    }
  }, { threshold: 0.15 });
  document.querySelectorAll('[data-motion]').forEach(element => observer.observe(element));
}
