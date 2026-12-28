// Use the real geometry and colliders without a browser or external texture requests.
export function mockSurfaces(t) {
  const brush = new Proxy({}, {
    get: (_, name) => name === 'createImageData'
      ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => brush,
  })
  const { document, Image } = globalThis
  globalThis.document = { createElement: () => ({ getContext: () => brush }) }
  globalThis.Image = class {
    set src(url) {
      this.onload()
    }
  }
  t.after(() => {
    if (document === undefined) delete globalThis.document
    else globalThis.document = document
    if (Image === undefined) delete globalThis.Image
    else globalThis.Image = Image
  })
}
