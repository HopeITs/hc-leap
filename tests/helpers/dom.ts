import { JSDOM } from 'jsdom';

/**
 * A DOM for component tests.
 *
 * There was no way to render a component in this project, which is why the two largest
 * ones could not safely be split and why ~950 inline Arabic conditionals could not be
 * moved into the translation catalogue: any such refactor is a large mechanical edit
 * with nothing to catch what it breaks. This is that safety net.
 *
 * Deliberately minimal — jsdom and Testing Library over the Node test runner, no second
 * framework. The globals are installed once per process and torn down with `cleanupDom`.
 */
export function installDom(url = 'http://localhost:3000/'): () => void {
  const pendingFrames = new Set<NodeJS.Timeout>();
  const dom = new JSDOM('<!doctype html><html lang="en"><body></body></html>', {
    url, pretendToBeVisual: true,
  });
  const win = dom.window as unknown as Window & typeof globalThis;

  const globals: Record<string, unknown> = {
    window: win,
    document: win.document,
    navigator: win.navigator,
    HTMLElement: win.HTMLElement,
    SVGElement: win.SVGElement,
    Element: win.Element,
    Node: win.Node,
    Event: win.Event,
    KeyboardEvent: win.KeyboardEvent,
    MouseEvent: win.MouseEvent,
    CustomEvent: win.CustomEvent,
    getComputedStyle: win.getComputedStyle.bind(win),
    // LanguageContext reads the stored language on mount, so the components under test
    // need storage before they render.
    localStorage: win.localStorage,
    sessionStorage: win.sessionStorage,
    requestAnimationFrame: (callback: FrameRequestCallback) => {
      // Tracked so teardown can cancel them. An animation frame that fires after the DOM
      // globals are removed throws "window is not defined" from inside a library, which
      // Node reports as an uncaught exception and fails the whole file rather than a test.
      const handle = setTimeout(() => { pendingFrames.delete(handle); callback(Date.now()); }, 0);
      pendingFrames.add(handle);
      return handle as unknown as number;
    },
    cancelAnimationFrame: (handle: number) => {
      pendingFrames.delete(handle as unknown as NodeJS.Timeout);
      clearTimeout(handle);
    },
  };

  // Some of these — `navigator` above all — are getter-only on globalThis in Node 24, so
  // a plain assignment throws. defineProperty replaces them and lets teardown restore
  // whatever descriptor was there before.
  const previous = new Map<string, PropertyDescriptor | undefined>();
  const define = (key: string, value: unknown) => {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, writable: true, configurable: true, enumerable: true });
  };
  for (const [key, value] of Object.entries(globals)) define(key, value);

  // Components observe their own size; jsdom has no layout engine, so a stub keeps them
  // from throwing rather than pretending to measure anything.
  if (!('ResizeObserver' in win)) {
    class ResizeObserverStub {
      observe() {} unobserve() {} disconnect() {}
    }
    (win as unknown as Record<string, unknown>).ResizeObserver = ResizeObserverStub;
    define('ResizeObserver', ResizeObserverStub);
  }
  // Always defined, and always reduced-motion. jsdom has no animation frames worth the
  // name, and `motion` keeps AnimatePresence children out of the DOM until an animation
  // settles — so without this the wizard's sections never mount and a test sees an empty
  // form rather than the markup it is meant to check.
  const matchMedia = (query: string) => ({
    matches: /prefers-reduced-motion/.test(query),
    media: query, onchange: null,
    addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
    dispatchEvent: () => false,
  });
  (win as unknown as Record<string, unknown>).matchMedia = matchMedia;
  define('matchMedia', matchMedia);
  // jsdom ships HTMLDialogElement without showModal/close, so any component using a
  // native <dialog> throws on mount. The unsaved-changes guard uses one.
  const dialog = win.HTMLDialogElement?.prototype as unknown as Record<string, unknown> | undefined;
  if (dialog && typeof dialog.showModal !== 'function') {
    dialog.showModal = function showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); };
    dialog.show = function show(this: HTMLDialogElement) { this.setAttribute('open', ''); };
    dialog.close = function close(this: HTMLDialogElement, returnValue?: string) {
      this.removeAttribute('open');
      if (returnValue !== undefined) (this as unknown as { returnValue: string }).returnValue = returnValue;
      this.dispatchEvent(new win.Event('close'));
    };
  }

  // jsdom has no layout, so these are absent rather than no-ops; components that scroll
  // a focused element into view would otherwise throw on mount.
  const element = win.Element.prototype as unknown as Record<string, unknown>;
  if (typeof element.scrollIntoView !== 'function') element.scrollIntoView = () => {};
  if (typeof element.scrollTo !== 'function') element.scrollTo = () => {};
  // window.scrollTo exists in jsdom but throws "Not implemented"; the wizard calls it on
  // every step change. Replace it rather than let an unhandled error fail the file.
  Object.defineProperty(win, 'scrollTo', { value: () => {}, writable: true, configurable: true });
  define('scrollTo', () => {});

  // React 19 checks this to decide whether act() warnings apply.
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

  return () => {
    for (const handle of pendingFrames) clearTimeout(handle);
    pendingFrames.clear();
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
    }
    dom.window.close();
  };
}

/**
 * Loads both dictionaries before any component renders.
 *
 * The copy is split into a chunk per language and fetched through `import()`, so the app
 * awaits it in `main.tsx` before mounting. A test that renders without doing the same
 * would assert against raw key names for one frame.
 */
export async function preloadTranslations(): Promise<void> {
  const { loadLanguage } = await import('../../src/utils/translations');
  await loadLanguage('ar');
  await loadLanguage('en');
}
