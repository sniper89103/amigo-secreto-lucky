<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { supabase } from '../lib/supabase'

const email = ref('')
const password = ref('')
const isAdmin = ref(false)
const checking = ref(true)
const authError = ref('')

const participants = ref([])
const drawGenerated = ref(false)
const stats = ref(null)
const message = ref('')
const newPin = ref(null) // { name, pin }

const form = ref({ name: '', wish: '', clue: '' })
const editingId = ref(null)
const resetText = ref('')

const revealedCount = computed(
  () => participants.value.filter((p) => p.has_revealed).length
)

async function checkSession() {
  const { data } = await supabase.auth.getSession()
  if (data.session) {
    const { data: ok } = await supabase.rpc('is_admin')
    if (ok === true) {
      isAdmin.value = true
      await loadAll()
    } else {
      await supabase.auth.signOut()
      authError.value = 'Esta cuenta no es de administrador.'
    }
  }
  checking.value = false
}

async function login() {
  authError.value = ''
  const { error } = await supabase.auth.signInWithPassword({
    email: email.value,
    password: password.value,
  })
  if (error) {
    authError.value = 'Correo o contraseña incorrectos.'
    return
  }
  password.value = ''
  await checkSession()
}

async function logout() {
  await supabase.auth.signOut()
  isAdmin.value = false
  participants.value = []
  stats.value = null
  newPin.value = null
}

async function loadAll() {
  const [p, s] = await Promise.all([
    supabase
      .from('participants')
      .select('id, full_name, wish_gift, clue, has_revealed, device_hash, locked_until')
      .order('full_name'),
    supabase.from('settings').select('draw_generated').eq('id', 1).single(),
  ])
  participants.value = p.data ?? []
  drawGenerated.value = s.data?.draw_generated ?? false

  const { data: st } = await supabase.rpc('admin_draw_stats')
  stats.value = st
}

function statusOf(p) {
  if (p.locked_until && new Date(p.locked_until) > new Date()) return 'Bloqueado'
  return p.has_revealed ? 'Ya sorteó' : 'Pendiente'
}

function startEdit(p) {
  editingId.value = p.id
  form.value = { name: p.full_name, wish: p.wish_gift ?? '', clue: p.clue ?? '' }
}

function cancelEdit() {
  editingId.value = null
  form.value = { name: '', wish: '', clue: '' }
}

async function saveParticipant() {
  message.value = ''
  if (editingId.value) {
    const { error } = await supabase
      .from('participants')
      .update({
        full_name: form.value.name.trim(),
        wish_gift: form.value.wish || null,
        clue: form.value.clue || null,
      })
      .eq('id', editingId.value)
    if (error) message.value = error.message
    cancelEdit()
  } else {
    const { data, error } = await supabase.rpc('admin_add_participant', {
      p_name: form.value.name,
      p_wish: form.value.wish || null,
      p_clue: form.value.clue || null,
    })
    if (error) {
      message.value = error.message
      return
    }
    newPin.value = { name: form.value.name, pin: data.pin }
    cancelEdit()
  }
  await loadAll()
}

async function resetPin(p) {
  const { data, error } = await supabase.rpc('admin_reset_pin', { p_id: p.id })
  if (error) {
    message.value = error.message
    return
  }
  newPin.value = { name: p.full_name, pin: data.pin }
  await loadAll()
}

async function releaseDevice(p) {
  if (!confirm(`¿Liberar el perfil de ${p.full_name}?`)) return
  const { error } = await supabase.rpc('admin_release_device', { p_id: p.id })
  if (error) message.value = error.message
  await loadAll()
}

async function deleteParticipant(p) {
  if (!confirm(`¿Eliminar a ${p.full_name}?`)) return
  const { error } = await supabase.from('participants').delete().eq('id', p.id)
  if (error) message.value = error.message
  await loadAll()
}

async function generateDraw() {
  if (!confirm(`Se sortearán ${participants.value.length} participantes y ya no se podrá agregar a nadie. ¿Continuar?`)) return
  const { error } = await supabase.rpc('generate_draw')
  message.value = error ? error.message : 'Sorteo generado.'
  await loadAll()
}

async function resetDraw() {
  const { error } = await supabase.rpc('admin_reset_draw', { p_confirm: resetText.value })
  message.value = error ? error.message : 'Sorteo reiniciado.'
  resetText.value = ''
  await loadAll()
}

function copyPin() {
  navigator.clipboard.writeText(newPin.value.pin)
}

watch(message, (m) => {
  if (m) window.scrollTo({ top: 0, behavior: 'smooth' })
})

onMounted(checkSession)
</script>

<template>
  <main>
    <h1>🎅 Panel de administración</h1>

    <p v-if="checking">Cargando...</p>

    <!-- LOGIN -->
    <section v-else-if="!isAdmin">
      <label>
        Correo
        <input v-model="email" type="email" autocomplete="username" />
      </label>
      <label>
        Contraseña
        <input v-model="password" type="password" autocomplete="current-password" @keyup.enter="login" />
      </label>
      <button :disabled="!email || !password" @click="login">Entrar</button>
      <p v-if="authError" role="alert">{{ authError }}</p>
    </section>

    <!-- PANEL -->
    <section v-else>
      <button @click="logout">Cerrar sesión</button>
      <p v-if="message" role="alert">{{ message }}</p>

      <div v-if="newPin">
        <p>
          PIN de <strong>{{ newPin.name }}</strong>: <strong>{{ newPin.pin }}</strong>
        </p>
        <p>Solo se muestra una vez. Cópialo y entrégalo en privado.</p>
        <button @click="copyPin">Copiar PIN</button>
        <button @click="newPin = null">Ya lo anoté</button>
      </div>

      <h2>Estado</h2>
      <p>
        Sorteo: {{ drawGenerated ? 'generado ✅' : 'sin generar' }} ·
        Han sorteado {{ revealedCount }} de {{ participants.length }}
      </p>

      <h2>{{ editingId ? 'Editar participante' : 'Agregar participante' }}</h2>
      <label>
        Nombre completo
        <input v-model="form.name" :disabled="!editingId && drawGenerated" />
      </label>
      <label>
        Regalo que desea
        <input v-model="form.wish" />
      </label>
      <label>
        Pista para la presentación
        <input v-model="form.clue" />
      </label>
      <button :disabled="!form.name.trim() || (!editingId && drawGenerated)" @click="saveParticipant">
        {{ editingId ? 'Guardar cambios' : 'Agregar' }}
      </button>
      <button v-if="editingId" @click="cancelEdit">Cancelar</button>
      <p v-if="!editingId && drawGenerated">
        Con el sorteo generado ya no se pueden agregar participantes.
      </p>

      <h2>Participantes</h2>
      <table>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Estado</th>
            <th>Dispositivo</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in participants" :key="p.id">
            <td>{{ p.full_name }}</td>
            <td>{{ statusOf(p) }}</td>
            <td>{{ p.device_hash ? 'Amarrado' : '—' }}</td>
            <td>
              <button @click="startEdit(p)">Editar</button>
              <button @click="resetPin(p)">Nuevo PIN</button>
              <button :disabled="!p.device_hash && statusOf(p) !== 'Bloqueado'" @click="releaseDevice(p)">
                Liberar
              </button>
              <button :disabled="drawGenerated" @click="deleteParticipant(p)">Eliminar</button>
            </td>
          </tr>
        </tbody>
      </table>

      <h2>Sorteo</h2>
      <button :disabled="drawGenerated || participants.length < 3" @click="generateDraw">
        Generar sorteo
      </button>

      <h2>Control del sorteo</h2>
      <p v-if="drawGenerated && stats">
        {{ stats.total }} asignaciones · {{ stats.givers }} dan · {{ stats.receivers }} reciben ·
        {{ stats.self }} auto-asignados
      </p>
      <p v-else>Aún sin generar.</p>

      <h2>Zona peligrosa</h2>
      <p>Reiniciar borra todas las asignaciones y libera todos los dispositivos. Escribe REINICIAR para confirmar.</p>
      <input v-model="resetText" placeholder="REINICIAR" />
      <button :disabled="resetText !== 'REINICIAR' || !drawGenerated" @click="resetDraw">
        Reiniciar sorteo
      </button>
    </section>
  </main>
</template>