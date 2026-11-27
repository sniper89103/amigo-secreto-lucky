<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'

const props = defineProps({
  names: { type: Array, required: true }, // [{ id, full_name }]
  targetId: { type: String, required: true },
})
const emit = defineEmits(['done'])

const COLORS = ['#c0392b', '#1e8449', '#d4a017']
const EXTRA_COLOR = '#1f618d' // evita dos rebanadas iguales juntas

const rotation = ref(0)
const spinning = ref(false)
const finished = ref(false)
const liveName = ref('')
const wheelEl = ref(null)
let rafId = null

const n = computed(() => props.names.length)
const slice = computed(() => 360 / n.value)

function colorFor(i) {
  if (i === n.value - 1 && n.value % 3 === 1) return EXTRA_COLOR
  return COLORS[i % 3]
}

const gradient = computed(() => {
  const stops = props.names.map(
    (_, i) => `${colorFor(i)} ${i * slice.value}deg ${(i + 1) * slice.value}deg`
  )
  return `conic-gradient(from 0deg, ${stops.join(', ')})`
})

const labels = computed(() =>
  props.names.map((p, i) => ({
    id: p.id,
    text: p.full_name.split(' ').slice(0, 2).join(' '),
    angle: i * slice.value + slice.value / 2,
  }))
)

const fontK = computed(() =>
  Math.min(0.045, ((2 * Math.PI * 0.2) / n.value) * 0.7)
)

// Lee el ángulo actual de la rueda mientras gira
function currentTheta() {
  if (!wheelEl.value) return 0
  const t = getComputedStyle(wheelEl.value).transform
  const match = t && t.match(/matrix\(([^)]+)\)/)
  if (!match) return 0
  const [a, b] = match[1].split(',').map(Number)
  return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360
}

function tick() {
  const pointerAngle = (360 - currentTheta()) % 360
  const idx = Math.floor(pointerAngle / slice.value) % n.value
  liveName.value = props.names[idx]?.full_name ?? ''
  rafId = requestAnimationFrame(tick)
}

function spin() {
  if (spinning.value) return
  const idx = props.names.findIndex((p) => p.id === props.targetId)
  if (idx === -1) {
    emit('done')
    return
  }
  const jitter = (Math.random() - 0.5) * slice.value * 0.7
  const centerAngle = idx * slice.value + slice.value / 2
  spinning.value = true
  rotation.value = 360 * 6 + (360 - centerAngle - jitter)
  rafId = requestAnimationFrame(tick)
}

function onEnd() {
  if (!spinning.value) return
  cancelAnimationFrame(rafId)
  spinning.value = false
  finished.value = true
  liveName.value =
    props.names.find((p) => p.id === props.targetId)?.full_name ?? ''
  emit('done')
}

onBeforeUnmount(() => cancelAnimationFrame(rafId))
</script>

<template>
  <div class="roulette">
    <div class="pointer">▼</div>

    <div
      ref="wheelEl"
      class="wheel"
      :style="{ background: gradient, transform: `rotate(${rotation}deg)` }"
      @transitionend="onEnd"
    >
      <span
        v-for="l in labels"
        :key="l.id"
        class="label"
        :style="{
          '--k': fontK,
          transform: `rotate(${l.angle - 90}deg) translate(calc(var(--size) * 0.2), -50%)`,
        }"
      >
        {{ l.text }}
      </span>
    </div>

    <div class="hub">🎁</div>

    <p class="live">{{ liveName || '¿A quién te tocará?' }}</p>

    <button v-if="!spinning && !finished" class="spin-btn" @click="spin">
      ¡GIRAR!
    </button>
  </div>
</template>

<style scoped>
.roulette {
  --size: min(88vw, 420px);
  position: relative;
  width: var(--size);
  margin: 0 auto;
  text-align: center;
}
.wheel {
  position: relative;
  width: var(--size);
  height: var(--size);
  border-radius: 50%;
  border: 6px solid #d4a017;
  box-sizing: border-box;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.35);
  transition: transform 7s cubic-bezier(0.12, 0.6, 0.08, 1);
}
.label {
  position: absolute;
  left: 50%;
  top: 50%;
  width: calc(var(--size) * 0.27);
  transform-origin: 0 0;
  color: #fff;
  font-size: calc(var(--size) * var(--k));
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
}
.pointer {
  position: absolute;
  top: -18px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 2;
  font-size: 2.2rem;
  color: #f1c40f;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.5);
}
.hub {
  position: absolute;
  top: calc(var(--size) / 2);
  left: 50%;
  transform: translate(-50%, -50%);
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  font-size: 1.6rem;
  background: #fff;
  border: 4px solid #d4a017;
  border-radius: 50%;
}
.live {
  margin: 1.2rem 0 0.6rem;
  font-size: 1.3rem;
  font-weight: 700;
  min-height: 1.6em;
}
.spin-btn {
  padding: 0.8rem 2rem;
  font-size: 1.2rem;
  font-weight: 700;
  color: #fff;
  background: #c0392b;
  border: none;
  border-radius: 999px;
  cursor: pointer;
}
</style>