<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

/** Lightweight canvas confetti. Call `fire()` via a template ref. */
const canvas = ref<HTMLCanvasElement | null>(null)
const active = ref(false)

interface Piece {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  rot: number
  vr: number
  color: string
  shape: 0 | 1
}

const COLORS = ['#8b9cff', '#5cc8ff', '#a29bfe', '#48dbfb', '#1dd1a1', '#fd79a8', '#feca57']
let pieces: Piece[] = []
let frame = 0

function fire(originX = 0.5, originY = 0.35) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const el = canvas.value
  if (!el) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  el.width = window.innerWidth * dpr
  el.height = window.innerHeight * dpr
  const ctx = el.getContext('2d')!
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const ox = window.innerWidth * originX
  const oy = window.innerHeight * originY
  for (let i = 0; i < 160; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 4 + Math.random() * 9
    pieces.push({
      x: ox,
      y: oy,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 6,
      size: 5 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      color: COLORS[i % COLORS.length]!,
      shape: Math.random() < 0.5 ? 0 : 1,
    })
  }
  active.value = true
  cancelAnimationFrame(frame)
  const tick = () => {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
    pieces = pieces.filter((p) => p.y < window.innerHeight + 40)
    for (const p of pieces) {
      p.vy += 0.28
      p.vx *= 0.985
      p.vy *= 0.985
      p.x += p.vx
      p.y += p.vy
      p.rot += p.vr
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(p.rot)
      ctx.fillStyle = p.color
      if (p.shape === 0) ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
      else {
        ctx.beginPath()
        ctx.arc(0, 0, p.size / 2.5, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()
    }
    if (pieces.length) frame = requestAnimationFrame(tick)
    else active.value = false
  }
  frame = requestAnimationFrame(tick)
}

onBeforeUnmount(() => cancelAnimationFrame(frame))
defineExpose({ fire })
</script>

<template>
  <canvas v-show="active" ref="canvas" class="confetti" aria-hidden="true" />
</template>

<style scoped>
.confetti {
  position: fixed;
  inset: 0;
  width: 100vw;
  height: 100vh;
  z-index: 100;
  pointer-events: none;
}
</style>
