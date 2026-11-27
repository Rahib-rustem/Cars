import '@testing-library/jest-dom/vitest';

// Same jsdom gaps as apps/public/vitest.setup.ts — the form's tests ran under that setup before
// they moved here (2026-11-25), and must keep exercising the same code paths.

// jsdom's Blob/File never implemented `.arrayBuffer()` (it exists in every
// real browser and is what production code — file content hashing for the
// duplicate-image check — relies on). Polyfill it here via FileReader,
// which jsdom does implement fully, so tests exercise the same code path
// production runs, instead of every call site special-casing jsdom.
//
// Under vitest's jsdom environment, bare globals like `ArrayBuffer` and
// `Uint8Array` are jsdom's own realm's versions, not Node's — so handing
// FileReader's result straight to Node's native `crypto.subtle.digest`
// gets rejected ("not instance of ArrayBuffer, Buffer, TypedArray..."; a
// cross-realm instanceof mismatch, not a real data problem). Node's
// `Buffer` is unaffected by the jsdom environment override and is
// explicitly one of digest()'s accepted types, so copy into one.
if (typeof Blob !== 'undefined' && !Blob.prototype.arrayBuffer) {
  Blob.prototype.arrayBuffer = function arrayBuffer(): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve(
          Buffer.from(new Uint8Array(reader.result as ArrayBuffer)) as unknown as ArrayBuffer,
        );
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(this);
    });
  };
}

// jsdom doesn't implement matchMedia at all (unlike every real browser) — components that query
// it directly throw "window.matchMedia is not a function" the moment they mount under jsdom.
// Reports no match by default; a test that cares about a specific query result stubs
// window.matchMedia itself.
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = function matchMedia(query: string): MediaQueryList {
    return {
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    } as MediaQueryList;
  };
}
