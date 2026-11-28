// Shared test setup. jsdom exposes window but does not copy localStorage to
// the global scope — and Node ≥26 injects a non-functional experimental stub.
// Mirror a *working* storage onto the global so components and
// public/theme.js behave as they do in a real browser.
if (typeof window !== "undefined") {
  const usable = (s: unknown): s is Storage =>
    !!s && typeof (s as Storage).setItem === "function";
  const backing = usable(window.localStorage)
    ? window.localStorage
    : (() => {
        const m = new Map<string, string>();
        return {
          getItem: (k: string) => m.get(k) ?? null,
          setItem: (k: string, v: string) => void m.set(k, v),
          removeItem: (k: string) => void m.delete(k),
          clear: () => m.clear(),
          key: (i: number) => [...m.keys()][i] ?? null,
          get length() {
            return m.size;
          },
        } as Storage;
      })();
  Object.defineProperty(globalThis, "localStorage", {
    value: backing,
    configurable: true,
    writable: true,
  });
}
