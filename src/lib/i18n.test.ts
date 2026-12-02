import { applyLanguage, DEFAULT_LANG, langFromSearch, readStoredLang, resolveInitialLang } from './i18n';

const store = (value: string | null) => ({ getItem: () => value });

describe('language resolution', () => {
  it('opens in English by default', () => {
    expect(DEFAULT_LANG).toBe('en');
    expect(resolveInitialLang('', store(null))).toBe('en');
  });

  it('uses the saved choice', () => {
    expect(readStoredLang(store('it'))).toBe('it');
    expect(resolveInitialLang('', store('it'))).toBe('it');
  });

  it('ignores junk in storage', () => {
    expect(readStoredLang(store('fr'))).toBeNull();
    expect(resolveInitialLang('', store('fr'))).toBe('en');
  });

  it('lets ?lang= in a link win over the saved choice', () => {
    expect(langFromSearch('?lang=it')).toBe('it');
    expect(langFromSearch('?lang=de')).toBeNull();
    expect(resolveInitialLang('?lang=en', store('it'))).toBe('en');
  });

  it('survives storage that throws', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
    };
    expect(resolveInitialLang('', broken)).toBe('en');
  });
});

describe('applyLanguage', () => {
  beforeEach(() => {
    document.head.innerHTML = `
      <title data-en="Hello" data-it="Ciao">Hello</title>
      <meta name="description" content="en text" data-content-en="en text" data-content-it="testo it" />`;
    document.body.innerHTML = `
      <p id="p" data-en="Hi <strong>you</strong>" data-it="Ciao <strong>tu</strong>">Hi <strong>you</strong></p>
      <div id="g" role="group" aria-label="Language" data-label-en="Language" data-label-it="Lingua"></div>
      <input id="i" placeholder="Your name" data-ph-en="Your name" data-ph-it="Il tuo nome" />
      <span id="plain">untouched</span>`;
  });

  it('swaps text, title, meta, aria-label and placeholder to Italian', () => {
    applyLanguage(document, 'it');
    expect(document.getElementById('p')?.innerHTML).toBe('Ciao <strong>tu</strong>');
    expect(document.title).toBe('Ciao');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe('testo it');
    expect(document.getElementById('g')?.getAttribute('aria-label')).toBe('Lingua');
    expect(document.getElementById('i')?.getAttribute('placeholder')).toBe('Il tuo nome');
    expect(document.getElementById('plain')?.textContent).toBe('untouched');
  });

  it('swaps back to English', () => {
    applyLanguage(document, 'it');
    applyLanguage(document, 'en');
    expect(document.getElementById('p')?.innerHTML).toBe('Hi <strong>you</strong>');
    expect(document.title).toBe('Hello');
  });
});
