import { Hono } from 'hono'

const devicesRoute = new Hono<{ Bindings: Env }>()

// POST /api/devices/register
devicesRoute.post('/register', async (c) => {
  const { email, deviceName } = await c.req.json<{
    email: string
    deviceName: string
  }>()

  if (!email || !deviceName) {
    return c.json({ error: 'email dan deviceName wajib diisi' }, 400)
  }

  const normalizedEmail = email.trim().toLowerCase()

  await c.env.DB.prepare('INSERT OR IGNORE INTO users (email) VALUES (?)')
    .bind(normalizedEmail)
    .run()

  const user = await c.env.DB.prepare('SELECT id FROM users WHERE email = ?')
    .bind(normalizedEmail)
    .first<{ id: number }>()

  if (!user) {
    return c.json({ error: 'Gagal membuat user' }, 500)
  }

  const deviceId = crypto.randomUUID()
  const token = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '')

  await c.env.DB.prepare(
    'INSERT INTO devices (id, user_id, name, token) VALUES (?, ?, ?, ?)'
  )
    .bind(deviceId, user.id, deviceName.trim(), token)
    .run()

  return c.json({ deviceId, deviceName, token }, 201)
})

devicesRoute.delete('/me', async (c) => {
  const auth = c.req.header('Authorization') ?? '';
  const token = auth.replace(/^Bearer\s+/i, '').trim();
  if (!token) return c.json({ error: 'Token tidak ada' }, 401);

  const device = await c.env.DB
    .prepare('SELECT id FROM devices WHERE token = ?')
    .bind(token)
    .first<{ id: string | number }>();

  if (!device) return c.json({ ok: true, message: 'Perangkat sudah tidak ada' });

  await c.env.DB.prepare('DELETE FROM location_logs WHERE device_id = ?').bind(device.id).run();
  await c.env.DB.prepare('DELETE FROM devices WHERE id = ?').bind(device.id).run();

  return c.json({ ok: true });
});

// GET /api/devices?email=...
devicesRoute.get('/', async (c) => {
  const email = c.req.query('email')?.trim().toLowerCase()
  if (!email) {
    return c.json({ error: 'Query parameter ?email= wajib diisi' }, 400)
  }

  const { results } = await c.env.DB.prepare(
    `SELECT
       d.id,
       d.name,
       l.latitude,
       l.longitude,
       l.battery_level,
       l.is_charging,
       l.recorded_at
     FROM devices d
     JOIN users u ON d.user_id = u.id
     LEFT JOIN location_logs l ON l.id = (
       SELECT id FROM location_logs
       WHERE device_id = d.id
       ORDER BY recorded_at DESC, id DESC
       LIMIT 1
     )
     WHERE u.email = ?`
  )
    .bind(email)
    .all()

  return c.json({ devices: results })
})

export default devicesRoute