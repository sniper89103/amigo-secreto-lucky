<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const canvas = ref(null)
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

let ctx = null
let rafId = null
let flakes = []
let w = 0
let h = 0
let t = 0

function makeFlake() {
  const r = 1 + Math.random() * 3
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    r,
    speed: 0.4 + r * 0.35,
    phase: Math.random() * Math.PI * 2,
  }
}

function resize() {
  const dpr = window.devicePixelRatio || 1
  w = window.innerWidth
  h = window.innerHeight
  canvas.value.width = w * dpr
  canvas.value.height = h * dpr
  canvas.value.style.width = `${w}px`
  canvas.value.style.height = `${h}px`
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const count = Math.min(140, Math.floor((w * h) / 12000))
  flakes = Array.from({ length: count }, makeFlake)
}

function frame() {
  t += 0.01
  ctx.clearRect(0, 0, w, h)
  for (const f of flakes) {
    f.y += f.speed
    f.x += Math.sin(t + f.phase) * 0.4
    if (f.y > h + 5) {
      f.y = -5
      f.x = Math.random() * w
    }
    ctx.beginPath()
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + f.r / 8})`
    ctx.fill()
  }
  rafId = requestAnimationFrame(frame)
}

onMounted(() => {
  if (reduceMotion) return
  ctx = canvas.value.getContext('2d')
  resize()
  window.addEventListener('resize', resize)
  rafId = requestAnimationFrame(frame)
})

onBeforeUnmount(() => {
  cancelAnimationFrame(rafId)
  window.removeEventListener('resize', resize)
})
</script>

<template>
  <canvas ref="canvas" class="snow" aria-hidden="true"></canvas>
</template>

<style scoped>
.snow {
  position: fixed;
  inset: 0;
  z-index: 20;
  pointer-events: none;
}
</style>