import { Hono } from 'hono'
import { cors } from 'hono/cors'
import devicesRoute from './routes/devices.ts'
import locationRoute from './routes/location.ts'
import updateRoute from './routes/update.ts'

const app = new Hono<{ Bindings: Env }>()

app.use('/api/*', cors())

app.get('/', (c) => {
  return c.json({ status: 'ok', service: 'hp-tracker-api' })
})

// Gabungkan semua route
app.route('/api/devices', devicesRoute)
app.route('/api/location', locationRoute)
app.route('/api/app', updateRoute)

export default app