import { Hono } from 'hono'

const updateRoute = new Hono()

updateRoute.get('/version', (c) => {
  return c.json({
    latestVersionCode: 2, // Naikkan angkanya tiap rilis APK baru
    latestVersionName: '1.1',
    apkUrl: 'https://github.com/Hakkul/mobile-tracker-hp/releases/latest/download/find-my-phone.apk',
    changelog: 'Perbaikan UI & fitur cek update otomatis',
  })
})

export default updateRoute