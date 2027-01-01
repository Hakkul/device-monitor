# 🖥️ Device Monitor (Monorepo)

Monorepo untuk sistem **Device Monitor / Find My Phone** yang terdiri dari **Backend API (Cloudflare Workers)** dan **Web Dashboard (Cloudflare Pages)** untuk memantau perangkat Android.

Repositori aplikasi Android terkait: [mobile-tracker-hp](https://github.com/Hakkul/mobile-tracker-hp)

## 📂 Struktur Repositori

```text
device-monitor/
├── hp-tracker-api/   # Backend API berbasis Hono (TypeScript) di Cloudflare Workers
└── hp-tracker-web/   # Frontend Web Dashboard (Vite / React) di Cloudflare Pages
