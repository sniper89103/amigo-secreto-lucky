<script setup>
import { ref, onBeforeUnmount } from 'vue'

const audio = new Audio(`${import.meta.env.BASE_URL}audio/navidad.mp3`)
audio.loop = true
audio.volume = 0.35

const playing = ref(false)
const missing = ref(false)

audio.addEventListener('error', () => {
  missing.value = true
  playing.value = false
})

async function toggle() {
  if (playing.value) {
    audio.pause()
    playing.value = false
    return
  }
  try {
    await audio.play()
    playing.value = true
  } catch {
    missing.value = true
  }
}

onBeforeUnmount(() => audio.pause())
</script>

<template>
  <button class="audio-btn" @click="toggle">
    {{ missing ? '🎵 Falta el archivo de música' : playing ? '🔊 Música' : '🔇 Música' }}
  </button>
</template>

<style scoped>
.audio-btn {
  position: fixed;
  top: 12px;
  right: 12px;
  z-index: 30;
  margin: 0;
  background: rgba(0, 0, 0, 0.55);
  border: 1px solid rgba(255, 255, 255, 0.3);
}
</style>