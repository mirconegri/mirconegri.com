import { invalidFields, validateContact } from './contact';

const ok = { name: 'Ada', email: 'ada@example.com', message: 'Hello, I would like to get in touch' };

describe('validateContact', () => {
  it('accepts a complete message', () => {
    expect(validateContact(ok, true)).toBeNull();
  });

  it('asks for every field', () => {
    expect(validateContact({ ...ok, name: '  ' }, true)).toBe('required');
    expect(validateContact({ ...ok, message: '' }, true)).toBe('required');
  });

  it('rejects a malformed email', () => {
    expect(validateContact({ ...ok, email: 'ada@' }, true)).toBe('email');
    expect(validateContact({ ...ok, email: 'ada example.com' }, true)).toBe('email');
  });

  it('needs the privacy consent', () => {
    expect(validateContact(ok, false)).toBe('consent');
  });
});

describe('invalidFields', () => {
  it('lists every failing field in form order', () => {
    expect(invalidFields({ name: ' ', email: 'ada@', message: 'short' }, false)).toEqual([
      'name',
      'email',
      'message',
      'privacy',
    ]);
  });

  it('is empty for a complete message', () => {
    expect(invalidFields(ok, true)).toEqual([]);
  });
});

describe('initContact live feedback', () => {
  function formFixture(): HTMLFormElement {
    document.body.innerHTML = `
      <form data-contact action="https://example.invalid/contact" method="POST">
        <div class="field-row"><label for="n">name</label><input id="n" name="name" maxlength="100" /></div>
        <div class="field-row"><label for="e">email</label><input id="e" name="email" maxlength="254" /></div>
        <div class="field-row"><label for="m">message</label><textarea id="m" name="message" maxlength="2000"></textarea></div>
        <label><input type="checkbox" name="privacy" /></label>
        <input type="text" name="website" />
        <button type="submit">send</button>
        <p data-contact-status role="status"></p>
      </form>`;
    return document.querySelector('form') as HTMLFormElement;
  }

  function type(field: HTMLInputElement | HTMLTextAreaElement, value: string): void {
    field.value = value;
    field.dispatchEvent(new Event('input', { bubbles: true }));
  }

  it('counts message characters and marks validity as the visitor types', async () => {
    const { initContact } = await import('./contact');
    const form = formFixture();
    initContact();
    const message = form.querySelector('[name="message"]') as HTMLTextAreaElement;
    const email = form.querySelector('[name="email"]') as HTMLInputElement;

    expect(form.querySelector('.field-count')?.textContent).toBe('0 / 2000');
    // Untouched and empty: no error marks yet.
    expect(email.hasAttribute('aria-invalid')).toBe(false);

    type(message, 'short');
    expect(form.querySelector('.field-count')?.textContent).toBe('5 / 2000');
    expect(message.getAttribute('aria-invalid')).toBe('true');
    expect(message.closest('.field-row')?.getAttribute('data-state')).toBe('invalid');

    type(message, 'a long enough message');
    expect(message.hasAttribute('aria-invalid')).toBe(false);
    expect(message.closest('.field-row')?.getAttribute('data-state')).toBe('valid');

    type(email, 'not-an-email');
    expect(email.getAttribute('aria-invalid')).toBe('true');
    type(email, 'ada@example.com');
    expect(email.hasAttribute('aria-invalid')).toBe(false);
    expect(email.closest('.field-row')?.getAttribute('data-state')).toBe('valid');
  });
});
