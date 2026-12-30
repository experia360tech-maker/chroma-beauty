let nextFieldId = 0;
let lastSubmittedForm = null;

function isWhitespaceRequiredField(field) {
  if (!field.required || field.disabled || field.type === 'checkbox' || field.type === 'radio' || field.type === 'file' || field.tagName === 'SELECT') return false;
  if (field.type === 'number' || field.type === 'date' || field.type === 'datetime-local') return false;
  return field.value.trim() === '';
}

function setInlineError(field, message) {
  const label = field.closest('label');
  if (!label) return;
  field.classList.add('has-validation-error');
  field.setAttribute('aria-invalid', 'true');
  if (!field.id) field.id = `required-field-${++nextFieldId}`;
  let error = label.querySelector(`.form-validation-error[data-for="${field.id}"]`);
  if (!error) {
    error = document.createElement('span');
    error.className = 'form-validation-error';
    error.dataset.for = field.id;
    error.id = `${field.id}-error`;
    label.append(error);
  }
  error.textContent = message;
  const describedBy = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
  describedBy.add(error.id);
  field.setAttribute('aria-describedby', [...describedBy].join(' '));
}

function clearInlineError(field) {
  field.setCustomValidity('');
  field.classList.remove('has-validation-error');
  field.removeAttribute('aria-invalid');
  const label = field.closest('label');
  const error = label?.querySelector(`.form-validation-error[data-for="${field.id}"]`);
  if (error) {
    field.setAttribute('aria-describedby', (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(value => value && value !== error.id).join(' '));
    error.remove();
  }
}

function addRequiredIndicators(root) {
  root.querySelectorAll('label').forEach(label => {
    if (label.querySelector('.required-indicator')) return;
    const field = label.querySelector('input[required],select[required],textarea[required]');
    if (!field) return;
    const indicator = document.createElement('span');
    indicator.className = 'required-indicator';
    indicator.setAttribute('aria-hidden', 'true');
    indicator.textContent = '*';
    label.insertBefore(indicator, field);
  });
}

export function installFormEnhancements() {
  addRequiredIndicators(document);
  const observer = new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches?.('label')) addRequiredIndicators(node.parentElement || document);
        else if (node.querySelector?.('label')) addRequiredIndicators(node);
      }
    }
  });
  observer.observe(document.body, {childList: true, subtree: true});

  const onInvalid = event => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement) || !field.required) return;
    setInlineError(field, field.validationMessage || 'Complete this required field.');
  };
  const onSubmit = event => {
    const fields = [...event.target.querySelectorAll('input[required],select[required],textarea[required]')];
    const blank = fields.filter(isWhitespaceRequiredField);
    if (!blank.length) return;
    for (const field of blank) {
      field.setCustomValidity('Enter a value for this required field.');
      setInlineError(field, field.validationMessage);
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    blank[0].focus();
    blank[0].reportValidity();
  };
  const onValidSubmit = event => { lastSubmittedForm = event.target; };
  const onApiValidation = event => {
    if (!lastSubmittedForm?.isConnected) return;
    for (const [name, rawMessage] of Object.entries(event.detail?.fields || {})) {
      const control = [...lastSubmittedForm.elements].find(field => field.name === name);
      if (!control) continue;
      const message = Array.isArray(rawMessage) ? rawMessage.join(' ') : String(rawMessage || 'Check this field.');
      setInlineError(control, message);
    }
  };
  const onEdit = event => {
    const field = event.target;
    if (field.matches?.('[required]')) clearInlineError(field);
  };

  document.addEventListener('invalid', onInvalid, true);
  document.addEventListener('submit', onSubmit, true);
  document.addEventListener('submit', onValidSubmit, false);
  document.addEventListener('input', onEdit, true);
  document.addEventListener('change', onEdit, true);
  window.addEventListener('marketplace:validation-error', onApiValidation);
  return () => {
    observer.disconnect();
    document.removeEventListener('invalid', onInvalid, true);
    document.removeEventListener('submit', onSubmit, true);
    document.removeEventListener('submit', onValidSubmit, false);
    document.removeEventListener('input', onEdit, true);
    document.removeEventListener('change', onEdit, true);
    window.removeEventListener('marketplace:validation-error', onApiValidation);
  };
}
