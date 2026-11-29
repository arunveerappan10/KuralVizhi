import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = new URL(process.env.TEST_BASE_URL || 'http://localhost:3000')
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(base.hostname), 'Use a local test server')
const browser = await chromium.launch()
const errors = []

function studentButton(page, name) {
  return page.locator('.sw-reader, .sw-library').getByRole('button', { name, exact: true })
}

function demoCard(page, title) {
  return page.locator('.sw-lesson-card').filter({ has: page.locator('.sw-demo-label') })
    .filter({ has: page.getByRole('heading', { name: title, exact: true }) })
}

async function highlightedObject(page) {
  return page.locator('.sw-board-surface g[aria-pressed="true"]').getAttribute('aria-label')
}

async function checkMobileHome(page) {
  await page.goto(base.href)
  await page.getByRole('link', { name: 'KuralVizhi AI overview', exact: true }).waitFor()
  await page.evaluate(() => document.fonts.ready)
  const bounds = await page.locator('.hero').evaluate(hero => {
    const illustration = hero.querySelector('.chalk-diagram')
    const quotation = Array.from(illustration.querySelectorAll('text')).find(el => el.textContent.includes('this angle'))
    const brand = document.querySelector('.mobile-brand')
    const edges = el => {
      const { top, right, bottom, left, width, height } = el.getBoundingClientRect()
      return { top, right, bottom, left, width, height }
    }
    return {
      hero: edges(hero), illustration: edges(illustration), callout: edges(quotation.parentElement),
      brand: edges(brand), viewport: { top: 0, left: 0, right: innerWidth, bottom: innerHeight },
    }
  })
  function inside(inner, outer, label) {
    assert.ok(inner.width > 0 && inner.height > 0, label + ' has visible dimensions')
    assert.ok(inner.top >= outer.top - 1 && inner.left >= outer.left - 1 &&
      inner.right <= outer.right + 1 && inner.bottom <= outer.bottom + 1, label + ' fits within its container')
  }
  inside(bounds.brand, bounds.viewport, 'Mobile product branding')
  inside(bounds.illustration, bounds.hero, 'Mobile hero illustration')
  inside(bounds.callout, bounds.hero, 'Spoken-reference callout')
  console.log('PASS · mobile home displays the brand, complete lesson diagram and its spoken-reference callout')
}

async function checkLibraryAndAlgebra(page) {
  await page.getByRole('link', { name: 'Student Workspace', exact: true }).click()
  await page.getByRole('heading', { name: 'Lesson library', exact: true }).waitFor()
  await page.getByRole('searchbox', { name: 'Search lessons' }).fill('Triangles')
  await demoCard(page, 'Right-Angled Triangles').waitFor()
  assert.equal(await demoCard(page, 'Linear Equations').count(), 0)
  await studentButton(page, 'Clear search').click()
  await demoCard(page, 'Linear Equations').getByRole('button', { name: 'Open lesson: Linear Equations' }).click()
  await page.getByText('Voice input unavailable', { exact: true }).waitFor()
  await studentButton(page, 'Which number was moved?').click()
  await page.locator('.sw-evidence blockquote').filter({ hasText: 'Move this number to the other side.' }).waitFor()
  assert.equal(await highlightedObject(page), '7')
  assert.match(await page.locator('.sw-evidence-meta').innerText(), /00:06/)
  await studentButton(page, 'Show on board · 7').click()
  assert.ok(await page.locator('.sw-board-panel').evaluate(el => document.activeElement === el))
  await studentButton(page, 'Why did the teacher subtract seven?').click()
  assert.match(await page.locator('.sw-evidence blockquote').innerText(), /Subtract seven from both sides/)
  assert.match(await page.locator('.sw-board-footer').innerText(), /Subtract from both sides/)
  await studentButton(page, 'What happened in the previous step?').click()
  assert.match(await page.locator('.sw-board-footer').innerText(), /Original equation/)
  await page.locator('.sw-step').filter({ hasText: 'Board erased' }).click()
  assert.equal(await page.locator('.sw-board-surface g.board-object').count(), 0)
  await studentButton(page, 'தமிழ்').click()
  await studentButton(page, 'அசல் சமன்பாட்டைக் காட்டு.').click()
  assert.match(await page.locator('.sw-evidence blockquote').innerText(), /தொடக்கச் சமன்பாடு/)
  assert.equal(await page.locator('.sw-board-surface g.board-object').count(), 5)
  await page.locator('.sw-original summary').click()
  assert.match(await page.locator('.sw-original p').innerText(), /starting equation/)
  await studentButton(page, 'English').click()
  const input = page.getByRole('textbox', { name: 'Your question', exact: true })
  await input.fill('Who wrote Hamlet?')
  await input.press('Enter')
  await page.getByText('No explanation for this question was found in the saved lesson evidence.').waitFor()
  assert.equal(await page.locator('.sw-board-surface g[aria-pressed="true"]').count(), 0)
  console.log('PASS · library filtering, target and timestamp, earlier board, bilingual evidence after erasure, unknown-question fallback')
}

async function checkGeometryAndAccessibility(page) {
  await studentButton(page, 'Lesson library').click()
  await demoCard(page, 'Right-Angled Triangles').getByRole('button', { name: 'Open lesson: Right-Angled Triangles' }).click()
  await studentButton(page, 'Where is the right angle?').click()
  assert.equal(await highlightedObject(page), 'Right angle at B')
  await studentButton(page, 'Which side is the hypotenuse?').click()
  assert.equal(await highlightedObject(page), 'Hypotenuse AC')
  await studentButton(page, 'தமிழ்').click()
  await studentButton(page, 'கர்ணம் எது?').click()
  assert.match(await page.locator('.sw-evidence blockquote').innerText(), /கர்ணம்/)
  assert.equal(await highlightedObject(page), 'கர்ணம் AC')
  assert.match(await page.locator('.sw-board-surface desc').textContent(), /ஐந்து அலகுகள்/)
  await page.setViewportSize({ width: 390, height: 844 })
  await studentButton(page, 'செங்கோணம் எங்கே உள்ளது?').click()
  assert.match(await page.locator('.sw-evidence blockquote').innerText(), /தொண்ணூறு/)
  assert.equal(await highlightedObject(page), 'B முனையில் செங்கோணம்')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Mobile reader fits screen width')
  await page.getByRole('button', { name: 'Open navigation', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'அணுகல் வசதிகள்', exact: true }).click()
  await dialog.getByRole('checkbox').check()
  await dialog.getByRole('button', { name: 'மிகப் பெரியது', exact: true }).click()
  await dialog.getByRole('button', { name: 'Close dialog', exact: true }).click()
  assert.equal(await page.locator('html').getAttribute('data-contrast'), 'high')
  assert.equal(await page.locator('html').evaluate(el => getComputedStyle(el).fontSize), '20px')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Enlarged mobile reader fits screen width')
  const step = page.locator('.sw-step').last()
  await step.focus()
  await page.keyboard.press('Enter')
  assert.equal(await step.getAttribute('aria-current'), 'step')
  console.log('PASS · right angle, hypotenuse, Tamil questions, mobile high contrast and enlarged text, keyboard timeline')
}

async function checkVoiceControls() {
  const context = await browser.newContext()
  // Deterministic browser callbacks allow checking the controls without opening a microphone.
  await context.addInitScript(() => {
    class Dictation {
      start() {
        setTimeout(() => {
          this.onresult?.({ results: [[{ transcript: 'Which number was moved?' }]] })
          this.onend?.()
        }, 50)
      }
      abort() {}
    }
    Object.defineProperty(window, 'SpeechRecognition', { value: Dictation, configurable: true })
    window.speechSynthesis.getVoices = () => []
    window.speechSynthesis.speak = utterance => {
      window.testSpokenText = [...(window.testSpokenText || []), utterance.text]
    }
    window.speechSynthesis.cancel = () => { window.testSpeechStops = (window.testSpeechStops || 0) + 1 }
  })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(10000)
  await page.goto(new URL('/#/student/demo-linear', base).href)
  await studentButton(page, 'Use voice').click()
  await page.waitForFunction(() => document.querySelector('.sw-question-form textarea')?.value === 'Which number was moved?')
  await studentButton(page, 'Submit question').click()
  await studentButton(page, 'Read aloud').click()
  assert.match(await page.evaluate(() => window.testSpokenText[0]), /Move this number.*board object is 7/)
  await studentButton(page, 'Stop reading').click()
  await studentButton(page, 'Read again').click()
  assert.equal(await page.evaluate(() => window.testSpokenText.length), 2)
  assert.equal(await page.evaluate(() => window.testSpeechStops), 1)
  await context.close()
  console.log('PASS · simulated Web Speech dictation, editable question, spoken evidence and target, stop and replay')
}

try {
  // Temporary contexts isolate all app preferences and leave the local lesson collection untouched.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
  await context.addInitScript(() => {
    for (const property of ['SpeechRecognition', 'webkitSpeechRecognition']) {
      Object.defineProperty(window, property, { configurable: true, value: undefined })
    }
  })
  const page = await context.newPage()
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(10000)
  await checkMobileHome(page)
  await page.setViewportSize({ width: 1440, height: 1000 })
  await checkLibraryAndAlgebra(page)
  await checkGeometryAndAccessibility(page)
  await context.close()
  await checkVoiceControls()
  assert.deepEqual(errors, [], 'Unexpected browser errors')
} finally {
  await browser.close()
}
