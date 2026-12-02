import { beforeEach, vi } from 'vitest';
import { mountClimb } from './climb';

function build(): HTMLElement {
  document.body.innerHTML = `
    <section data-climb>
      <div data-climb-stage>
        <div data-path-wrap>
          <ol data-path>
            <li data-year="2027"><span class="what">Top</span></li>
            <li data-year="2024"><span class="what">Middle</span></li>
            <li data-year="2020"><span class="what">Bottom</span></li>
          </ol>
          <span data-climber>@</span>
        </div>
        <div data-climb-view>
          <pre data-scene-base></pre>
          <pre data-scene-glow></pre>
          <p><b data-climb-year>2020</b></p>
        </div>
      </div>
    </section>`;
  const section = document.querySelector<HTMLElement>('[data-climb]');
  if (!section) throw new Error('fixture missing');
  return section;
}

beforeEach(() => {
  class Observer {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('IntersectionObserver', Observer);
  vi.stubGlobal('ResizeObserver', Observer);
});

describe('mountClimb without motion', () => {
  it('draws one still picture and shows every station as reached', async () => {
    const section = build();
    const stop = mountClimb(section, true);

    const view = section.querySelector<HTMLElement>('[data-climb-view]');
    await vi.waitFor(() => expect(view?.classList.contains('has-art')).toBe(true));

    const art = section.querySelector('[data-scene-base]')?.textContent ?? '';
    expect(art.split('\n').length).toBeGreaterThanOrEqual(10);
    expect(art).toMatch(/^[\x20-\x7e\n]+$/);
    expect(section.querySelector('[data-scene-glow]')?.textContent).toBe(art);

    for (const item of section.querySelectorAll('[data-path] > li')) {
      expect(item.classList.contains('on')).toBe(true);
      expect(item.classList.contains('at')).toBe(false);
    }

    expect(section.querySelector('[data-climb-year]')?.textContent).toMatch(/^20\d\d$/);
    stop();
  });

  it('does nothing when the markup is not there', () => {
    document.body.innerHTML = '<section data-climb></section>';
    const section = document.querySelector<HTMLElement>('[data-climb]');
    expect(section).not.toBeNull();
    if (section) expect(() => mountClimb(section, true)()).not.toThrow();
  });
});
