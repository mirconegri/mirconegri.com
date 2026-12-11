import { on, select } from './dom';

export type ContactError = 'required' | 'email' | 'consent';

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
}

type StatusKey = ContactError | 'sending' | 'success' | 'error';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Validates form payload before network transmission.
// Limits mirror the self-hosted backend: name 2-100 chars, message 10-2000 chars.
export function validateContact(payload: ContactPayload, consent: boolean): ContactError | null {
  if (payload.name.trim().length < 2 || payload.message.trim().length < 10) return 'required';
  if (!EMAIL_PATTERN.test(payload.email.trim())) return 'email';
  if (!consent) return 'consent';
  return null;
}

// Binds form validation and AJAX submission to the contact form.
export function initContact(): void {
  const form = select<HTMLFormElement>('[data-contact]');
  if (!form) return;

  const status = select<HTMLElement>('[data-contact-status]', form);
  const submit = select<HTMLButtonElement>('button[type="submit"]', form);

  const text = (key: StatusKey): string => {
    const suffix = document.documentElement.lang === 'it' ? 'It' : 'En';
    const attribute = `msg${key.charAt(0).toUpperCase()}${key.slice(1)}${suffix}`;
    return form.dataset[attribute] ?? '';
  };

  const setStatus = (key: StatusKey, state: 'error' | 'success' | '') => {
    if (!status) return;
    status.textContent = text(key);
    if (state) status.dataset.state = state;
    else delete status.dataset.state;
  };

  on(form, 'submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);

    // Honeypot field: bots fill it, people never see it.
    if (String(data.get('website') ?? '').length > 0) {
      form.reset();
      setStatus('success', 'success');
      return;
    }

    const consent = select<HTMLInputElement>('input[name="privacy"]', form)?.checked ?? false;
    const payload: ContactPayload = {
      name: String(data.get('name') ?? ''),
      email: String(data.get('email') ?? ''),
      message: String(data.get('message') ?? ''),
    };

    const invalid = validateContact(payload, consent);
    if (invalid) {
      setStatus(invalid, 'error');
      return;
    }

    submit?.setAttribute('disabled', '');
    setStatus('sending', '');

    try {
      // The self-hosted backend accepts JSON (and url-encoded bodies),
      // but not multipart/form-data, so send JSON explicitly.
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...payload, privacy: 'on', website: '' }),
      });
      if (!response.ok) throw new Error(`Contact backend responded with ${response.status}`);
      const result: unknown = await response.json().catch(() => null);
      if (result !== null && typeof result === 'object' && 'ok' in result && (result as { ok: unknown }).ok !== true) {
        throw new Error('Contact backend rejected the submission');
      }
      form.reset();
      setStatus('success', 'success');
    } catch (cause) {
      console.error('Contact form submission failed', cause);
      setStatus('error', 'error');
    } finally {
      submit?.removeAttribute('disabled');
    }
  });
}
