import { useState, useEffect } from 'react'
import { useSettings } from '../lib/hooks'
import { Save, Globe, RefreshCw } from 'lucide-react'

const TIMEZONES = [
  'Asia/Kolkata', 'Asia/Mumbai', 'UTC', 'America/New_York', 'America/Los_Angeles',
  'America/Chicago', 'Europe/London', 'Europe/Berlin', 'Europe/Paris',
  'Asia/Tokyo', 'Asia/Singapore', 'Asia/Dubai', 'Australia/Sydney',
]

export default function SettingsPage() {
  const { settings, loading, update } = useSettings()
  const [form, setForm] = useState(null)
  const [saved, setSaved] = useState(false)
  const [worldTime, setWorldTime] = useState(null)
  const [timeLoading, setTimeLoading] = useState(false)

  useEffect(() => {
    if (settings && !form) {
      setForm({ timezone: settings.timezone, robot_name: settings.robot_name })
    }
  }, [settings])

  const fetchWorldTime = async () => {
    if (!form?.timezone) return
    setTimeLoading(true)
    try {
      const tz = form.timezone.replace('/', '%2F')
      const res = await fetch(`https://worldtimeapi.org/api/timezone/${form.timezone}`)
      const data = await res.json()
      setWorldTime(data.datetime)
    } catch {
      setWorldTime('Could not fetch — check timezone')
    }
    setTimeLoading(false)
  }

  const save = async () => {
    await update(form)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  if (loading || !form) return <div style={{ color: 'var(--text3)', fontSize: 13 }}>Loading…</div>

  return (
    <div style={{ maxWidth: 520 }}>
      <div className="page-header">
        <div className="page-title">Settings</div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title">Robot</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label className="label">Robot name</label>
            <input value={form.robot_name} onChange={e => setForm(f => ({ ...f, robot_name: e.target.value }))} placeholder="Remy" />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title">Time & timezone</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label className="label">Timezone</label>
            <select value={form.timezone} onChange={e => setForm(f => ({ ...f, timezone: e.target.value }))}>
              {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button className="btn btn-ghost btn-sm" onClick={fetchWorldTime} disabled={timeLoading}>
              <Globe size={13} /> {timeLoading ? 'Fetching…' : 'Verify via WorldTimeAPI'}
            </button>
            {worldTime && (
              <span style={{ fontSize: 12, fontFamily: 'var(--mono)', color: 'var(--green)' }}>
                {new Date(worldTime).toLocaleString()}
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text3)', lineHeight: 1.6 }}>
            Remy fetches the current time from WorldTimeAPI on boot. Set this to your local timezone so alarms fire at the right local time.
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-title">About</div>
        <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.7 }}>
          <div>Remy syncs medicines from Supabase every time it boots up.</div>
          <div>Make sure Remy is connected to WiFi before turning on.</div>
          <div style={{ marginTop: 8, fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text3)' }}>
            Supabase URL: {import.meta.env.VITE_SUPABASE_URL}
          </div>
        </div>
      </div>

      <button className="btn btn-primary" onClick={save}>
        <Save size={14} /> {saved ? 'Saved!' : 'Save Settings'}
      </button>
    </div>
  )
}
