import { useState, useEffect } from 'react'
import { useMedicines, useSettings } from '../lib/hooks'

// Simulate the exact 3-page flow Remy shows
export default function RobotPreview() {
  const { medicines } = useMedicines()
  const { settings } = useSettings()
  const [page, setPage] = useState(1)
  const [time, setTime] = useState(new Date())
  const [isOn, setIsOn] = useState(true)
  const [alarmActive, setAlarmActive] = useState(false)

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const today = new Date().toISOString().slice(0, 10)
  const activeMeds = medicines.filter(m => {
    if (!m.active) return false
    if (m.start_date > today) return false
    if (m.end_date && m.end_date < today) return false
    return true
  })

  // Find next dose
  const now = time
  const currentTime = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`
  const upcomingDoses = activeMeds.flatMap(m =>
    (m.schedule_times || []).map(t => ({ med: m, time: t }))
  ).filter(d => d.time >= currentTime).sort((a,b) => a.time.localeCompare(b.time))

  const nextDose = upcomingDoses[0]
  const nextGroupMeds = nextDose
    ? activeMeds.filter(m => {
        const hasTime = (m.schedule_times || []).includes(nextDose.time)
        if (nextDose.med.group_id) return hasTime && m.group_id === nextDose.med.group_id
        return hasTime && m.id === nextDose.med.id
      })
    : []

  const h = now.getHours()
  const todPeriod = h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night'

  const triggerAlarm = () => {
    setAlarmActive(true)
    setPage(2)
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Robot Preview</div>
          <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 2 }}>
            Simulate exactly what Remy's screen shows
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 32, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        {/* Robot visual */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          {/* Robot body */}
          <div style={{
            width: 180, height: 220,
            background: 'var(--bg3)',
            border: '2px solid var(--border2)',
            borderRadius: 24,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center',
            padding: 16, gap: 12,
            position: 'relative',
            boxShadow: isOn ? '0 0 30px rgba(179,160,255,0.15)' : 'none',
            transition: 'box-shadow 0.5s',
            opacity: isOn ? 1 : 0.5,
          }}>
            {/* Antenna */}
            <div style={{ position: 'absolute', top: -20, left: '50%', transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: alarmActive ? 'var(--red)' : 'var(--accent)', boxShadow: alarmActive ? '0 0 12px var(--red)' : '0 0 8px var(--accent2)', transition: 'all 0.3s', animation: alarmActive ? 'pulse 0.6s ease-in-out infinite' : 'none' }} />
              <div style={{ width: 2, height: 12, background: 'var(--border2)' }} />
            </div>

            {/* OLED Screen */}
            <div style={{
              width: 148, height: 80,
              background: isOn ? '#000' : '#0a0a0a',
              borderRadius: 6,
              border: '1px solid rgba(255,255,255,0.1)',
              overflow: 'hidden',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: 'var(--mono)',
            }}>
              {isOn && page === 1 && <Page1 time={time} todPeriod={todPeriod} nextDose={nextDose} />}
              {isOn && page === 2 && <Page2 nextGroupMeds={nextGroupMeds} nextDose={nextDose} />}
              {isOn && page === 3 && <Page3 nextGroupMeds={nextGroupMeds} />}
              {!isOn && <div style={{ color: '#111', fontSize: 10 }}>OFF</div>}
            </div>

            {/* 6 Buttons */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 6, width: '100%' }}>
              {[
                { label: isOn ? 'OFF' : 'ON', action: () => { setIsOn(!isOn); setPage(1); setAlarmActive(false) }, color: isOn ? 'var(--red)' : 'var(--green)' },
                { label: 'ALARM', action: () => { if(isOn && alarmActive) { setAlarmActive(false); setPage(1) } else { triggerAlarm() } }, color: alarmActive ? 'var(--yellow)' : 'var(--text3)' },
                { label: 'HOME', action: () => { if(isOn) { setPage(1); setAlarmActive(false) } }, color: 'var(--text2)' },
                { label: 'SKIP', action: () => { if(isOn) { setPage(1); setAlarmActive(false) } }, color: 'var(--text2)' },
                { label: '▲', action: () => { if(isOn) setPage(p => Math.max(1, p - 1)) }, color: 'var(--text2)' },
                { label: '▼', action: () => { if(isOn) setPage(p => Math.min(3, p + 1)) }, color: 'var(--text2)' },
              ].map((btn, i) => (
                <button key={i} onClick={btn.action} style={{
                  background: 'var(--surface)',
                  border: '1px solid var(--border2)',
                  borderRadius: 6, padding: '4px 2px',
                  fontSize: 9, fontFamily: 'var(--mono)',
                  color: btn.color, cursor: 'pointer',
                  transition: 'all 0.15s',
                }}>
                  {btn.label}
                </button>
              ))}
            </div>

            {/* Page indicators */}
            <div style={{ display: 'flex', gap: 4 }}>
              {[1,2,3].map(p => (
                <div key={p} style={{
                  width: 6, height: 6, borderRadius: '50%',
                  background: page === p ? 'var(--accent)' : 'var(--surface2)',
                  transition: 'background 0.2s',
                }} />
              ))}
            </div>
          </div>

          {/* Labels */}
          <div style={{ fontSize: 11, color: 'var(--text3)', textAlign: 'center', lineHeight: 1.6 }}>
            Click buttons to simulate Remy<br/>
            <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={triggerAlarm}>
              🔔 Simulate alarm
            </button>
          </div>
        </div>

        {/* Page descriptions */}
        <div style={{ flex: 1, minWidth: 240, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card-title">Screen pages</div>
          {[
            { n: 1, title: 'Home / Clock', desc: 'Time, date, and morning/afternoon/evening/night icons. Highlighted when medicine has been taken in that period.' },
            { n: 2, title: 'Alarm', desc: 'Shows how many medicines to take and fires the buzzer. Press ALARM to dismiss or SKIP to skip the dose.' },
            { n: 3, title: 'Medicine list', desc: 'Lists exactly which medicines to take right now. Auto-dismisses after 2 minutes back to home.' },
          ].map(p => (
            <div key={p.n} className="card" style={{ borderColor: page === p.n ? 'var(--accent2)' : 'var(--border)', cursor: 'pointer' }} onClick={() => setPage(p.n)}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <div style={{ width: 22, height: 22, borderRadius: 6, background: page === p.n ? 'var(--accent2)' : 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 }}>{p.n}</div>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 3 }}>{p.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)' }}>{p.desc}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Page1({ time, todPeriod, nextDose }) {
  const h = String(time.getHours()).padStart(2,'0')
  const m = String(time.getMinutes()).padStart(2,'0')
  const s = String(time.getSeconds()).padStart(2,'0')
  const days = ['SUN','MON','TUE','WED','THU','FRI','SAT']
  const day = days[time.getDay()]
  const date = `${time.getDate()}/${time.getMonth()+1}`
  const periods = [
    { key: 'morning', sym: '🌅' },
    { key: 'afternoon', sym: '☀' },
    { key: 'evening', sym: '🌆' },
    { key: 'night', sym: '🌙' },
  ]

  return (
    <div style={{ padding: '6px 8px', width: '100%', color: '#fff' }}>
      <div style={{ fontSize: 22, letterSpacing: 1, lineHeight: 1 }}>{h}:{m}<span style={{ fontSize: 12, opacity: 0.6 }}>{s}</span></div>
      <div style={{ fontSize: 9, opacity: 0.5, marginBottom: 4 }}>{day} {date}</div>
      <div style={{ display: 'flex', gap: 6 }}>
        {periods.map(p => (
          <span key={p.key} style={{ fontSize: 13, opacity: todPeriod === p.key ? 1 : 0.25, filter: todPeriod === p.key ? 'none' : 'grayscale(1)' }}>
            {p.sym}
          </span>
        ))}
      </div>
      {nextDose && <div style={{ fontSize: 8, opacity: 0.5, marginTop: 3 }}>next: {nextDose.time}</div>}
    </div>
  )
}

function Page2({ nextGroupMeds, nextDose }) {
  return (
    <div style={{ padding: '6px 8px', width: '100%', color: '#fff', textAlign: 'center' }}>
      <div style={{ fontSize: 9, opacity: 0.5, marginBottom: 4 }}>TIME TO TAKE</div>
      <div style={{ fontSize: 28, fontWeight: 700, color: '#fbbf57' }}>{nextGroupMeds.length}</div>
      <div style={{ fontSize: 9, opacity: 0.6 }}>medicine{nextGroupMeds.length !== 1 ? 's' : ''}</div>
      {nextDose && <div style={{ fontSize: 8, opacity: 0.4, marginTop: 4 }}>{nextDose.time}</div>}
    </div>
  )
}

function Page3({ nextGroupMeds }) {
  return (
    <div style={{ padding: '5px 7px', width: '100%', color: '#fff' }}>
      <div style={{ fontSize: 8, opacity: 0.4, marginBottom: 4 }}>TAKE NOW:</div>
      {nextGroupMeds.slice(0, 4).map((m, i) => (
        <div key={i} style={{ fontSize: 9, lineHeight: 1.6, opacity: 0.9, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          › {m.name}
        </div>
      ))}
      {nextGroupMeds.length === 0 && <div style={{ fontSize: 9, opacity: 0.4 }}>No meds</div>}
    </div>
  )
}
