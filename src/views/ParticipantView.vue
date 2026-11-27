<script setup>
import { ref, computed, onMounted } from 'vue'
import { supabase } from '../lib/supabase'
import { getDeviceId } from '../lib/device'
import WheelRoulette from '../components/WheelRoulette.vue'

const participants = ref([])
const selectedId = ref('')
const pin = ref('')
const loading = ref(false)
const error = ref('')
const result = ref(null)
const showResult = ref(false)

const ERROR_MESSAGES = {
  pin_invalid: 'PIN incorrecto.',
  locked: 'Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.',
  device_mismatch: 'Este perfil ya está en uso en otro dispositivo. Pide al administrador que lo libere.',
  draw_not_ready: 'El sorteo todavía no está listo. Vuelve más tarde.',
  invalid_credentials: 'Datos incorrectos.',
  device_invalid: 'No se pudo identificar tu dispositivo.',
  no_assignment: 'No hay asignación para este perfil. Avisa al administrador.',
}

// En la rueda no aparece tu propio nombre
const wheelNames = computed(() =>
  participants.value.filter((p) => p.id !== selectedId.value)
)

onMounted(async () => {
  const { data, error: err } = await supabase.rpc('list_participants')
  if (err) error.value = 'No se pudo cargar la lista. Intenta de nuevo.'
  else participants.value = data
})

async function reveal() {
  error.value = ''
  loading.value = true
  const { data, error: err } = await supabase.rpc('reveal_my_match', {
    p_participant_id: selectedId.value,
    p_pin: pin.value,
    p_device: getDeviceId(),
  })
  loading.value = false

  if (err) {
    error.value = 'Error de conexión. Intenta de nuevo.'
    return
  }
  if (!data.ok) {
    let msg = ERROR_MESSAGES[data.error] ?? 'Ocurrió un error inesperado.'
    if (data.error === 'pin_invalid') msg += ` Te quedan ${data.attempts_left} intentos.`
    error.value = msg
    return
  }
  result.value = data
  // Primera vez: hay ruleta. Si ya lo sorteó antes: directo al resultado.
  showResult.value = !data.first_time
}

function onSpinDone() {
  setTimeout(() => (showResult.value = true), 900)
}
</script>

<template>
  <main>
    <h1>🎄 Amigo Secreto Lucky</h1>

    <section v-if="!result">
      <label>
        ¿Quién eres?
        <select v-model="selectedId">
          <option disabled value="">Elige tu nombre</option>
          <option v-for="p in participants" :key="p.id" :value="p.id">
            {{ p.full_name }}
          </option>
        </select>
      </label>

      <label>
        Tu PIN
        <input
          v-model="pin"
          type="password"
          inputmode="numeric"
          maxlength="6"
          autocomplete="off"
        />
      </label>

      <button :disabled="!selectedId || pin.length < 6 || loading" @click="reveal">
        {{ loading ? 'Verificando...' : 'Ver mi amigo secreto' }}
      </button>

      <p v-if="error" role="alert">{{ error }}</p>
    </section>

    <section v-else-if="!showResult">
      <WheelRoulette
        :names="wheelNames"
        :target-id="result.receiver.id"
        @done="onSpinDone"
      />
    </section>

    <section v-else>
      <p v-if="result.first_time">¡Tu amigo secreto es!</p>
      <p v-else>Tu amigo secreto (ya lo habías sorteado):</p>
      <h2>{{ result.receiver.full_name }}</h2>
      <p v-if="result.receiver.wish_gift">Le gustaría recibir: {{ result.receiver.wish_gift }}</p>
    </section>
  </main>
</template>