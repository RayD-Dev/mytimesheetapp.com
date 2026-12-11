<script setup lang="ts">
// FR-20 signature set-up: type a name and pick a style, or draw it. Emits one value holding
// image, kind, text and style together (C-12); the pages call the API.
import SignaturePad from 'signature_pad'
import { nextTick, ref, watch } from 'vue'
import { pngBase64FromDataUrl, renderTypedNameAsPngBase64 } from './image'
import SignatureText from './SignatureText.vue'
import { defaultStyle, maxTypedTextLength, signatureStyles, type SignatureStyle, type SignatureValue } from './types'

const props = defineProps<{ name: string; actionLabel?: string; cancellable?: boolean; initialStyle?: SignatureStyle }>()
const emit = defineEmits<{ done: [signature: SignatureValue]; cancel: []; invalid: [] }>()

const mode = ref<'type' | 'draw'>('type')
const typedText = ref(props.name)
const selectedStyle = ref<SignatureStyle>(props.initialStyle ?? defaultStyle)
const typedNameError = ref('')
const drawingError = ref('')

const nameInput = ref<{ inputRef: HTMLInputElement | null }>()
const drawingCanvas = ref<HTMLCanvasElement>()
const hasDrawing = ref(false)
let signaturePad: SignaturePad | undefined

// Every stroke is the same width, so min and max are equal.
const strokeWidth = 2.5

// Makes the canvas as many pixels as the screen has, so the lines are not blurry.
function matchCanvasPixelsToScreen(canvas: HTMLCanvasElement) {
  const pixelRatio = window.devicePixelRatio || 1
  canvas.width = canvas.clientWidth * pixelRatio
  canvas.height = canvas.clientHeight * pixelRatio
  canvas.getContext('2d')?.scale(pixelRatio, pixelRatio)
}

// A new blank canvas, and a new pad on it, every time the person switches to "Draw it".
watch(drawingCanvas, (canvas, _previousCanvas, onCleanup) => {
  if (!canvas) return
  hasDrawing.value = false
  matchCanvasPixelsToScreen(canvas)
  const pad = new SignaturePad(canvas, { minWidth: strokeWidth, maxWidth: strokeWidth, dotSize: strokeWidth, penColor: '#000' })
  pad.addEventListener('beginStroke', () => { drawingError.value = '' })
  pad.addEventListener('endStroke', () => { hasDrawing.value = !pad.isEmpty() })
  signaturePad = pad
  onCleanup(() => { pad.off(); signaturePad = undefined })
})

function clearDrawing() {
  signaturePad?.clear()
  hasDrawing.value = false
}

const focusNameInput = () => nameInput.value?.inputRef?.focus()
const focusDrawingCanvas = () => drawingCanvas.value?.focus()

async function reportInvalid(focusInvalidField: () => void) {
  emit('invalid')
  await nextTick()
  focusInvalidField()
}

async function submitTyped() {
  const name = typedText.value.trim()
  if (!name) {
    typedNameError.value = 'Type your name as you sign it.'
    return reportInvalid(focusNameInput)
  }
  const fontFamily = signatureStyles.find((option) => option.style === selectedStyle.value)?.family ?? ''
  const image = await renderTypedNameAsPngBase64(name, fontFamily)
  if (!image) {
    typedNameError.value = 'Your signature could not be made. Try again.'
    return reportInvalid(focusNameInput)
  }
  emit('done', { kind: 'typed', image, text: name, style: selectedStyle.value })
}

function submitDrawn() {
  if (!signaturePad || signaturePad.isEmpty()) {
    drawingError.value = 'Draw your signature in the box.'
    return reportInvalid(focusDrawingCanvas)
  }
  // The pad is third-party code: check what it gives back before it leaves this component.
  const image = pngBase64FromDataUrl(signaturePad.toDataURL('image/png'))
  if (!image) {
    drawingError.value = 'Your drawing is too large to save. Clear it and draw again.'
    return reportInvalid(focusDrawingCanvas)
  }
  emit('done', { kind: 'drawn', image })
}

const styleBorderClasses = (style: SignatureStyle) =>
  style === selectedStyle.value ? 'border-ink bg-paper' : 'border-rule hover:border-control-border'

const submit = () => (mode.value === 'type' ? submitTyped() : submitDrawn())
</script>

<template>
  <div>
    <UFieldGroup
      role="group"
      aria-label="How to make your signature"
    >
      <UButton
        color="neutral"
        :variant="mode === 'type' ? 'solid' : 'outline'"
        :aria-pressed="mode === 'type'"
        class="h-11 md:h-9"
        @click="mode = 'type'"
      >
        Type it
      </UButton>
      <UButton
        color="neutral"
        :variant="mode === 'draw' ? 'solid' : 'outline'"
        :aria-pressed="mode === 'draw'"
        class="h-11 md:h-9"
        @click="mode = 'draw'"
      >
        Draw it
      </UButton>
    </UFieldGroup>

    <div
      v-if="mode === 'type'"
      class="mt-4"
    >
      <UFormField
        label="Your name as you sign it"
        :error="typedNameError"
      >
        <UInput
          ref="nameInput"
          v-model="typedText"
          :maxlength="maxTypedTextLength"
          size="xl"
          class="w-full max-w-sm"
          :ui="{ base: 'h-11 md:h-9' }"
          @update:model-value="typedNameError = ''"
        />
      </UFormField>
      <fieldset class="mt-5 max-w-sm min-w-0">
        <legend class="text-sm font-medium">
          Choose a style
        </legend>
        <div class="mt-2 grid grid-cols-1 gap-2">
          <label
            v-for="option in signatureStyles"
            :key="option.style"
            :class="['flex min-h-14 min-w-0 cursor-pointer items-center gap-3 rounded-sm border px-3 py-1', styleBorderClasses(option.style)]"
          >
            <input
              v-model="selectedStyle"
              type="radio"
              name="signature-style"
              :value="option.style"
              class="size-6 shrink-0 accent-accent"
              :aria-label="option.label"
            >
            <SignatureText
              :text="typedText"
              :family="option.family"
              class="min-w-0 flex-1"
            />
          </label>
        </div>
      </fieldset>
    </div>

    <div
      v-else
      class="mt-4"
    >
      <p class="text-sm text-ink-muted">
        Sign with your finger or mouse.
      </p>
      <div class="relative mt-2">
        <canvas
          ref="drawingCanvas"
          :class="['block h-40 w-full touch-none border bg-sheet', drawingError ? 'border-danger' : 'border-control-border']"
          aria-label="Signature drawing area"
          :aria-invalid="drawingError ? 'true' : undefined"
          tabindex="-1"
        />
        <span class="pointer-events-none absolute right-3 bottom-8 left-3 border-b border-rule" />
      </div>
      <p
        v-if="drawingError"
        class="mt-1 flex items-start gap-2 text-sm text-danger"
      >
        <UIcon
          name="i-lucide-circle-alert"
          class="mt-0.5 size-4 shrink-0"
        /> {{ drawingError }}
      </p>
      <UButton
        color="neutral"
        variant="link"
        class="-ml-2.5 h-11"
        :disabled="!hasDrawing"
        @click="clearDrawing"
      >
        Clear drawing
      </UButton>
    </div>

    <div class="mt-4 flex flex-wrap gap-3">
      <UButton
        color="neutral"
        variant="outline"
        size="xl"
        class="h-11 justify-center md:h-9"
        @click="submit"
      >
        {{ actionLabel ?? 'Use this signature' }}
      </UButton>
      <UButton
        v-if="cancellable"
        color="neutral"
        variant="ghost"
        size="xl"
        class="h-11 justify-center md:h-9"
        @click="emit('cancel')"
      >
        Cancel
      </UButton>
    </div>
  </div>
</template>
