const KEY = 'lucky_device_id'

export function getDeviceId() {
  let id = null
  try {
    id = localStorage.getItem(KEY)
  } catch {
    // almacenamiento bloqueado: seguimos con un id temporal
  }
  if (!id) {
    id = crypto.randomUUID()
    try {
      localStorage.setItem(KEY, id)
    } catch {
      // sin almacenamiento, el id vale solo para esta visita
    }
  }
  return id
}