import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { friendlyError } from '../lib/errors'
import { rpc } from '../lib/api'
import { useAuth } from '../auth/AuthContext'
import { normalizeState, type Player, type PlayerState, type SessionData, type SessionStatus, type Todo, type TrainingSession } from './logic'

const fail = (e: { message: string } | null) => { if (e) throw new Error(friendlyError(e.message)) }
/** Migration 0011 noch nicht ausgeführt: Supabase kennt die Tabelle nicht. */
const isMissingTable = (m: string) => /training_\w+/.test(m) && /(schema cache|does not exist)/i.test(m)

interface Snapshot { me: Player | null; partner: Player | null; incoming: Player[]; sessions: TrainingSession[]; todos: Todo[] }
interface TrainingApi extends Snapshot {
  uid: string; loading: boolean; missing: boolean; error: string | null; clearError: () => void; reload: () => Promise<void>
  mine: TrainingSession[]; theirs: TrainingSession[]
  /** Führt eine Änderung aus, meldet Fehler und lädt neu. Liefert true bei Erfolg. */
  run: (fn: () => Promise<unknown>) => Promise<boolean>
  saveState: (change: (s: PlayerState) => PlayerState) => Promise<void>
  setPartner: (id: string | null) => Promise<void>
  addSession: (exercise: string, data: SessionData, status: SessionStatus) => Promise<string>
  patchSession: (id: string, patch: { status?: SessionStatus; data?: SessionData; done_at?: string }) => Promise<void>
  removeSession: (id: string) => Promise<void>
  addTodo: (text: string, duo: boolean) => Promise<void>
  patchTodo: (id: string, patch: { text?: string; done_at?: string | null; done_by?: string | null }) => Promise<void>
  removeTodo: (id: string) => Promise<void>
  share: (id: string) => Promise<unknown>
  cheer: (id: string) => Promise<unknown>
}
const Ctx = createContext<TrainingApi | null>(null)
const EMPTY: Snapshot = { me: null, partner: null, incoming: [], sessions: [], todos: [] }

async function fetchAll(uid: string): Promise<Snapshot> {
  const [p, s, t] = await Promise.all([
    supabase.from('training_players').select('profile_id, partner_id, state'),
    supabase.from('training_sessions').select('id, profile_id, origin_id, status, exercise, data, cheered_at, done_at, created_at').order('created_at', { ascending: false }),
    supabase.from('training_todos').select('id, profile_id, is_duo, text, done_at, done_by, created_at').order('created_at', { ascending: true }),
  ])
  const err = p.error ?? s.error ?? t.error
  if (err) throw new Error(err.message)
  const players = (p.data as Player[]).map((x) => ({ ...x, state: normalizeState(x.state) }))
  const me = players.find((x) => x.profile_id === uid) ?? null
  const others = players.filter((x) => x.profile_id !== uid)
  return { me, partner: others.find((x) => x.profile_id === me?.partner_id) ?? null, incoming: others.filter((x) => x.profile_id !== me?.partner_id), sessions: s.data as TrainingSession[], todos: t.data as Todo[] }
}

export function TrainingProvider({ children }: { children: ReactNode }) {
  const uid = useAuth().profile!.id
  const [snap, setSnap] = useState<Snapshot>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [missing, setMissing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const seq = useRef(0)
  const saving = useRef<Promise<unknown>>(Promise.resolve())

  const reload = useCallback(async () => {
    const n = ++seq.current
    try {
      const next = await fetchAll(uid)
      if (n === seq.current) { setSnap(next); setMissing(false) }
    } catch (e) {
      const m = e instanceof Error ? e.message : ''
      if (n === seq.current) { if (isMissingTable(m)) setMissing(true); else setError(friendlyError(m)) }
    } finally { setLoading(false) }
  }, [uid])

  // Aktuell halten: beim Öffnen, beim Zurückkehren und alle 30 Sekunden, solange die Seite sichtbar ist
  useEffect(() => {
    void reload()
    const tick = () => { if (document.visibilityState === 'visible') void reload() }
    const t = setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick) }
  }, [reload])

  const run = useCallback(async (fn: () => Promise<unknown>) => {
    try { setError(null); await fn(); await reload(); return true } catch (e) { setError(e instanceof Error ? e.message : 'Unbekannter Fehler.'); return false }
  }, [reload])

  const value = useMemo<TrainingApi>(() => ({
    ...snap, uid, loading, missing, error, clearError: () => setError(null), reload, run,
    mine: snap.sessions.filter((s) => s.profile_id === uid),
    theirs: snap.sessions.filter((s) => s.profile_id !== uid),
    saveState: (change) => {
      // Nacheinander, damit zwei schnelle Häkchen sich nicht gegenseitig überschreiben
      const job = saving.current.catch(() => undefined).then(async () => {
        // Immer vom gespeicherten Stand ausgehen, sonst überschreibt ein zweites Gerät die Änderungen
        const { data, error: e } = await supabase.from('training_players').select('state').eq('profile_id', uid).maybeSingle()
        fail(e)
        const state = change(normalizeState((data as { state: PlayerState } | null)?.state))
        if (data) fail((await supabase.from('training_players').update({ state }).eq('profile_id', uid)).error)
        else fail((await supabase.from('training_players').insert({ profile_id: uid, state })).error)
      })
      saving.current = job
      return job
    },
    setPartner: async (id) => fail((await supabase.from('training_players').update({ partner_id: id }).eq('profile_id', uid)).error),
    addSession: async (exercise, data, status) => {
      const id = crypto.randomUUID()
      fail((await supabase.from('training_sessions').insert({ id, profile_id: uid, exercise, data, status })).error)
      return id
    },
    patchSession: async (id, patch) => fail((await supabase.from('training_sessions').update(patch).eq('id', id)).error),
    removeSession: async (id) => fail((await supabase.from('training_sessions').delete().eq('id', id)).error),
    addTodo: async (text, duo) => fail((await supabase.from('training_todos').insert({ profile_id: uid, is_duo: duo, text })).error),
    patchTodo: async (id, patch) => fail((await supabase.from('training_todos').update(patch).eq('id', id)).error),
    removeTodo: async (id) => fail((await supabase.from('training_todos').delete().eq('id', id)).error),
    share: (id) => rpc('training_share_session', { p_session: id }),
    cheer: (id) => rpc('training_cheer', { p_session: id }),
  }), [snap, uid, loading, missing, error, reload, run])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useTraining(): TrainingApi {
  const c = useContext(Ctx)
  if (!c) throw new Error('useTraining muss innerhalb von TrainingProvider verwendet werden')
  return c
}
