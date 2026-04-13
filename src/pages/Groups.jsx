import { useState } from 'react'
import { useGroups } from '../lib/hooks'
import { supabase } from '../lib/supabase'
import { Plus, Trash2, X, Layers } from 'lucide-react'

export default function Groups() {
  const { groups, loading } = useGroups()
  const [modal, setModal] = useState(false)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!name.trim()) return
    setSaving(true)
    await supabase.from('medicine_groups').insert({ name: name.trim() })
    setSaving(false)
    setModal(false)
    setName('')
  }

  const remove = async (id, medCount) => {
    if (medCount > 0) {
      if (!confirm(`This group has ${medCount} medicine(s). Medicines will be ungrouped. Continue?`)) return
    } else {
      if (!confirm('Delete this group?')) return
    }
    await supabase.from('medicine_groups').delete().eq('id', id)
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Groups</div>
          <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 2 }}>
            Group medicines taken together — Remy will show them as one alarm
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setModal(true)}><Plus size={14} /> Add Group</button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {groups.map(g => (
          <div key={g.id} className="card">
            <div style={{ display: 'flex', alignItems: 'center', justify: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
                <Layers size={16} style={{ color: 'var(--accent)' }} />
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{g.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>
                    {g.medicines?.length || 0} medicine{g.medicines?.length !== 1 ? 's' : ''}
                    {g.medicines?.length > 0 && ': ' + g.medicines.map(m => m.name).join(', ')}
                  </div>
                </div>
              </div>
              <button className="btn btn-danger btn-sm" onClick={() => remove(g.id, g.medicines?.length || 0)}>
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        ))}
        {!loading && groups.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">🗂️</div>
            <p>No groups yet. Create a group to bundle medicines taken together.</p>
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal" style={{ maxWidth: 360 }}>
            <div className="modal-header">
              <div className="modal-title">New Group</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(false)}><X size={14} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label className="label">Group name</label>
                <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Morning pills" autoFocus onKeyDown={e => e.key === 'Enter' && save()} />
              </div>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Create Group'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
