/* Newsletter signup on the main site: same Brevo double-opt-in flow as the mystery page
   (POST { email } to the Cloudflare Worker in site-config.js). */
export function initNewsletter(form) {
  if (!form) return;

  const emailInput = form.querySelector('input[type="email"]');
  const submitButton = form.querySelector('button[type="submit"]');
  const status = form.parentElement.querySelector('.newsletter-status');
  let submitting = false;

  function showStatus(message, state) {
    status.textContent = message;
    status.dataset.state = state;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting) return;
    if (!form.reportValidity()) return;

    const endpoint = window.SV_CONFIG?.BREVO_SIGNUP_ENDPOINT;
    if (!endpoint) {
      showStatus('Signup is not available right now. Please try again later.', 'error');
      return;
    }

    submitting = true;
    submitButton.disabled = true;
    submitButton.setAttribute('aria-busy', 'true');
    showStatus('Sending…', 'loading');

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailInput.value.trim() })
      });

      if (!response.ok) throw new Error('Signup request failed');
      form.reset();
      showStatus('One last step: check your inbox and confirm your email address.', 'success');
    } catch {
      showStatus('We could not complete your signup. Please try again.', 'error');
      emailInput.focus();
    } finally {
      submitting = false;
      submitButton.disabled = false;
      submitButton.removeAttribute('aria-busy');
    }
  });
}
