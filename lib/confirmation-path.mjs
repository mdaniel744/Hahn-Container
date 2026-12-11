export const confirmationPath = '/vielen-dank-fur-ihre-anfrage/';

// A document POST keeps each tab's handoff independent and the URL free of identifiers.
export function showConfirmation(reference, requestKey) {
  const form = document.createElement('form');
  form.method = 'post';
  form.action = confirmationPath;
  form.hidden = true;
  for (const [name, value] of Object.entries({reference, requestKey})) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = value;
    form.append(input);
  }
  document.body.append(form);
  window.addEventListener('pageshow', page => {
    if (page.persisted) window.location.reload();
  }, {once: true});
  form.submit();
}
