import { validateContact } from './contact';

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
