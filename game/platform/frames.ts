interface PageHooks {
  frame(stamp: number): void
  suspend(stamp: number): void
  resume(stamp: number): void
  restore(): void
  blur(): void
}

/** One outstanding RAF per page. A page in the back/forward cache is asleep
 * even when a browser sends visibilitychange before the persisted pageshow. */
export class BrowserFrames {
  private readonly events = new AbortController()
  private readonly page: Document
  private readonly host: Window
  private pending?: number
  private cached = false
  private asleep = false
  private hooks?: PageHooks

  constructor(canvas: HTMLCanvasElement, private fail: (error: unknown) => void) {
    this.page = canvas.ownerDocument
    this.host = this.page.defaultView!
    // Listen before loading models. A device can disconnect before the first frame.
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault()
      canvas.addEventListener('webglcontextrestored', () => this.host.location.reload(), {once: true})
      this.crash(new Error('WebGL context lost'))
    }, {signal: this.events.signal})
  }

  get stopped() { return this.events.signal.aborted }
  now() { return this.host.performance.now() }

  private cancel() {
    if (this.pending !== undefined) this.host.cancelAnimationFrame(this.pending)
    this.pending = undefined
  }

  stop() {
    this.events.abort()
    this.cancel()
  }

  private crash(error: unknown) {
    if (this.stopped) return
    this.stop()
    this.fail(error)
  }

  private request() {
    if (this.stopped || this.asleep || this.pending !== undefined) return
    const id = this.host.requestAnimationFrame(stamp => {
      if (this.pending !== id) return
      this.pending = undefined
      if (this.page.hidden || this.cached) return this.visibility()
      try {
        this.hooks!.frame(stamp)
        this.request()
      } catch (error) { this.crash(error) }
    })
    this.pending = id
  }

  private visibility() {
    if (this.stopped) return
    try {
      const sleep = this.page.hidden || this.cached
      if (sleep !== this.asleep) {
        this.asleep = sleep
        if (sleep) {
          this.cancel()
          this.hooks!.suspend(this.now())
        } else this.hooks!.resume(this.now())
      }
      this.request()
    } catch (error) { this.crash(error) }
  }

  start(hooks: PageHooks) {
    if (this.stopped || this.hooks) return
    this.hooks = hooks
    const options = {signal: this.events.signal}
    this.page.addEventListener('visibilitychange', () => this.visibility(), options)
    this.host.addEventListener('pagehide', event => {
      this.cached = true
      this.visibility()
      if (!event.persisted) this.stop()
    }, options)
    this.host.addEventListener('pageshow', event => {
      if (!event.persisted) return
      this.cached = false
      try { hooks.restore() } catch (error) { return this.crash(error) }
      this.visibility()
    }, options)
    this.host.addEventListener('blur', () => {
      try { hooks.blur() } catch (error) { this.crash(error) }
    }, options)
    this.visibility()
  }
}
