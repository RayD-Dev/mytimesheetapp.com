<script setup lang="ts">
// A typed signature on one line; the text shrinks (32px down to 20px) until it fits.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import './fonts.css'
import { largestFontSize, largestFontSizeThatFits } from './fontSize'
import { measureTextWidth } from './image'

const props = defineProps<{ text: string; family: string }>()

const lineElement = ref<HTMLElement>()
const availableWidth = ref(0)
let resizeObserver: ResizeObserver | undefined

const readAvailableWidth = () => { availableWidth.value = lineElement.value?.clientWidth ?? 0 }
onMounted(() => {
  readAvailableWidth()
  resizeObserver = new ResizeObserver(readAvailableWidth)
  if (lineElement.value) resizeObserver.observe(lineElement.value)
  // The script fonts load late and change the text width.
  void document.fonts.ready.then(readAvailableWidth)
})
onBeforeUnmount(() => resizeObserver?.disconnect())

const fontSize = computed(() => {
  const widthNotMeasuredYet = availableWidth.value === 0
  if (widthNotMeasuredYet) return largestFontSize
  const textWidthAt = (candidateFontSize: number) => measureTextWidth(props.text, props.family, candidateFontSize)
  return largestFontSizeThatFits(textWidthAt, availableWidth.value)
})
</script>

<template>
  <div
    ref="lineElement"
    class="min-w-0"
  >
    <span
      class="block h-10 truncate whitespace-nowrap leading-10"
      :style="{ fontFamily: family, fontSize: `${fontSize}px` }"
    >{{ text }}</span>
  </div>
</template>
