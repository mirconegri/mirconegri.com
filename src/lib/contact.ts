import { on, select } from './dom';

export type ContactError = 'required' | 'email' | 'consent';

export type ContactField = 'name' | 'email' | 'message' | 'privacy';

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
}

type StatusKey = ContactError | 'sending' | 'success' | 'error';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Fields that fail validation, in form order.
// Limits mirror the self-hosted backend: name 2-100 chars, message 10-2000 chars.
export function invalidFields(payload: ContactPayload, consent: boolean): ContactField[] {
  const fields: ContactField[] = [];
  if (payload.name.trim().length < 2) fields.push('name');
  if (!EMAIL_PATTERN.test(payload.email.trim())) fields.push('email');
  if (payload.message.trim().length < 10) fields.push('message');
  if (!consent) fields.push('privacy');
  return fields;
}

// Validates form payload before network transmission.
export function validateContact(payload: ContactPayload, consent: boolean): ContactError | null {
  const fields = invalidFields(payload, consent);
  if (fields.includes('name') || fields.includes('message')) return 'required';
  if (fields.includes('email')) return 'email';
  if (fields.includes('privacy')) return 'consent';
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

  const fieldEl = (field: ContactField) =>
    select<HTMLInputElement | HTMLTextAreaElement>(`[name="${field}"]`, form);

  const readPayload = (): { payload: ContactPayload; consent: boolean } => {
    const data = new FormData(form);
    return {
      payload: {
        name: String(data.get('name') ?? ''),
        email: String(data.get('email') ?? ''),
        message: String(data.get('message') ?? ''),
      },
      consent: select<HTMLInputElement>('input[name="privacy"]', form)?.checked ?? false,
    };
  };

  // Keep aria-invalid in sync with the :user-invalid styling, so assistive
  // technology and the visual state always agree.
  const syncInvalid = (fields: ContactField[]): void => {
    for (const field of ['name', 'email', 'message', 'privacy'] as const) {
      const el = fieldEl(field);
      if (!el) continue;
      if (fields.includes(field)) el.setAttribute('aria-invalid', 'true');
      else el.removeAttribute('aria-invalid');
    }
  };

  // A field counts as touched once the visitor has left it, matching when
  // :user-invalid starts styling it. Untouched fields stay unmarked.
  const touched = new Set<ContactField>();
  const syncTouched = (): void => {
    const { payload, consent } = readPayload();
    syncInvalid(invalidFields(payload, consent).filter((field) => touched.has(field)));
  };

  on(form, 'focusout', (event) => {
    const name = (event.target as HTMLElement).getAttribute?.('name');
    if (name === 'name' || name === 'email' || name === 'message' || name === 'privacy') {
      touched.add(name);
      syncTouched();
    }
  });

  on(form, 'input', syncTouched);

  on(form, 'submit', async (event) => {
    event.preventDefault();
    const data = new FormData(form);

    // Honeypot field: bots fill it, people never see it.
    if (String(data.get('website') ?? '').length > 0) {
      form.reset();
      setStatus('success', 'success');
      return;
    }

    const { payload, consent } = readPayload();

    const invalid = validateContact(payload, consent);
    if (invalid) {
      const fields = invalidFields(payload, consent);
      syncInvalid(fields);
      setStatus(invalid, 'error');
      const first = fields[0] ? fieldEl(fields[0]) : null;
      first?.focus();
      return;
    }
    syncInvalid([]);

    submit?.setAttribute('disabled', '');
    setStatus('sending', '');

    try {
      // The self-hosted backend accepts JSON (and url-encoded bodies),
      // but not multipart/form-data, so send JSON explicitly.
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...payload, privacy: 'on', website: '' }),
        // The backend runs on a home server: give up cleanly instead of hanging.
        signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(15000) : undefined,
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
