import { join } from 'node:path';
import { readFileSync } from 'node:fs';

/** The pre-React canvas is painted by an inline bootstrap in `index.html`, which
 *  no bundle imports, so the only way to hold it to the resolved palette is to
 *  run the script the document actually ships. */
const bootstrap = (() => {
  const html = readFileSync(join(__dirname, '..', '..', 'index.html'), 'utf8');
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
    .map(([, body]) => body)
    .find((body) => body.includes('#loading-container'));

  if (!script) {
    throw new Error('index.html no longer carries a #loading-container bootstrap');
  }

  return script;
})();

/** jsdom's `window.top` cannot be redefined, so the script runs against a window that
 *  reports another top-level window when the page is meant to be embedded. */
const runBootstrap = (embedded: boolean) => {
  const host = embedded
    ? new Proxy(window, {
        get: (target, key) => (key === 'top' ? {} : Reflect.get(target, key)),
        set: (target, key, value) => Reflect.set(target, key, value),
      })
    : window;

  new Function('window', bootstrap)(host);
};

const canvasFor = (
  stored: string | null,
  matching: string[],
  embedded = false,
): string | undefined => {
  window.localStorage.clear();
  if (stored !== null) {
    window.localStorage.setItem('color-theme', stored);
  }
  window.matchMedia = ((query: string) =>
    ({ matches: matching.includes(query) }) as MediaQueryList) as typeof window.matchMedia;
  document.head.querySelectorAll('style').forEach((node) => node.remove());

  runBootstrap(embedded);

  return document.head
    .querySelector('style')
    ?.innerHTML.match(/background-color:\s*([^;\s]+)/)?.[1];
};

const DARK_SCHEME = '(prefers-color-scheme: dark)';
const MORE_CONTRAST = '(prefers-contrast: more)';
const CUSTOM_CONTRAST = '(prefers-contrast: custom)';
const FORCED_COLORS = '(forced-colors: active)';

describe('loading canvas', () => {
  it.each([
    ['high-contrast-dark', [], '#000000'],
    ['high-contrast-light', [], '#ffffff'],
    ['dark', [], '#0d0d0d'],
    ['light', [], '#ffffff'],
  ])('paints the stored %s mode', (stored, matching, expected) => {
    expect(canvasFor(stored, matching as string[])).toBe(expected);
  });

  /** The mismatch this guards: `system` plus `prefers-contrast: more` resolves to
   *  the pure-black palette, so the standard-dark canvas would flash behind it
   *  for the whole application load. */
  it('follows both OS preferences under system', () => {
    expect(canvasFor('system', [DARK_SCHEME, MORE_CONTRAST])).toBe('#000000');
    expect(canvasFor('system', [DARK_SCHEME])).toBe('#0d0d0d');
    expect(canvasFor('system', [MORE_CONTRAST])).toBe('#ffffff');
    expect(canvasFor('system', [])).toBe('#ffffff');
  });

  /** A Windows Contrast Theme reports `forced-colors: active` with
   *  `prefers-contrast: custom`, never `more`, so keying the canvas off `more`
   *  alone flashes #0d0d0d on the platform the theme README names. */
  it('treats a forced-colors palette as a contrast request', () => {
    expect(canvasFor('system', [DARK_SCHEME, CUSTOM_CONTRAST, FORCED_COLORS])).toBe('#000000');
    expect(canvasFor('system', [DARK_SCHEME, FORCED_COLORS])).toBe('#000000');
  });

  /** An unset or unrecognised value is what `getInitialTheme` resolves as
   *  `system`, so the canvas has to resolve it the same way. */
  it('treats an unset or unknown mode as system', () => {
    expect(canvasFor(null, [DARK_SCHEME])).toBe('#0d0d0d');
    expect(canvasFor(null, [DARK_SCHEME, MORE_CONTRAST])).toBe('#000000');
    expect(canvasFor('sepia', [DARK_SCHEME, MORE_CONTRAST])).toBe('#000000');
  });

  /** A host app sets the colour mode only after this document has loaded, so a canvas
   *  painted from the guessed scheme would flash it behind the host's own surface. */
  describe('when embedded in another app', () => {
    it.each(['dark', 'light', 'system'])('leaves the %s canvas transparent', (stored) => {
      expect(canvasFor(stored, [DARK_SCHEME], true)).toBe('transparent');
    });

    it('also clears the body behind the canvas until the app mounts', () => {
      canvasFor('dark', [], true);

      expect(document.head.querySelector('style')?.innerHTML).toContain(
        'html:has(#loading-container) body { background-color: transparent !important; }',
      );
    });

    it('keeps the body untouched outside an embedding', () => {
      canvasFor('dark', [], false);

      expect(document.head.querySelector('style')?.innerHTML).not.toContain(':has(');
    });
  });
});
