const logoutButton = document.querySelector('#logout-button');

async function getCsrfToken() {
  const response = await fetch('/api/auth/csrf', {
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { Accept: 'application/json' }
  });
  const body = await response.json();
  if (!response.ok || !body?.data?.csrfToken) throw new Error('Could not start a secure request.');
  return body.data.csrfToken;
}

logoutButton.addEventListener('click', async () => {
  logoutButton.disabled = true;
  logoutButton.textContent = 'Locking…';
  try {
    const csrfToken = await getCsrfToken();
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Accept: 'application/json'
      },
      body: '{}'
    });
    if (!response.ok) throw new Error('Logout could not be completed.');
    window.location.replace('/login');
  } catch (error) {
    logoutButton.disabled = false;
    logoutButton.textContent = 'Lock workspace ↗';
    window.alert(error.message || 'Unable to lock the workspace.');
  }
});
