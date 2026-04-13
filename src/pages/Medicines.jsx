import { useState } from 'react'
import { useMedicines, useGroups } from '../lib/hooks'
import { supabase } from '../lib/supabase'
import { Plus, Trash2, Edit2, X, Clock } from 'lucide-react'
import { format } from 'date-fns'

const EMPTY = {
  name: '', group_id: '', start_date: new Date().toISOString().slice(0, 10),
  end_date: '', times_per_day: 1, schedule_times: ['08:00'], notes: '', active: true
}

export default function Medicines() {
  const { medicines, loading } = useMedicines()
  const { groups } = useGroups()
  const [modal, setModal] = useState(null) // null | 'add' | medicine object
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  const openAdd = () => { setForm(EMPTY); setModal('add') }
  const openEdit = (m) => {
    setForm({
      name: m.name, group_id: m.group_id || '',
      start_date: m.start_date, end_date: m.end_date || '',
      times_per_day: m.times_per_day,
      schedule_times: m.schedule_times || ['08:00'],
      notes: m.notes || '', active: m.active,
    })
    setModal(m)
  }

  const setTimesPerDay = (n) => {
    const num = parseInt(n) || 1
    const current = form.schedule_times || []
    const next = Array.from({ length: num }, (_, i) => current[i] || '08:00')
    setForm(f => ({ ...f, times_per_day: num, schedule_times: next }))
  }

  const setTimeAt = (i, val) => {
    const times = [...(form.schedule_times || [])]
    times[i] = val
    setForm(f => ({ ...f, schedule_times: times }))
  }

  const save = async () => {
    if (!form.name.trim()) return
    setSaving(true)
    const payload = {
      name: form.name.trim(),
      group_id: form.group_id || null,
      start_date: form.start_date,
      end_date: form.end_date || null,
      times_per_day: form.times_per_day,
      schedule_times: form.schedule_times,
      notes: form.notes,
      active: form.active,
    }
    if (modal === 'add') {
      await supabase.from('medicines').insert(payload)
    } else {
      await supabase.from('medicines').update(payload).eq('id', modal.id)
    }
    setSaving(false)
    setModal(null)
  }

  const remove = async (id) => {
    if (!confirm('Delete this medicine?')) return
    await supabase.from('medicines').delete().eq('id', id)
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-title">Medicines</div>
        <button className="btn btn-primary" onClick={openAdd}><Plus size={14} /> Add Medicine</button>
      </div>

      {loading && <div style={{ color: 'var(--text3)', fontSize: 13 }}>Loading…</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {medicines.map(m => (
          <div key={m.id} className="med-card">
            <div className="med-card-top">
              <div>
                <div className="med-name">{m.name}</div>
                <div className="med-meta">
                  {m.medicine_groups?.name && <span className="pill pill-purple" style={{ marginRight: 6 }}>{m.medicine_groups.name}</span>}
                  {m.start_date} {m.end_date ? `→ ${m.end_date}` : '(ongoing)'}
                  {!m.active && <span className="pill pill-red" style={{ marginLeft: 6 }}>Inactive</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(m)}><Edit2 size={12} /></button>
                <button className="btn btn-danger btn-sm" onClick={() => remove(m.id)}><Trash2 size={12} /></button>
              </div>
            </div>
            <div className="times-row">
              {(m.schedule_times || []).map((t, i) => (
                <span key={i} className="time-chip">{t}</span>
              ))}
              <span style={{ fontSize: 11, color: 'var(--text3)' }}>{m.times_per_day}× daily</span>
            </div>
            {m.notes && <div style={{ fontSize: 12, color: 'var(--text2)' }}>{m.notes}</div>}
          </div>
        ))}
        {!loading && medicines.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">💊</div>
            <p>No medicines added yet. Click "Add Medicine" to start.</p>
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">{modal === 'add' ? 'Add Medicine' : 'Edit Medicine'}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}><X size={14} /></button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label className="label">Medicine name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Metformin 500mg" autoFocus />
              </div>

              <div className="field">
                <label className="label">Group (optional)</label>
                <select value={form.group_id} onChange={e => setForm(f => ({ ...f, group_id: e.target.value }))}>
                  <option value="">No group</option>
                  {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label className="label">Start date *</label>
                  <input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} />
                </div>
                <div className="field">
                  <label className="label">End date (leave empty = ongoing)</label>
                  <input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} />
                </div>
              </div>

              <div className="field">
                <label className="label">Times per day</label>
                <select value={form.times_per_day} onChange={e => setTimesPerDay(e.target.value)}>
                  {[1,2,3,4,5,6].map(n => <option key={n} value={n}>{n}× per day</option>)}
                </select>
              </div>

              <div className="field">
                <label className="label">Schedule times</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {(form.schedule_times || []).map((t, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Clock size={13} style={{ color: 'var(--text3)' }} />
                      <input type="time" value={t} onChange={e => setTimeAt(i, e.target.value)} style={{ width: 110 }} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="field">
                <label className="label">Notes (optional)</label>
                <input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="e.g. Take with food" />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" id="active" checked={form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} style={{ width: 'auto' }} />
                <label htmlFor="active" style={{ fontSize: 13, cursor: 'pointer' }}>Medicine is active</label>
              </div>

              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
                <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
                <button className="btn btn-primary" onClick={save} disabled={saving}>
                  {saving ? 'Saving…' : modal === 'add' ? 'Add Medicine' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
