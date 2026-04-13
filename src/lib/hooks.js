import { useState, useEffect } from 'react'
import { supabase } from './supabase'

export function useMedicines() {
  const [medicines, setMedicines] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = async () => {
    const { data } = await supabase
      .from('medicines')
      .select('*, medicine_groups(name)')
      .order('created_at', { ascending: true })
    setMedicines(data || [])
    setLoading(false)
  }

  useEffect(() => {
    fetch()
    const sub = supabase.channel('medicines-ch')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'medicines' }, fetch)
      .subscribe()
    return () => supabase.removeChannel(sub)
  }, [])

  return { medicines, loading, refetch: fetch }
}

export function useGroups() {
  const [groups, setGroups] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = async () => {
    const { data } = await supabase
      .from('medicine_groups')
      .select('*, medicines(id, name)')
      .order('created_at', { ascending: true })
    setGroups(data || [])
    setLoading(false)
  }

  useEffect(() => {
    fetch()
    const sub = supabase.channel('groups-ch')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'medicine_groups' }, fetch)
      .subscribe()
    return () => supabase.removeChannel(sub)
  }, [])

  return { groups, loading, refetch: fetch }
}

export function useSettings() {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetch = async () => {
    const { data } = await supabase.from('settings').select('*').single()
    setSettings(data)
    setLoading(false)
  }

  const update = async (patch) => {
    await supabase.from('settings').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', 1)
    fetch()
  }

  useEffect(() => {
    fetch()
  }, [])

  return { settings, loading, update }
}

export function useTodayLogs() {
  const [logs, setLogs] = useState([])
  const today = new Date().toISOString().slice(0, 10)

  const fetch = async () => {
    const { data } = await supabase
      .from('dose_logs')
      .select('*, medicines(name)')
      .eq('scheduled_date', today)
    setLogs(data || [])
  }

  useEffect(() => {
    fetch()
    const sub = supabase.channel('logs-ch')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dose_logs' }, fetch)
      .subscribe()
    return () => supabase.removeChannel(sub)
  }, [])

  return { logs, refetch: fetch }
}
