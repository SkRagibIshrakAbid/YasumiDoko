<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useReducedMotion } from '@/composables/useTheme'

/**
 * The constellation background from the original site, rebuilt: DPR-aware, sized to
 * the screen, themed from CSS variables, paused when the tab is hidden, and still
 * (but drawn once) for people who prefer reduced motion.
 */
const props = defineProps<{ theme: 'light' | 'dark' }>()

const canvas = ref<HTMLCanvasElement | null>(null)
const reducedMotion = useReducedMotion()

interface Point {
  x: number
  y: number
  vx: number
  vy: number
}

const LINK = 120
let ctx: CanvasRenderingContext2D | null = null
let points: Point[] = []
let width = 0
let height = 0
let frame = 0
let dot = '139, 156, 255'
let line = '255, 255, 255'
const cursor = { x: -9999, y: -9999 }

function readColors() {
  const css = getComputedStyle(document.documentElement)
  dot = css.getPropertyValue('--particle').trim() || dot
  line = css.getPropertyValue('--particle-line').trim() || line
}

function resize() {
  const el = canvas.value
  if (!el) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = window.innerWidth
  height = window.innerHeight
  el.width = Math.round(width * dpr)
  el.height = Math.round(height * dpr)
  ctx = el.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  // Density scales with screen area: ~40 on a phone, ~110 on a big monitor.
  const target = Math.round(Math.min(120, Math.max(36, (width * height) / 14000)))
  while (points.length < target) {
    points.push({ x: Math.random() * width, y: Math.random() * height, vx: Math.random() * 0.7 - 0.35, vy: Math.random() * 0.7 - 0.35 })
  }
  points.length = target
  for (const p of points) {
    p.x = Math.min(p.x, width)
    p.y = Math.min(p.y, height)
  }
  if (reducedMotion.value) draw()
}

function step() {
  for (const p of points) {
    p.x += p.vx
    p.y += p.vy
    if (p.x < 0 || p.x > width) p.vx *= -1
    if (p.y < 0 || p.y > height) p.vy *= -1
  }
}

function link(ax: number, ay: number, bx: number, by: number, alpha: number) {
  ctx!.strokeStyle = `rgba(${line}, ${alpha})`
  ctx!.beginPath()
  ctx!.moveTo(ax, ay)
  ctx!.lineTo(bx, by)
  ctx!.stroke()
}

function draw() {
  if (!ctx) return
  ctx.clearRect(0, 0, width, height)
  ctx.lineWidth = 1
  const base = props.theme === 'light' ? 0.28 : 0.35
  for (let i = 0; i < points.length; i++) {
    const a = points[i]!
    for (let j = i + 1; j < points.length; j++) {
      const b = points[j]!
      const dx = a.x - b.x
      const dy = a.y - b.y
      if (Math.abs(dx) > LINK || Math.abs(dy) > LINK) continue
      const d = Math.hypot(dx, dy)
      if (d < LINK) link(a.x, a.y, b.x, b.y, (1 - d / LINK) * base)
    }
    const dc = Math.hypot(a.x - cursor.x, a.y - cursor.y)
    if (dc < LINK * 1.4) link(a.x, a.y, cursor.x, cursor.y, (1 - dc / (LINK * 1.4)) * base * 1.8)
  }
  ctx.fillStyle = `rgba(${dot}, 0.9)`
  for (const p of points) {
    ctx.beginPath()
    ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
}

function loop() {
  step()
  draw()
  frame = requestAnimationFrame(loop)
}

function start() {
  cancelAnimationFrame(frame)
  if (reducedMotion.value || document.hidden) draw()
  else frame = requestAnimationFrame(loop)
}

function onPointer(e: PointerEvent) {
  cursor.x = e.clientX
  cursor.y = e.clientY
  if (reducedMotion.value) draw()
}

function onLeave() {
  cursor.x = cursor.y = -9999
}

function onVisibility() {
  if (document.hidden) cancelAnimationFrame(frame)
  else start()
}

onMounted(() => {
  readColors()
  resize()
  start()
  window.addEventListener('resize', resize)
  window.addEventListener('pointermove', onPointer, { passive: true })
  document.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', onVisibility)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('resize', resize)
  window.removeEventListener('pointermove', onPointer)
  document.removeEventListener('pointerleave', onLeave)
  document.removeEventListener('visibilitychange', onVisibility)
})

watch(
  () => props.theme,
  () => {
    // Wait a frame for the new CSS variables to apply.
    requestAnimationFrame(() => {
      readColors()
      if (reducedMotion.value) draw()
    })
  },
)
watch(reducedMotion, start)
</script>

<template>
  <canvas ref="canvas" class="particles" aria-hidden="true" />
</template>

<style scoped>
.particles {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  z-index: -1;
  pointer-events: none;
}
</style>
