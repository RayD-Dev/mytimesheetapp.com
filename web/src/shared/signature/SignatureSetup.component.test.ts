import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import ui from '@nuxt/ui/vue-plugin'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import SignatureSetup from './SignatureSetup.vue'

// The stand-in for signature_pad: tests decide what was drawn and what the pad hands back.
const pads = vi.hoisted(() => {
  const padState = { createdPads: [] as FakePad[], dataUrlFromPad: '' }
  class FakePad {
    empty = true
    handlers: Record<string, () => void> = {}
    options: Record<string, unknown>
    constructor(_canvas: HTMLCanvasElement, options: Record<string, unknown>) {
      this.options = options
      padState.createdPads.push(this)
    }
    addEventListener(name: string, handler: () => void) { this.handlers[name] = handler }
    isEmpty() { return this.empty }
    clear() { this.empty = true }
    off() {}
    toDataURL() { return padState.dataUrlFromPad }
    stroke() {
      this.handlers.beginStroke?.()
      this.empty = false
      this.handlers.endStroke?.()
    }
  }
  return { padState, FakePad }
})
vi.mock('signature_pad', () => ({ default: pads.FakePad }))

const padState = pads.padState
const drawnPngBase64 = 'iVBORw0KGgoAAAANSUhEUg'
const typedPngBase64 = 'iVBORw0KGgoTYPED'

let elementWidth = 400
let wrapper: VueWrapper | undefined

beforeEach(() => {
  padState.createdPads = []
  padState.dataUrlFromPad = `data:image/png;base64,${drawnPngBase64}`
  elementWidth = 400
  // jsdom has no canvas: text is half the font size wide per character, and every render is a fixed PNG.
  const context = {
    font: '',
    fillStyle: '',
    textBaseline: '',
    scale: vi.fn(),
    fillText: vi.fn(),
    measureText(text: string) { return { width: text.length * 0.5 * Number.parseInt(this.font) } },
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D)
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(() => `data:image/png;base64,${typedPngBase64}`)
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => elementWidth)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { load: vi.fn().mockResolvedValue([]), ready: Promise.resolve() },
  })
})

afterEach(() => {
  wrapper?.unmount()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function mountSignatureSetup(props: Record<string, unknown> = {}) {
  wrapper = mount(SignatureSetup, { props: { name: 'Priya Ramaswamy', ...props }, global: { plugins: [ui] }, attachTo: document.body })
  return wrapper
}

const button = (signatureSetup: VueWrapper, name: string) => {
  const found = signatureSetup.findAll('button').find((b) => b.text() === name)
  if (!found) throw new Error(`No button "${name}"`)
  return found
}
const nameField = (signatureSetup: VueWrapper) => signatureSetup.get<HTMLInputElement>('input[type="text"]')
const radio = (signatureSetup: VueWrapper, label: string) => signatureSetup.get<HTMLInputElement>(`input[aria-label="${label}"]`)
const drawingArea = (signatureSetup: VueWrapper) => signatureSetup.get<HTMLCanvasElement>('canvas[aria-label="Signature drawing area"]')

async function startDrawing(signatureSetup: VueWrapper) {
  await button(signatureSetup, 'Draw it').trigger('click')
  await flushPromises()
  return padState.createdPads[0]!
}

it('emits image, kind, text and style together for a typed signature', async () => {
  const signatureSetup = mountSignatureSetup({ initialStyle: 2 })
  await nameField(signatureSetup).setValue('  Priya R  ')
  await button(signatureSetup, 'Use this signature').trigger('click')
  await flushPromises()
  expect(signatureSetup.emitted('done')).toEqual([[{ kind: 'typed', image: typedPngBase64, text: 'Priya R', style: 2 }]])
})

it('starts on Style 1 and changing the style changes the export', async () => {
  const signatureSetup = mountSignatureSetup()
  expect(radio(signatureSetup, 'Style 1').element.checked).toBe(true)
  await radio(signatureSetup, 'Style 3').setValue(true)
  await button(signatureSetup, 'Use this signature').trigger('click')
  await flushPromises()
  expect(signatureSetup.emitted('done')).toEqual([[{ kind: 'typed', image: typedPngBase64, text: 'Priya Ramaswamy', style: 3 }]])
})

it('uses the action label it is given and shows Cancel only when cancellable', async () => {
  const signatureSetup = mountSignatureSetup({ actionLabel: 'Save signature', cancellable: true })
  expect(button(signatureSetup, 'Save signature').exists()).toBe(true)
  await button(signatureSetup, 'Cancel').trigger('click')
  expect(signatureSetup.emitted('cancel')).toHaveLength(1)
  signatureSetup.unmount()
  expect(mountSignatureSetup().findAll('button').map((b) => b.text())).not.toContain('Cancel')
})

it('rejects a blank name: nothing emitted, message shown, field invalid and focused', async () => {
  const signatureSetup = mountSignatureSetup()
  await nameField(signatureSetup).setValue('   ')
  await button(signatureSetup, 'Use this signature').trigger('click')
  await flushPromises()
  expect(signatureSetup.emitted('done')).toBeUndefined()
  expect(signatureSetup.emitted('invalid')).toHaveLength(1)
  expect(signatureSetup.text()).toContain('Type your name as you sign it.')
  expect(nameField(signatureSetup).attributes('aria-invalid')).toBe('true')
  expect(document.activeElement).toBe(nameField(signatureSetup).element)
})

it('clears the name message when the person types', async () => {
  const signatureSetup = mountSignatureSetup({ name: '' })
  await button(signatureSetup, 'Use this signature').trigger('click')
  await flushPromises()
  await nameField(signatureSetup).setValue('P')
  expect(signatureSetup.text()).not.toContain('Type your name as you sign it.')
})

it('rejects a blank drawing: nothing emitted, message shown, canvas invalid and focused', async () => {
  const signatureSetup = mountSignatureSetup()
  await startDrawing(signatureSetup)
  await button(signatureSetup, 'Use this signature').trigger('click')
  await flushPromises()
  expect(signatureSetup.emitted('done')).toBeUndefined()
  expect(signatureSetup.emitted('invalid')).toHaveLength(1)
  expect(signatureSetup.text()).toContain('Draw your signature in the box.')
  expect(drawingArea(signatureSetup).attributes('aria-invalid')).toBe('true')
  expect(document.activeElement).toBe(drawingArea(signatureSetup).element)
})

it('uses a fixed 2.5px stroke and emits the drawn image as the record', async () => {
  const signatureSetup = mountSignatureSetup()
  const pad = await startDrawing(signatureSetup)
  expect(pad.options).toMatchObject({ minWidth: 2.5, maxWidth: 2.5 })
  pad.stroke()
  await button(signatureSetup, 'Use this signature').trigger('click')
  await flushPromises()
  expect(signatureSetup.emitted('done')).toEqual([[{ kind: 'drawn', image: drawnPngBase64 }]])
})

it('removes the drawing message when drawing starts, and Clear drawing empties the pad', async () => {
  const signatureSetup = mountSignatureSetup()
  const pad = await startDrawing(signatureSetup)
  expect(button(signatureSetup, 'Clear drawing').attributes('disabled')).toBeDefined()
  await button(signatureSetup, 'Use this signature').trigger('click')
  await flushPromises()
  pad.stroke()
  await flushPromises()
  expect(signatureSetup.text()).not.toContain('Draw your signature in the box.')
  await button(signatureSetup, 'Clear drawing').trigger('click')
  expect(pad.isEmpty()).toBe(true)
  expect(button(signatureSetup, 'Clear drawing').attributes('disabled')).toBeDefined()
})

it.each([
  ['not a PNG', 'data:image/jpeg;base64,/9j/4AAQ'],
  ['empty', ''],
  ['bytes that are not a PNG', 'data:image/png;base64,AAAAAAAAAAAA'],
])('does not emit a drawing the pad returns as %s', async (_label, dataUrl) => {
  const signatureSetup = mountSignatureSetup()
  const pad = await startDrawing(signatureSetup)
  pad.stroke()
  padState.dataUrlFromPad = dataUrl
  await button(signatureSetup, 'Use this signature').trigger('click')
  await flushPromises()
  expect(signatureSetup.emitted('done')).toBeUndefined()
  expect(signatureSetup.emitted('invalid')).toHaveLength(1)
  expect(drawingArea(signatureSetup).attributes('aria-invalid')).toBe('true')
})

it('does not emit a typed image that is not a PNG', async () => {
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:,')
  const signatureSetup = mountSignatureSetup()
  await button(signatureSetup, 'Use this signature').trigger('click')
  await flushPromises()
  expect(signatureSetup.emitted('done')).toBeUndefined()
  expect(signatureSetup.emitted('invalid')).toHaveLength(1)
  expect(button(signatureSetup, 'Use this signature').attributes('disabled')).toBeUndefined()
})

it('disables the button while the typed image renders, so a second click cannot submit twice', async () => {
  let finishFontLoad = () => {}
  const fontLoad = new Promise<FontFace[]>((resolve) => { finishFontLoad = () => resolve([]) })
  vi.mocked(document.fonts.load).mockReturnValueOnce(fontLoad)
  const signatureSetup = mountSignatureSetup()

  await button(signatureSetup, 'Use this signature').trigger('click')
  expect(button(signatureSetup, 'Use this signature').attributes('disabled')).toBeDefined()
  await button(signatureSetup, 'Use this signature').trigger('click')

  finishFontLoad()
  await flushPromises()
  expect(signatureSetup.emitted('done')).toHaveLength(1)
  expect(button(signatureSetup, 'Use this signature').attributes('disabled')).toBeUndefined()
})

it('gives switching to Draw it a blank pad each time', async () => {
  const signatureSetup = mountSignatureSetup()
  const first = await startDrawing(signatureSetup)
  first.stroke()
  await button(signatureSetup, 'Type it').trigger('click')
  await button(signatureSetup, 'Draw it').trigger('click')
  await flushPromises()
  expect(padState.createdPads).toHaveLength(2)
  expect(padState.createdPads[1]!.isEmpty()).toBe(true)
})

it('shrinks a long typed name in the style previews to fit, never below 20px', async () => {
  elementWidth = 100
  const signatureSetup = mountSignatureSetup({ name: 'Priya Ramaswamy-Kingsley' })
  await flushPromises()
  const sizes = signatureSetup.findAll('fieldset span').map((s) => (s.element as HTMLElement).style.fontSize)
  expect(sizes).toEqual(['20px', '20px', '20px'])
})
