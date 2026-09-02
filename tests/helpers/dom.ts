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
    requestAnimationFrame: (callback: FrameRequestCallback) => setTimeout(() => callback(Date.now()), 0) as unknown as number,
    cancelAnimationFrame: (handle: number) => clearTimeout(handle),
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
  if (!('matchMedia' in win)) {
    const matchMedia = (query: string) => ({
      matches: false, media: query, onchange: null,
      addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {},
      dispatchEvent: () => false,
    });
    (win as unknown as Record<string, unknown>).matchMedia = matchMedia;
  }
  // React 19 checks this to decide whether act() warnings apply.
  (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

  return () => {
    for (const [key, descriptor] of previous) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete (globalThis as Record<string, unknown>)[key];
    }
    dom.window.close();
  };
}
