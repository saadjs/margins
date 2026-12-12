import assert from 'node:assert/strict'
import { devices } from 'playwright'

export async function checkPhoneAudio(browser, url) {
  for (const legacy of [false, true]) {
    const page = await browser.newPage(devices['iPhone 13'])
    page.setDefaultTimeout(4500)
    try {
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.addInitScript((legacy) => {
        // Desktop WebKit can exercise session selection, but has no ringer switch.
        if (legacy || !navigator.audioSession) {
          Object.defineProperty(navigator, 'audioSession', {
            value: legacy ? undefined : { type: 'auto' },
          })
        }
        const play = HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play = function () {
          window.track = this
          return play.call(this)
        }
        // Sample actual Web Audio data before it reaches the system mixer.
        const connect = AudioNode.prototype.connect
        AudioNode.prototype.connect = function (...args) {
          if (args[0] === this.context.destination) {
            const meter = this.context.createAnalyser()
            connect.call(this, meter)
            window.graph = this.context
            const samples = new Float32Array(meter.fftSize)
            const measure = () => {
              if (meter.context.state === 'closed') return
              meter.getFloatTimeDomainData(samples)
              if (samples.some((x) => Math.abs(x) > 0.001)) window.heard = true
              else requestAnimationFrame(measure)
            }
            requestAnimationFrame(measure)
          }
          return connect.apply(this, args)
        }
      }, legacy)
      await page.goto(url)
      const tap = (id) => page.locator('#' + id).tap()
      const active = async () => {
        await page.waitForFunction(() => window.graph?.state === 'running')
        if (legacy)
          await page.waitForFunction(
            () => window.track?.loop && window.track.currentTime > 0 && !window.track.paused,
          )
        else
          assert.deepEqual(
            await page.evaluate(() => [navigator.audioSession.type, !!window.track]),
            ['playback', false],
          )
      }
      const stopped = async () => {
        await page.waitForFunction(() => window.graph.state === 'closed')
        assert.ok(
          await page.evaluate(() =>
            window.track ? window.track.paused : navigator.audioSession.type === 'auto',
          ),
        )
      }
      assert.ok(await page.evaluate(() => !window.graph && !window.track))
      await tap('play')
      await active()
      await page.waitForFunction(() => window.heard)
      await tap('pause')
      await stopped()
      await tap('proceed')
      await active()
      await tap('sound')
      await stopped()
      await page.evaluate(() => {
        window.heard = false
      })
      await tap('sound')
      await active()
      await page.waitForFunction(() => window.heard)
      await page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
      await stopped()
      assert.deepEqual(errors, [])
      console.log(
        browser.browserType().name(),
        legacy ? 'iOS media fallback' : 'iOS playback session',
        'passed',
      )
    } finally {
      await page.close()
    }
  }
}
