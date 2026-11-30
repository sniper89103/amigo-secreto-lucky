<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import confetti from 'canvas-confetti'
import { CHANNEL_NAME } from '../lib/presentation'

const screen = ref('idle') // idle | clue | countdown | revealed
const name = ref('')
const clue = ref('')
const count = ref(3)
const receiver = ref(null)
let channel = null
let timer = null
let confettiTimer = null

const initials = computed(() =>
  (receiver.value?.full_name ?? '')
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
)

function clearTimers() {
  clearInterval(timer)
  clearInterval(confettiTimer)
}

function launchConfetti() {
  const end = Date.now() + 4000
  confettiTimer = setInterval(() => {
    if (Date.now() > end) {
      clearInterval(confettiTimer)
      return
    }
    confetti({ particleCount: 60, angle: 60, spread: 70, origin: { x: 0, y: 0.8 } })
    confetti({ particleCount: 60, angle: 120, spread: 70, origin: { x: 1, y: 0.8 } })
  }, 250)
}

function startReveal(r) {
  clearTimers()
  receiver.value = r
  screen.value = 'countdown'
  count.value = 3
  timer = setInterval(() => {
    count.value -= 1
    if (count.value <= 0) {
      clearInterval(timer)
      screen.value = 'revealed'
      launchConfetti()
    }
  }, 1000)
}

onMounted(() => {
  channel = new BroadcastChannel(CHANNEL_NAME)
  channel.onmessage = (e) => {
    const msg = e.data
    if (msg.type === 'clue') {
      clearTimers()
      name.value = msg.name
      clue.value = msg.clue
      screen.value = 'clue'
    } else if (msg.type === 'reveal') {
      startReveal(msg.receiver)
    } else if (msg.type === 'idle') {
      clearTimers()
      screen.value = 'idle'
    }
  }
})

onBeforeUnmount(() => {
  clearTimers()
  channel?.close()
})
</script>

<template>
  <div class="stage">
    <template v-if="screen === 'idle'">
      <h1>🎄 Presentación Navideña</h1>
      <p>Esperando al siguiente participante...</p>
    </template>

    <template v-else-if="screen === 'clue'">
      <p class="small">Nuestro siguiente participante es</p>
      <h1>{{ name }}</h1>
      <p class="big">
        Su amigo secreto es una persona que se caracteriza por {{ clue }}
      </p>
      <p class="small">¿Quién será? 🤔</p>
    </template>

    <template v-else-if="screen === 'countdown'">
      <p class="small">Su amigo secreto es...</p>
      <h1 class="count">{{ count }}</h1>
    </template>

    <template v-else>
      <p class="small">¡Su amigo secreto es!</p>
      <img v-if="receiver.photo_url" :src="receiver.photo_url" class="photo" alt="" />
      <div v-else class="photo initials">{{ initials }}</div>
      <h1>{{ receiver.full_name }}</h1>
    </template>
  </div>
</template>

<style scoped>
.stage {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.5rem;
  padding: 2rem;
  text-align: center;
  color: #fff;
  background: radial-gradient(circle at top, #1e8449, #0b3d2e);
}
h1 {
  margin: 0;
  font-size: clamp(2.5rem, 7vw, 6rem);
}
.count {
  font-size: clamp(8rem, 25vw, 18rem);
}
.big {
  max-width: 1100px;
  margin: 0;
  font-size: clamp(1.6rem, 3.5vw, 3rem);
}
.small {
  margin: 0;
  font-size: clamp(1.2rem, 2.5vw, 2rem);
}
.photo {
  width: min(40vh, 320px);
  height: min(40vh, 320px);
  border-radius: 50%;
  object-fit: cover;
  border: 8px solid #d4a017;
}
.initials {
  display: grid;
  place-items: center;
  font-size: 6rem;
  background: #c0392b;
}
</style>