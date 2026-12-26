import { Hono } from 'hono'

const locationRoute = new Hono<{ Bindings: Env }>()

// POST /api/location
locationRoute.post('/', async (c) => {
  const authHeader = c.req.header('Authorization')
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null

  if (!token) {
    return c.json({ error: 'Token Authorization tidak ditemukan' }, 401)
  }

  const device = await c.env.DB.prepare('SELECT id FROM devices WHERE token = ?')
    .bind(token)
    .first<{ id: string }>()

  if (!device) {
    return c.json({ error: 'Token perangkat tidak valid' }, 401)
  }

  const { latitude, longitude, battery_level, is_charging } = await c.req.json<{
    latitude: number
    longitude: number
    battery_level: number
    is_charging?: boolean | number
  }>()

  if (
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    typeof battery_level !== 'number'
  ) {
    return c.json({ error: 'latitude, longitude, dan battery_level wajib berupa angka' }, 400)
  }

  await c.env.DB.prepare(
    `INSERT INTO location_logs (device_id, latitude, longitude, battery_level, is_charging)
     VALUES (?, ?, ?, ?, ?)`
  )
    .bind(device.id, latitude, longitude, Math.round(battery_level), is_charging ? 1 : 0)
    .run()

  return c.json({ ok: true })
})

export default locationRoute