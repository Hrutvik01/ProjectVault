const form = document.querySelector('#unlock-form');
const pinInput = document.querySelector('#pin-input');
const message = document.querySelector('#auth-message');
const button = document.querySelector('#unlock-button');
const buttonLabel = document.querySelector('.button-label');
const toggleVisibility = document.querySelector('#toggle-visibility');

let csrfToken = '';

async function readJson(response) {
  const body = await response.json().catch(() => ({}));
  return { response, body };
}

async function loadCsrfToken() {
  const { response, body } = await readJson(await fetch('/api/auth/csrf', {
    method: 'GET',
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
    cache: 'no-store'
  }));
  if (!response.ok || !body?.data?.csrfToken) throw new Error('Unable to start a secure login session. Refresh the page.');
  csrfToken = body.data.csrfToken;
}

async function checkExistingSession() {
  const { response, body } = await readJson(await fetch('/api/auth/session', {
    credentials: 'same-origin',
    headers: { Accept: 'application/json' },
    cache: 'no-store'
  }));
  if (response.ok && body?.data?.authenticated) window.location.replace('/');
}

function setBusy(busy) {
  button.disabled = busy;
  buttonLabel.textContent = busy ? 'Unlocking…' : 'Unlock workspace';
}

function setMessage(text) {
  message.textContent = text || '';
}

toggleVisibility.addEventListener('click', () => {
  const reveal = pinInput.type === 'password';
  pinInput.type = reveal ? 'text' : 'password';
  toggleVisibility.textContent = reveal ? 'Hide' : 'Show';
  toggleVisibility.setAttribute('aria-label', reveal ? 'Hide PIN' : 'Show PIN');
  pinInput.focus();
});

pinInput.addEventListener('input', () => {
  pinInput.value = pinInput.value.replace(/\D/g, '').slice(0, 12);
  setMessage('');
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const pin = pinInput.value;
  if (!/^\d{6,12}$/.test(pin)) {
    setMessage('Enter a PIN containing 6 to 12 digits.');
    pinInput.focus();
    return;
  }

  setBusy(true);
  setMessage('');
  try {
    if (!csrfToken) await loadCsrfToken();
    const { response, body } = await readJson(await fetch('/api/auth/unlock', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-CSRF-Token': csrfToken
      },
      body: JSON.stringify({ pin })
    }));

    if (response.ok && body?.data?.authenticated) {
      pinInput.value = '';
      window.location.replace(body.data.redirectTo || '/');
      return;
    }

    if (response.status === 429 && Number.isFinite(body?.error?.retryAfterSeconds)) {
      setMessage(`Too many attempts. Try again in ${body.error.retryAfterSeconds} seconds.`);
    } else {
      setMessage(body?.error?.message || 'Unable to unlock Project Vault.');
    }
    pinInput.value = '';
    pinInput.focus();
  } catch (error) {
    setMessage(error.message || 'A network error occurred. Try again.');
  } finally {
    setBusy(false);
  }
});

(async () => {
  setBusy(true);
  try {
    await checkExistingSession();
    await loadCsrfToken();
  } catch (error) {
    setMessage(error.message);
  } finally {
    setBusy(false);
    pinInput.focus();
  }
})();
