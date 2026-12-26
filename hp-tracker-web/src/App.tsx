import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { BatteryCharging, Battery, Clock, MapPin, RefreshCw, Smartphone } from 'lucide-react';

const API_BASE_URL = 'https://hp-tracker-api.hakkullqoull.workers.dev';

interface Device {
  id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
  battery_level: number | null;
  is_charging: number | null;
  recorded_at: string | null;
}

function formatWib(utcString: string | null): string {
  if (!utcString) return 'Belum ada data';
  const iso = utcString.includes('T') ? utcString : `${utcString.replace(' ', 'T')}Z`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return utcString;
  return date.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  });
}

function createMarkerIcon(label: string, isActive: boolean) {
  const bg = isActive ? '#6366f1' : '#0f172a';
  const border = isActive ? '#c7d2fe' : '#38bdf8';
  return L.divIcon({
    className: '',
    html: `<div style="
      display:inline-block;
      width:max-content;
      background:${bg};
      color:#fff;
      border:2px solid ${border};
      padding:4px 10px;
      border-radius:999px;
      font-size:12px;
      font-weight:600;
      white-space:nowrap;
      box-shadow:0 4px 10px rgba(0,0,0,0.4);
      transform:translate(-50%, -50%);
    ">${label}</div>`,
    iconAnchor: [0, 0],
  });
}

export default function App() {
  const [email, setEmail] = useState('hakkullqoull@gmail.com');
  const [activeEmail, setActiveEmail] = useState('hakkullqoull@gmail.com');
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});

  async function fetchDevices(targetEmail: string) {
    if (!targetEmail.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/devices?email=${encodeURIComponent(targetEmail.trim())}`,
      );
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      setDevices(Array.isArray(data.devices) ? data.devices : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengambil data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current).setView([-7.74, 112.73], 10);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!activeEmail.trim()) return;
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(
          `${API_BASE_URL}/api/devices?email=${encodeURIComponent(activeEmail.trim())}`,
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) {
          setDevices(Array.isArray(data.devices) ? data.devices : []);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Gagal mengambil data');
        }
      }
    };

    void load();
    const interval = setInterval(() => void load(), 30000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [activeEmail]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    const validCoords: [number, number][] = [];

    devices.forEach((d) => {
      if (d.latitude == null || d.longitude == null) return;
      const coord: [number, number] = [d.latitude, d.longitude];
      validCoords.push(coord);

      const marker = L.marker(coord, {
        icon: createMarkerIcon(d.name, d.id === selectedId),
      }).addTo(map);

      const batteryText = d.battery_level != null ? `${d.battery_level}%` : '-';
      const chargeText = d.is_charging ? ' (Mengecas)' : '';
      marker.bindPopup(
        `<strong>${d.name}</strong><br/>Baterai: ${batteryText}${chargeText}<br/>Koordinat: ${d.latitude}, ${d.longitude}<br/>Update: ${formatWib(d.recorded_at)}`,
      );

      marker.on('click', () => setSelectedId(d.id));
      markersRef.current[d.id] = marker;
    });

    if (validCoords.length > 0 && !selectedId) {
      map.fitBounds(validCoords, { padding: [50, 50], maxZoom: 15 });
    }
  }, [devices, selectedId]);

  function focusDevice(device: Device) {
    setSelectedId(device.id);
    const map = mapRef.current;
    if (map && device.latitude != null && device.longitude != null) {
      map.flyTo([device.latitude, device.longitude], 16, { duration: 0.8 });
      markersRef.current[device.id]?.openPopup();
    }
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          <MapPin size={22} color="#818cf8" />
          <span>HP Tracker</span>
        </div>

        <form
          className="controls"
          onSubmit={(e) => {
            e.preventDefault();
            const nextEmail = email.trim();
            setActiveEmail(nextEmail);
            void fetchDevices(nextEmail);
          }}
        >
          <div className="input-row">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email terdaftar"
            />
            <button type="submit" className="btn" disabled={loading}>
              <RefreshCw size={15} className={loading ? 'spin' : ''} />
            </button>
          </div>
        </form>

        {error && <div className="error-box">Error: {error}</div>}

        <div className="device-list">
          {devices.length === 0 && !loading ? (
            <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
              Belum ada perangkat untuk email ini.
            </div>
          ) : (
            devices.map((d) => {
              const isCharging = d.is_charging === 1;
              const isLow = (d.battery_level ?? 100) <= 20;
              return (
                <div
                  key={d.id}
                  className={`device-card ${selectedId === d.id ? 'active' : ''}`}
                  onClick={() => focusDevice(d)}
                >
                  <div className="device-header">
                    <span className="device-name">
                      <Smartphone size={16} color="#818cf8" />
                      {d.name}
                    </span>
                    <span className={`battery-badge ${isLow ? 'low' : ''}`}>
                      {isCharging ? <BatteryCharging size={14} /> : <Battery size={14} />}
                      {d.battery_level ?? '-'}%
                    </span>
                  </div>
                  <div className="device-meta">
                    <div className="meta-row">
                      <MapPin size={13} />
                      {d.latitude != null && d.longitude != null
                        ? `${d.latitude.toFixed(6)}, ${d.longitude.toFixed(6)}`
                        : 'Koordinat belum tersedia'}
                    </div>
                    <div className="meta-row">
                      <Clock size={13} />
                      {formatWib(d.recorded_at)}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>

      <main className="map-container">
        <div ref={mapContainerRef} style={{ height: '100%', width: '100%' }} />
      </main>
    </div>
  );
}