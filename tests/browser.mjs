import assert from 'node:assert/strict'
import { checkPhoneAudio } from './audio.mjs'
import { chromium, webkit, firefox } from 'playwright'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const base = process.env.BASE_URL || new URL('../Margins.html', import.meta.url).href
const engines = { chromium, webkit, firefox }
const errors = []
const sizes = [
  [1024, 768],
  [1366, 800],
  [390, 844],
  [844, 390],
  [768, 1024],
  [320, 568],
  [320, 512],
  [568, 264],
]
for (const name of process.argv.slice(2).length ? process.argv.slice(2) : ['chromium']) {
  const browser = await engines[name].launch(name === 'chromium' ? { args: ['--disable-gpu'] } : {})
  try {
    if (name !== 'firefox') await checkPhoneAudio(browser, base)
    for (const [width, height] of sizes) {
      const touch = width < 1000 && name !== 'firefox'
      const context = await browser.newContext({
        viewport: { width, height },
        hasTouch: touch,
        isMobile: touch,
      })
      const page = await context.newPage()
      page.setDefaultTimeout(7500)
      page.on('pageerror', (error) => errors.push(error.message))
      if (base.startsWith('file:'))
        page.on('request', (r) => {
          if (r.url().startsWith('http')) errors.push(r.url())
        })
      await page.addInitScript(() => {
        Math.random = () => 0.5
      })
      await page.goto(base)
      await page.evaluate(() => document.fonts.ready)
      const shot = async (label) => {
        if (touch) {
          const buttons = await page.locator('button:visible').evaluateAll((elements) =>
            elements.map((button) => ({
              id: button.id,
              ...button.getBoundingClientRect().toJSON(),
            })),
          )
          for (const [index, button] of buttons.entries()) {
            const { left, top, right, bottom, id } = button
            const target = `${width}×${height} ${label} #${id}`
            assert.ok(button.width >= 44 && button.height >= 44, target)
            assert.ok(left >= 0 && top >= 0 && right <= width && bottom <= height, target)
            for (const other of buttons.slice(0, index)) {
              assert.ok(
                right <= other.left ||
                  left >= other.right ||
                  bottom <= other.top ||
                  top >= other.bottom,
                `${target} overlaps #${other.id}`,
              )
            }
          }
        }
        const path = join(tmpdir(), `margins-${name}-${width}x${height}-${label}.png`)
        await page.screenshot({ path })
      }
      const press = (id) => (touch ? page.locator('#' + id).tap() : page.locator('#' + id).click())
      const screen = async (state) =>
        assert.equal(await page.locator('#game').getAttribute('data-screen'), state)
      await shot('cover')
      await press('sound')
      assert.equal(await page.locator('#sound').getAttribute('aria-label'), 'Enable sound')
      await press('help')
      await shot('help')
      await press('proceed')
      await screen('ready')
      await shot('ready')
      await press('pause')
      await screen('paused')
      await shot('pause')
      await press('proceed')
      const scale = Math.min(width / 565, height / 535, Math.max(width / 985, height / 940))
      const x = (u) => width * 0.205 + (130 + 235 * u) * scale
      const y = (u) => height * 0.55 + (-8 * u - 232 * u * (1 - u)) * scale
      if (touch && name === 'chromium') {
        const session = await page.context().newCDPSession(page)
        const drag = (type, u) =>
          session.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: u === null ? [] : [{ x: x(u), y: y(u) }],
          })
        await drag('touchStart', 0)
        for (let i = 1; i <= 15; i++) await drag('touchMove', i / 15)
        await drag('touchEnd', null)
      } else {
        await page.mouse.move(x(0), y(0))
        await page.mouse.down()
        for (let i = 1; i <= 15; i++) await page.mouse.move(x(i / 15), y(i / 15))
        await page.mouse.up()
      }
      await screen('run')
      if (width === 1366 || width === 390 || width === 844 || width === 320 || width === 568) {
        await page.waitForTimeout(1290)
        await shot('bridge')
        await page.locator('[data-screen="end"]').waitFor({ timeout: 11000 })
        assert.equal(await page.locator('#count').textContent(), '3')
        const score = await page.locator('#distance').textContent()
        await page.waitForTimeout(500)
        await shot('end')
        const home = await page.locator('#home').boundingBox()
        assert.ok(home.y + home.height <= height && home.y >= 0)
        await press('proceed')
        await screen('ready')
        await page.keyboard.press('Escape')
        await press('home')
        await screen('cover')
        assert.equal(await page.locator('#best').textContent(), score)
        await page.reload()
        if (base.startsWith('http') || name === 'chromium') {
          assert.equal(await page.locator('#best').textContent(), score)
          assert.equal(await page.locator('#sound').getAttribute('aria-label'), 'Enable sound')
        }
      }
      if (width === 1024 && (base.startsWith('http') || name === 'chromium')) {
        // A second tab beats the first tab's cached score mid-run.
        const second = await page.context().newPage()
        await second.goto(base)
        await second.evaluate(() => localStorage.setItem('margins.best', '200'))
        await second.close()
        if (await page.locator('#proceed').isVisible()) await press('proceed')
        await page.locator('[data-screen="end"]').waitFor({ timeout: 11000 })
        assert.equal(await page.evaluate(() => localStorage.getItem('margins.best')), '200')
        assert.match(await page.locator('#summary').textContent(), /Best 200 m/)
      }
      if (width === 768) {
        await page.setViewportSize({ width: 1024, height: 768 })
        await page.waitForFunction(() => document.querySelector('#game').clientWidth === 1024)
        await page.keyboard.press('Escape')
        await screen('paused')
        const distance = await page.locator('#meters').textContent()
        await page.waitForTimeout(350)
        assert.equal(await page.locator('#meters').textContent(), distance)
        await press('proceed')
        await screen('run')
        await page.evaluate(() => window.dispatchEvent(new Event('blur')))
        await screen('paused')
      }
      if (width === 1366) {
        if ((await page.locator('#sound').getAttribute('aria-label')) === 'Enable sound')
          await press('sound')
        await press('play')
        // Both early obstacles are low on this seeded page.
        await page.keyboard.down('Space')
        await page.waitForFunction(
          () => parseInt(document.querySelector('#meters').textContent) >= 6,
        )
        await page.keyboard.down('ArrowUp')
        await page.waitForFunction(
          () => document.querySelector('#subject').textContent === 'Flight',
          null,
          { timeout: 15500 },
        )
        await page.keyboard.up('ArrowUp')
        await page.waitForTimeout(990)
        await shot('flight')
        await page.keyboard.up('Space')
        await page.waitForTimeout(1840)
        await page.keyboard.down('Space')
        await page.waitForFunction(
          () => document.querySelector('#subject').textContent === 'Geometry',
        )
        // Climbing through landing must not draw the next bridge.
        await page.waitForTimeout(430)
        assert.equal(await page.locator('#lead').evaluate((el) => el.style.transform), 'scaleX(1)')
        await page.keyboard.up('Space')
        await shot('landed')
        await page.locator('[data-screen="end"]').waitFor()
        await page.waitForTimeout(500)
        await shot('route')
        await press('proceed')
        await page.keyboard.press('Escape')
        await screen('paused')
        await press('restart')
        await screen('ready')
      }
      await context.close()
      console.log(name, width, height, 'passed')
    }
  } finally {
    await browser.close()
  }
}
assert.deepEqual(errors, [])
