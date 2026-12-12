import { describe, expect, it } from 'vitest';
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
