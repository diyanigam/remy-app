import { useMedicines, useTodayLogs, useSettings } from '../lib/hooks'
import { format, isToday, parseISO } from 'date-fns'
import { CheckCircle2, Clock, SkipForward, AlertCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'

const TOD = [
  { key: 'morning',   label: 'Morning',   emoji: '🌅', range: [5, 12] },
  { key: 'afternoon', label: 'Afternoon', emoji: '☀️',  range: [12, 17] },
  { key: 'evening',   label: 'Evening',   emoji: '🌆', range: [17, 21] },
  { key: 'night',     label: 'Night',     emoji: '🌙', range: [21, 24] },
]

function getTOD(timeStr) {
  const h = parseInt(timeStr.split(':')[0])
  for (const t of TOD) {
    if (h >= t.range[0] && h < t.range[1]) return t.key
  }
  return h < 5 ? 'night' : 'morning'
}

function getTODStatus(key, logs, medicines) {
  const now = new Date()
  const currentHour = now.getHours()
  const todRange = TOD.find(t => t.key === key).range

  // get all doses for this TOD today
  const todMeds = medicines.filter(m => {
    const today = new Date().toISOString().slice(0, 10)
    const start = m.start_date
    const end = m.end_date
    if (start > today) return false
    if (end && end < today) return false
    return m.schedule_times?.some(t => {
      const h = parseInt(t.split(':')[0])
      return h >= todRange[0] && h < todRange[1]
    })
  })
  if (todMeds.length === 0) return 'none'

  const todLogs = logs.filter(l => {
    const h = parseInt(l.scheduled_time.split(':')[0])
    return h >= todRange[0] && h < todRange[1]
  })

  if (todLogs.every(l => l.status === 'taken')) return 'done'
  if (todLogs.some(l => l.status === 'taken')) return 'partial'
  if (currentHour >= todRange[0]) return 'active'
  return 'upcoming'
}

export default function Dashboard() {
  const { medicines } = useMedicines()
  const { logs, refetch } = useTodayLogs()
  const { settings } = useSettings()
  const today = new Date().toISOString().slice(0, 10)

  const activeMeds = medicines.filter(m => {
    if (!m.active) return false
    if (m.start_date > today) return false
    if (m.end_date && m.end_date < today) return false
    return true
  })

  const todayDoses = activeMeds.flatMap(m =>
    (m.schedule_times || []).map(t => ({
      med: m,
      time: t,
      log: logs.find(l => l.medicine_id === m.id && l.scheduled_time === t),
    }))
  ).sort((a, b) => a.time.localeCompare(b.time))

  const markDose = async (dose, status) => {
    await supabase.from('dose_logs').upsert({
      medicine_id: dose.med.id,
      scheduled_time: dose.time,
      scheduled_date: today,
      status,
      taken_at: status === 'taken' ? new Date().toISOString() : null,
    }, { onConflict: 'medicine_id,scheduled_date,scheduled_time' })
    refetch()
  }

  const taken = todayDoses.filter(d => d.log?.status === 'taken').length
  const skipped = todayDoses.filter(d => d.log?.status === 'skipped').length
  const pending = todayDoses.filter(d => !d.log || d.log.status === 'pending').length

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Today's Overview</div>
          <div style={{ color: 'var(--text2)', fontSize: 13, marginTop: 2 }}>
            {format(new Date(), 'EEEE, MMMM d')} · {settings?.timezone || 'Asia/Kolkata'}
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid-3" style={{ marginBottom: 20 }}>
        <div className="card" style={{ borderColor: taken > 0 ? 'rgba(79,209,165,0.3)' : '' }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--green)' }}>{taken}</div>
          <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>Taken today</div>
        </div>
        <div className="card" style={{ borderColor: pending > 0 ? 'rgba(251,191,87,0.3)' : '' }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--yellow)' }}>{pending}</div>
          <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>Pending</div>
        </div>
        <div className="card" style={{ borderColor: skipped > 0 ? 'rgba(247,110,110,0.3)' : '' }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--red)' }}>{skipped}</div>
          <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>Skipped</div>
        </div>
      </div>

      {/* Time of day indicators */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">Daily progress</div>
        <div className="tod-icons">
          {TOD.map(t => {
            const status = getTODStatus(t.key, logs, activeMeds)
            return (
              <div key={t.key} className={`tod-icon ${status === 'done' ? 'done' : ''} ${status === 'active' ? 'active' : ''}`}>
                <div className="icon-circle">{t.emoji}</div>
                <span>{t.label}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Today's dose list */}
      <div className="card">
        <div className="card-title">All doses today</div>
        {todayDoses.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">💊</div>
            <p>No medicines scheduled today</p>
          </div>
        )}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {todayDoses.map((dose, i) => {
            const status = dose.log?.status || 'pending'
            return (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 12px', borderRadius: 8,
                background: 'var(--bg3)',
                border: `1px solid ${status === 'taken' ? 'rgba(79,209,165,0.2)' : status === 'skipped' ? 'rgba(247,110,110,0.2)' : 'var(--border)'}`,
                opacity: status === 'taken' || status === 'skipped' ? 0.7 : 1,
              }}>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--accent)', minWidth: 42 }}>
                  {dose.time}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{dose.med.name}</div>
                  {dose.med.medicine_groups?.name && (
                    <div style={{ fontSize: 11, color: 'var(--text3)' }}>{dose.med.medicine_groups.name}</div>
                  )}
                </div>
                {status === 'taken' && <span className="pill pill-green"><CheckCircle2 size={11} /> Taken</span>}
                {status === 'skipped' && <span className="pill pill-red"><SkipForward size={11} /> Skipped</span>}
                {status === 'pending' && (
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-sm btn-primary" onClick={() => markDose(dose, 'taken')}>
                      <CheckCircle2 size={12} /> Taken
                    </button>
                    <button className="btn btn-sm btn-danger" onClick={() => markDose(dose, 'skipped')}>
                      <SkipForward size={12} /> Skip
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
