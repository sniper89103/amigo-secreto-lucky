<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { supabase } from '../lib/supabase'
import { CHANNEL_NAME } from '../lib/presentation'

const checking = ref(true)
const isAdmin = ref(false)
const list = ref([])
const current = ref(null) // { id, name, clue }
const phase = ref('idle') // idle | clue | revealed
const message = ref('')
const busy = ref(false)
let channel = null

async function loadList() {
  const { data, error } = await supabase.rpc('present_list')
  if (error) {
    message.value = error.message
    return
  }
  list.value = data
}

function openStage() {
  window.open(`${location.origin}${location.pathname}#/escenario`, 'escenario-lucky')
}

async function startTurn(p) {
  message.value = ''
  busy.value = true
  const { data, error } = await supabase.rpc('present_clue', { p_giver: p.pid })
  busy.value = false
  if (error) {
    message.value = error.message
    return
  }
  current.value = { id: p.pid, name: data.giver_name, clue: data.clue }
  phase.value = 'clue'
  channel.postMessage({ type: 'clue', name: data.giver_name, clue: data.clue })
}

async function reveal() {
  message.value = ''
  busy.value = true
  const { data, error } = await supabase.rpc('present_reveal', { p_giver: current.value.id })
  busy.value = false
  if (error) {
    message.value = error.message
    return
  }
  channel.postMessage({ type: 'reveal', receiver: data })
  phase.value = 'revealed'
  await loadList()
}

function nextTurn() {
  current.value = null
  phase.value = 'idle'
  channel.postMessage({ type: 'idle' })
}

onMounted(async () => {
  channel = new BroadcastChannel(CHANNEL_NAME)
  const { data } = await supabase.auth.getSession()
  if (data.session) {
    const { data: ok } = await supabase.rpc('is_admin')
    isAdmin.value = ok === true
    if (isAdmin.value) await loadList()
  }
  checking.value = false
})

onBeforeUnmount(() => channel?.close())
</script>

<template>
  <main>
    <h1>🎬 Control de la presentación</h1>

    <p v-if="checking">Cargando...</p>

    <section v-else-if="!isAdmin">
      <p>Primero inicia sesión como administrador.</p>
      <RouterLink to="/admin">Ir al login del admin</RouterLink>
    </section>

    <section v-else>
      <button @click="openStage">📺 Abrir pantalla de la TV</button>
      <p>Arrastra esa ventana a la TV y presiona F11 para pantalla completa.</p>

      <p v-if="message" role="alert">{{ message }}</p>

      <!-- Turno actual -->
      <div v-if="current">
        <h2>Turno de {{ current.name }}</h2>
        <p>Pista que ve el público: {{ current.clue }}</p>

        <button v-if="phase === 'clue'" :disabled="busy" @click="reveal">
          🎁 ¡REVELAR AMIGO SECRETO!
        </button>
        <template v-else>
          <p>✅ Revelado en la TV.</p>
          <button @click="nextTurn">Siguiente participante</button>
        </template>
      </div>

      <!-- Lista -->
      <h2>Participantes</h2>
      <ul>
        <li v-for="p in list" :key="p.pid">
          {{ p.pname }} {{ p.done ? '✅' : '' }}
          <button :disabled="p.done || busy || phase === 'revealed'" @click="startTurn(p)">
            Presentar
          </button>
        </li>
      </ul>
    </section>
  </main>
</template>