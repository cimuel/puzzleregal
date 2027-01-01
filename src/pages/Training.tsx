import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { rpc, type ShelfRow } from '../lib/api'
import { todayIso } from '../lib/time'
import { useAsync } from '../hooks/useAsync'
import { useMembers } from '../hooks/useMembers'
import { TrainingProvider, useTraining } from '../training/useTraining'
import { Coins, Gold, Icon, Scene, Thumb } from '../training/Pixel'
import {
  CHALLENGE_COINS, CHECK_COINS, CHEER_COINS, DUO_CHEST, EXERCISES, FOCUS_COINS, ITEMS, MAX_FOCUS, PRED_COINS, SPM_ROUNDS, STAGE_GOLD, TODO_COINS, TODO_MAX_PER_DAY, VIDEO, WEEK_GOAL,
  addTick, claimStage, clock, dayKey, daysUntil, doneInWeek, elapsed, exercise, goldOf, itemKey, lapName, level, newSessionData, owns, randomFind, removeTick, rewardFor, stageDone, stageOf, todoBonus, todoRows, wallet, weekKey, weeklyChallenges, weekStreak,
  type Challenge, type Exercise, type Item, type Look, type PuzzleRef, type Reward, type SessionData, type Slot, type TodoRow, type TrainingSession,
} from '../training/logic'
import '../training/training.css'

const SPM_URL = 'https://worldjigsawpuzzle.org/schweizerpuzzlemeisterschaft/2027/register'
const fmtDate = (s: string) => new Date(s).toLocaleDateString('de-CH', { day: 'numeric', month: 'short', year: 'numeric' })
const Box = ({ children, className = '' }: { children: ReactNode; className?: string }) => <section className={`tr-box tr-stack ${className}`}>{children}</section>

export function Training() {
  return <div className="tr"><TrainingProvider><Shell /></TrainingProvider></div>
}

function Shell() {
  const t = useTraining()
  const { pathname } = useLocation()
  // Sprungziele wie /uebungen/pick scrollen selbst, siehe useJump
  useEffect(() => { if (!/^\/training\/(uebungen|todo)\/./.test(pathname)) window.scrollTo(0, 0) }, [pathname])
  if (t.loading) return <p role="status" className="px p-10 text-center text-xl text-white">Die Puzzlestube wird aufgeschlossen …</p>
  if (t.missing) return (
    <Box><h2>Der Trainingsbereich ist noch nicht eingeschaltet</h2>
      <p>In der Datenbank fehlt die Ergänzung <b>0011_training.sql</b>. Eine Admin-Person führt sie einmal im Supabase SQL Editor aus, danach diese Seite neu laden.</p></Box>)
  return (<>
    {t.me && (
      <nav className="tr-tabs" aria-label="Training">
        {([['', 'home', 'Stube'], ['/uebungen', 'train', 'Übungen'], ['/todo', 'list', 'To-do'], ['/laden', 'shop', 'Laden'], ['/tagebuch', 'book', 'Tagebuch']] as const).map(([to, ic, label]) => (
          <NavLink key={to} to={`/training${to}`} end={!to} className={({ isActive }) => `tr-tab ${isActive ? 'active' : ''}`}><Icon name={ic} />{label}</NavLink>))}
      </nav>)}
    <div className="tr-stack">
      {t.error && <div role="alert" className="tr-box tr-row"><span className="grow">{t.error}</span><button className="tr-x" aria-label="Meldung schliessen" onClick={t.clearError}>×</button></div>}
      {!t.me ? (t.error ? <button className="tr-btn" onClick={() => void t.reload()}>Nochmals laden</button> : <Onboarding />) : (
        <Routes>
          <Route index element={<Yard />} />
          <Route path="todo/:ex?" element={<TodoPage />} />
          <Route path="uebungen/:ex?" element={<Exercises />} />
          <Route path="plan/:ex" element={<Plan />} />
          <Route path="lauf/:id" element={<Run />} />
          <Route path="reflexion/:id" element={<Reflect />} />
          <Route path="laden" element={<Shop />} />
          <Route path="tagebuch" element={<Journal />} />
          <Route path="*" element={<Navigate to="/training" replace />} />
        </Routes>)}
    </div>
  </>)
}

const FREE_COLORS = ITEMS.filter((i) => i.slot === 'color' && i.price === 0)
function Swatches({ items, value, onPick }: { items: Item[]; value: string; onPick: (i: Item) => void }) {
  return <div className="tr-grid">{items.map((i) => <button key={i.id} type="button" className="tr-item" aria-pressed={value === i.id} onClick={() => onPick(i)}><Thumb slot="color" id={i.id} color={i.id} />{i.name}</button>)}</div>
}

function Onboarding() {
  const t = useTraining()
  const [color, setColor] = useState(FREE_COLORS[0].id)
  return (
    <>
      <h1>Willkommen in der Puzzlestube</h1>
      <div className="tr-frame"><Scene label="Dein Puzzlemensch in der Puzzlestube" me={{ color }} pr={0.3} solo wave /></div>
      <Box><h2>Such dir eine Farbe aus</h2>
        <Swatches items={FREE_COLORS} value={color} onPick={(i) => setColor(i.id)} />
        <p>Für jedes Training mit Reflexion bekommst du Teilchen. Damit kaufst du Hüte, Tiere, Tische und Hintergründe.</p>
        <button className="tr-btn big" onClick={() => void t.run(() => t.saveState((s) => ({ ...s, look: { ...s.look, color } })))}>Loslegen</button></Box>
    </>
  )
}

/** Titel einer Seite mit Kontostand */
function Head({ children }: { children: ReactNode }) {
  const t = useTraining()
  return <div className="tr-row" style={{ justifyContent: 'space-between' }}><h1>{children}</h1><span className="tr-tag tr-purse"><Coins n={wallet(t.me!.state, t.mine).coins} /><Gold n={goldOf(t.me!.state)} /></span></div>
}

function Yard() {
  const t = useTraining()
  const members = useMembers()
  const me = t.me!
  const now = new Date()
  const week = weekKey(now)
  const w = wallet(me.state, t.mine), lv = level(w.earned)
  const mineN = doneInWeek(t.mine, week), theirN = doneInWeek(t.theirs, week)
  const days = daysUntil(now, 2027, 10, 9)
  const open = t.mine.filter((s) => s.status !== 'done')
  const partnerName = t.partner ? members.names.get(t.partner.profile_id) ?? 'Dein Duo' : null
  const chest = `duo-${week}`, chestOpen = mineN >= 2 && theirN >= 2, claimed = chest in me.state.bonus
  return (
    <>
      <h1 className="sr-only">Training</h1>
      <div className="tr-frame">
        <div className="tr-hud"><Coins n={w.coins} /><Gold n={goldOf(me.state)} /><span>Stufe {lv.level}, {lv.title}</span><span style={{ marginLeft: 'auto' }}>{days > 1 ? `noch ${days} Tage bis zur SPM` : days === 1 ? 'Morgen ist SPM!' : days >= -1 ? 'Heute ist SPM!' : 'SPM 2027 geschafft'}</span></div>
        <Scene label={`Dein Puzzlemensch${partnerName ? ` und der von ${partnerName}` : ''} am Puzzletisch`} me={me.state.look} you={t.partner?.state.look ?? null} pr={(mineN + theirN) / (t.partner ? WEEK_GOAL * 2 : WEEK_GOAL)} />
      </div>
      {open.length > 0 && <Box><h2>Weitermachen</h2><OpenList list={open} /></Box>}
      <Link to="/training/uebungen" className="tr-btn big">{open.length ? 'Weitere Übung planen' : 'Training starten'}</Link>
      <div className="tr-two">
        <div className="tr-stack"><TodoSummary /><Challenges /></div>
        <div className="tr-stack">
          <Box>
            <h2>Diese Woche</h2>
            <p>Das Puzzle auf dem Tisch wächst mit jedem Training, {WEEK_GOAL} pro Person füllen es.</p>
            <Progress label="Du" n={mineN} />
            {t.partner && <Progress label={partnerName!} n={theirN} />}
            {weekStreak(t.mine, now) > 1 && <p><span className="tr-tag">{weekStreak(t.mine, now)} Wochen in Folge</span></p>}
            <div><div className="tr-row" style={{ justifyContent: 'space-between' }}><span>Stufe {lv.level}</span><span className="tr-small">noch {lv.to - w.earned} Teilchen bis Stufe {lv.level + 1}</span></div><div className="tr-bar"><i style={{ width: `${((w.earned - lv.from) / (lv.to - lv.from)) * 100}%` }} /></div></div>
            {t.partner && (claimed ? <p>Duo-Truhe für diese Woche geöffnet.</p> : chestOpen
              ? <button className="tr-btn" onClick={() => void t.run(() => t.saveState((s) => ({ ...s, bonus: { ...s.bonus, [chest]: { d: dayKey(new Date()), n: DUO_CHEST } } })))}>Duo-Truhe öffnen <Coins n={DUO_CHEST} plus /></button>
              : <p className="tr-small">Duo-Truhe mit {DUO_CHEST} Teilchen: öffnet sich, sobald ihr beide diese Woche 2 Trainings abgeschlossen habt.</p>)}
          </Box>
          <DuoBox />
          <Box>
            <h2>Euer Ziel: SPM 2027</h2>
            <p>Winterthur, 9. und 10. Oktober, 500 Teile pro Runde.</p>
            <ul className="tr-list">{SPM_ROUNDS.map((r) => <li key={r.text} className="tr-row" style={{ justifyContent: 'space-between' }}><span><b>{r.text}</b><br /><span className="tr-small">{r.time}</span></span><span className="tr-tag">{r.limit}</span></li>)}</ul>
            <p className="tr-small">2026 schafften 157 von 278 Paaren die Qualifikation in höchstens 60 Minuten. Quelle: <a href={SPM_URL} target="_blank" rel="noreferrer">worldjigsawpuzzle.org</a>, Stand 1. Januar 2027. Zeiten vor der Anreise prüfen.</p>
          </Box>
        </div>
      </div>
    </>
  )
}
function Challenges() {
  const t = useTraining()
  const shelf = useShelf(true)
  const week = weekKey(new Date())
  const list = useMemo(() => { const all = shelf.data ?? []; return weeklyChallenges(all.filter((x) => x.mine), all, week, t.uid) }, [shelf.data, week, t.uid])
  if (!list.length) return null
  return <Box><h2>Regal-Challenges</h2><p className="tr-small">Jede Woche neu, mit Puzzles aus {t.partner ? 'euren Regalen' : 'deinem Regal'}. Je {CHALLENGE_COINS} Teilchen extra.</p>
    <ul className="tr-list">{list.map((c) => {
      const s = t.mine.find((x) => x.data.challenge === c.key)
      return <li key={c.key} className="tr-row"><span className="grow"><b>{c.ex.name}</b><br />{c.text}</span>{s?.status === 'done' ? <span className="tr-tag">Geschafft</span> : s ? <span className="tr-tag">Geplant</span> : <Link className="tr-btn alt" to={`/training/plan/${c.ex.id}`} state={{ challenge: { key: c.key, puzzles: c.puzzles } }}>Annehmen</Link>}</li>
    })}</ul></Box>
}
const Progress = ({ label, n, of = WEEK_GOAL }: { label: string; n: number; of?: number }) => <div><div className="tr-row" style={{ justifyContent: 'space-between' }}><span>{label}</span><span>{n} von {of}</span></div><div className="tr-bar"><i style={{ width: `${Math.min(1, n / Math.max(1, of)) * 100}%` }} /></div></div>

function OpenList({ list }: { list: TrainingSession[] }) {
  const t = useTraining()
  const [del, setDel] = useState<string | null>(null)
  return (
    <ul className="tr-list">{list.map((s) => {
      const to = s.status === 'reflect' ? `/training/reflexion/${s.id}` : `/training/lauf/${s.id}`
      return <li key={s.id} className="tr-row"><span className="grow"><b>{exercise(s.exercise).name}</b><br /><span className="tr-small">{[s.data.title, s.origin_id ? 'gemeinsam gepuzzelt' : ''].filter(Boolean).join(', ') || fmtDate(s.created_at)}</span></span>
        {del === s.id ? <><button className="tr-btn red" onClick={() => void t.run(() => t.removeSession(s.id))}>Wirklich löschen</button><button className="tr-btn alt" onClick={() => setDel(null)}>Behalten</button></>
          : <><Link className="tr-btn" to={to}>{s.status === 'planned' ? 'Starten' : s.status === 'running' ? 'Weiter' : 'Reflektieren'}</Link><button className="tr-x" aria-label={`${exercise(s.exercise).name} löschen`} onClick={() => setDel(s.id)}>×</button></>}
      </li>
    })}</ul>
  )
}

function TodoSummary() {
  const t = useTraining()
  const me = t.me!.state
  return (
    <Box><h2>To-do-Liste</h2>
      {[false, true].map((duo) => { const rows = todoRows(duo, me, t.mine, t.partner?.state, t.theirs), stage = stageOf(me, duo); return <Progress key={String(duo)} label={`${duo ? 'Paar' : 'Einzel'}: jede Übung ${stage}×`} n={stageDone(rows, stage)} of={rows.length} /> })}
      <Link className="tr-btn alt" to="/training/todo">Liste öffnen und abhaken</Link></Box>)
}

/** Springt zur Übung aus der Adresse (z. B. /uebungen/pick) und öffnet dafür «Einzel» oder «Paar». */
function useJump() {
  const { ex } = useParams()
  const { key } = useLocation()
  const target = EXERCISES.find((e) => e.id === ex)
  const [duo, setDuo] = useState(!!target?.duo)
  const goal = target?.id, goalDuo = target?.duo
  useEffect(() => { if (goalDuo !== undefined) setDuo(goalDuo) }, [goalDuo, key])
  useEffect(() => {
    if (!goal || duo !== goalDuo) return
    const el = document.getElementById(`uebung-${goal}`)
    el?.scrollIntoView?.({ block: 'start' })
    el?.focus({ preventScroll: true })
    // Nur beim Ankommen springen, nicht beim Umschalten von Hand
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goal, key])
  return { goal, duo, setDuo }
}

function TodoPage() {
  const t = useTraining()
  const { goal, duo, setDuo } = useJump()
  const [busy, setBusy] = useState(false)
  const me = t.me!.state
  const stage = stageOf(me, duo), rows = todoRows(duo, me, t.mine, t.partner?.state, t.theirs), done = stageDone(rows, stage)
  const change = async (fn: Parameters<typeof t.saveState>[0]) => { setBusy(true); await t.run(() => t.saveState(fn)); setBusy(false) }
  const tick = (r: TodoRow, on: boolean) => void change((s) => on ? addTick(s, r.ex.id, crypto.randomUUID().slice(0, 8), dayKey(new Date())) : removeTick(s, r.own[r.own.length - 1].id))
  return (
    <>
      <Head>To-do-Liste</Head>
      <Box>
        <div className="tr-seg"><button aria-pressed={!duo} onClick={() => setDuo(false)}>Einzel</button><button aria-pressed={duo} onClick={() => setDuo(true)}>Paar</button></div>
        <h2>Runde {stage}: jede Übung {stage}×</h2>
        <Progress label="Geschafft" n={done} of={rows.length} />
        {done === rows.length
          ? <button className="tr-btn big" disabled={busy} onClick={() => void change((s) => claimStage(s, duo, stage))}>Runde {stage} geschafft! Goldteile holen <Gold n={STAGE_GOLD} plus /></button>
          : <div className="tr-row"><span>Belohnung:</span><Gold n={STAGE_GOLD} plus /><span>Danach kommt jede Übung {stage + 1}×.</span></div>}
        <p className="tr-small">Trainings mit Reflexion haken sich selbst ab. Hast du ohne App geübt, tipp das Kästchen an. Wie eine Übung geht, steht unter <Link to="/training/uebungen">Übungen</Link>.</p>
        {duo && <p className="tr-small">{t.partner ? 'Diese Häkchen gehören euch beiden. Ein gemeinsames Training zählt einmal.' : 'Sobald ihr als Duo verbunden seid, zählen hier die Häkchen von euch beiden.'}</p>}
      </Box>
      <Box>
        <ul className="tr-list">{rows.map((r) => {
          const ok = r.count >= stage, fixed = r.count - r.own.length
          return <li key={r.ex.id} id={`uebung-${r.ex.id}`} tabIndex={-1} className={`tr-todo tr-jump ${ok ? 'done' : ''} ${goal === r.ex.id ? 'goal' : ''}`}>
            <div><h3>{r.ex.name}</h3><p className="tr-small">{r.ex.short}</p><Link className="tr-more" to={`/training/uebungen/${r.ex.id}`}>Erklärt unter Übungen: {r.ex.name}</Link></div>
            <span className="tr-tag">{Math.min(r.count, stage)} von {stage}</span>
            <div className="tr-boxes">{Array.from({ length: stage }, (_, i) => <label key={i} className="tr-check"><input type="checkbox" aria-label={`${r.ex.name}, ${i + 1}. Mal`} checked={i < r.count} disabled={busy || i < fixed || (i < r.count && r.count > stage)} onChange={(e) => tick(r, e.target.checked)} /></label>)}</div>
            <Link className={`tr-btn ${ok ? 'alt' : ''}`} to={`/training/plan/${r.ex.id}`}>Trainieren</Link></li>
        })}</ul>
        <p className="tr-small">Von Hand abgehakt gibt es {TODO_COINS} Teilchen (höchstens {TODO_MAX_PER_DAY}-mal pro Tag), für ein Training mit Reflexion deutlich mehr.</p>
      </Box>
      <OwnTasks key={String(duo)} duo={duo} />
    </>
  )
}

/** Freie Notizen wie «Zwei 99er bereitlegen», zusätzlich zu den Übungen */
function OwnTasks({ duo }: { duo: boolean }) {
  const t = useTraining()
  const [text, setText] = useState('')
  const [edit, setEdit] = useState<{ id: string; text: string } | null>(null)
  const [showDone, setShowDone] = useState(false)
  const list = t.todos.filter((x) => x.is_duo === duo && (x.is_duo || x.profile_id === t.uid))
  const open = list.filter((x) => !x.done_at), done = list.filter((x) => x.done_at).reverse()
  async function add(e: FormEvent) { e.preventDefault(); const v = text.trim(); if (v && await t.run(() => t.addTodo(v, duo))) setText('') }
  const toggle = (id: string, on: boolean) => t.run(async () => {
    await t.patchTodo(id, { done_at: on ? new Date().toISOString() : null, done_by: on ? t.uid : null })
    await t.saveState((s) => todoBonus(s, id, on, dayKey(new Date())))
  })
  const row = (x: (typeof list)[number]) => (
    <li key={x.id} className="tr-row">
      {edit?.id === x.id ? (
        <form className="tr-row grow" onSubmit={async (e) => { e.preventDefault(); const v = edit.text.trim(); if (v && await t.run(() => t.patchTodo(x.id, { text: v }))) setEdit(null) }}>
          <input className="tr-in grow" aria-label="Aufgabe ändern" autoFocus maxLength={200} value={edit.text} onChange={(e) => setEdit({ id: x.id, text: e.target.value })} /><button className="tr-btn">Sichern</button></form>
      ) : (<>
        <label className={`tr-check ${x.done_at ? 'done' : ''}`}><input type="checkbox" checked={!!x.done_at} disabled={!!x.done_at && x.done_by !== t.uid} onChange={(e) => void toggle(x.id, e.target.checked)} /><span>{x.text}</span></label>
        {!x.done_at && <button className="tr-x" aria-label={`«${x.text}» ändern`} onClick={() => setEdit({ id: x.id, text: x.text })}>✎</button>}
        <button className="tr-x" aria-label={`«${x.text}» löschen`} onClick={() => void t.run(() => t.removeTodo(x.id))}>×</button></>)}
    </li>)
  return (
    <details className="tr-box"><summary className="tr-sum">Eigene Aufgaben{open.length ? ` (${open.length} offen)` : ''}</summary><div className="tr-stack">
      <p className="tr-small">Was sonst noch ansteht und keine Übung ist.</p>
      <form className="tr-row" onSubmit={add}><input className="tr-in grow" aria-label="Neue Aufgabe" placeholder={duo ? 'z. B. Samstag Generalprobe' : 'z. B. Zwei 99er bereitlegen'} maxLength={200} value={text} onChange={(e) => setText(e.target.value)} /><button className="tr-btn" disabled={!text.trim()}>Hinzufügen</button></form>
      {open.length ? <ul className="tr-list">{open.map(row)}</ul> : <p>{done.length ? 'Alles erledigt.' : 'Noch leer.'}</p>}
      {done.length > 0 && <><button className="tr-btn alt" aria-expanded={showDone} onClick={() => setShowDone(!showDone)}>{done.length} erledigt {showDone ? 'ausblenden' : 'anzeigen'}</button>{showDone && <ul className="tr-list">{done.slice(0, 50).map(row)}</ul>}</>}
      <p className="tr-small">{TODO_COINS} Teilchen pro erledigte Aufgabe, höchstens {TODO_MAX_PER_DAY} Aufgaben pro Tag.</p>
    </div></details>
  )
}

function DuoBox() {
  const t = useTraining()
  const members = useMembers()
  const [pick, setPick] = useState('')
  const pid = t.me!.partner_id, name = (id: string) => members.names.get(id) ?? 'Jemand'
  const [leave, setLeave] = useState(false)
  if (t.partner) return (
    <Box><h2>Duo mit {name(t.partner.profile_id)}</h2><p>Ihr seht gegenseitig Figur, Trainings und Reflexionen.</p>
      {leave ? <div className="tr-row"><button className="tr-btn red" onClick={() => void t.run(() => t.setPartner(null)).then(() => setLeave(false))}>Wirklich auflösen</button><button className="tr-btn alt" onClick={() => setLeave(false)}>Zusammenbleiben</button></div> : <div><button className="tr-btn alt" onClick={() => setLeave(true)}>Duo auflösen</button></div>}</Box>)
  return (
    <Box><h2>Duo verbinden</h2>
      {t.incoming.map((p) => <div key={p.profile_id} className="tr-row"><span className="grow"><b>{name(p.profile_id)}</b> möchte mit dir ein Duo bilden.</span><button className="tr-btn" onClick={() => void t.run(() => t.setPartner(p.profile_id))}>Annehmen</button></div>)}
      {pid ? <><p>Warte auf <b>{name(pid)}</b>. Sie oder er öffnet «Training» und nimmt an.</p><div><button className="tr-btn alt" onClick={() => void t.run(() => t.setPartner(null))}>Anfrage zurückziehen</button></div></> : (
        <><p className="tr-small">Wähle deine Duo-Person. Sie braucht ein Konto im Puzzleregal. Erst wenn beide zustimmen, seht ihr die Trainings voneinander.</p>
          <div className="tr-row"><select className="tr-in grow" aria-label="Duo-Person" value={pick} onChange={(e) => setPick(e.target.value)}><option value="">Bitte wählen</option>{members.approved.filter((m) => m.id !== t.uid).map((m) => <option key={m.id} value={m.id}>{m.display_name}</option>)}</select>
            <button className="tr-btn" disabled={!pick} onClick={() => void t.run(() => t.setPartner(pick))}>Anfragen</button></div></>)}
    </Box>)
}

function SourceLink({ ex }: { ex: Exercise }) {
  const s = ex.source
  if (s.kind === 'amelia') return <a href={`${VIDEO}&t=${s.sec}s`} target="_blank" rel="noreferrer">Amelias Video ab {s.at}</a>
  if (s.kind === 'web') return <a href={s.url} target="_blank" rel="noreferrer">{s.label}</a>
  return <>{s.label}</>
}

function Exercises() {
  const t = useTraining()
  const { goal, duo, setDuo } = useJump()
  const focus = t.me!.state.focus
  const toggle = (id: string) => void t.run(() => t.saveState((s) => ({ ...s, focus: s.focus.includes(id) ? s.focus.filter((x) => x !== id) : s.focus.length < MAX_FOCUS ? [...s.focus, id] : s.focus })))
  const list = EXERCISES.filter((e) => e.duo === duo).sort((a, b) => Number(focus.includes(b.id)) - Number(focus.includes(a.id)))
  return (
    <>
      <Head>Übungen</Head>
      <Box><p>Setz 3 bis {MAX_FOCUS} Übungen in den Fokus und bleib ein paar Wochen dabei, so empfiehlt es Amelia (<a href={`${VIDEO}&t=952s`} target="_blank" rel="noreferrer">15:52</a>). Übungen im Fokus bringen {FOCUS_COINS} Teilchen extra.</p>
        <div className="tr-row"><div className="tr-seg"><button aria-pressed={!duo} onClick={() => setDuo(false)}>Einzel</button><button aria-pressed={duo} onClick={() => setDuo(true)}>Paar</button></div><span>{focus.length} von {MAX_FOCUS} im Fokus</span></div>
        {duo && <p className="tr-small">Amelias Video behandelt das Training allein. Die Paarübungen stammen aus anderen Quellen oder sind eigene Ideen, es steht jeweils dabei.</p>}</Box>
      <div className="tr-two">{list.map((e) => {
        const f = focus.includes(e.id), n = t.mine.filter((s) => s.exercise === e.id && s.status === 'done').length
        return <section key={e.id} id={`uebung-${e.id}`} tabIndex={-1} aria-label={e.name} className={`tr-box tr-stack tr-jump ${goal === e.id ? 'goal' : ''}`}>
          {goal === e.id && <Link className="tr-more" to={`/training/todo/${e.id}`}>Zurück zur To-do-Liste</Link>}
          <div className="tr-row" style={{ justifyContent: 'space-between' }}><h2>{e.name}</h2><span className="tr-tag"><Coins n={e.coins} plus /></span></div>
          <p><b>{e.short}</b><br />{e.why}</p>
          {e.checks.length > 0 && <div><h3>So gehts</h3><ol className="tr-steps">{e.checks.map((c) => <li key={c}>{c}</li>)}</ol></div>}
          <p className="tr-small">{e.source.kind === 'own' && e.id === 'frei' ? 'Ohne Vorlage' : <>Quelle: <SourceLink ex={e} /></>}{n ? `, schon ${n}-mal gemacht` : ''}</p>
          <div className="tr-row"><Link className="tr-btn grow" to={`/training/plan/${e.id}`}>Planen</Link><button className="tr-btn alt" aria-pressed={f} disabled={!f && focus.length >= MAX_FOCUS} onClick={() => toggle(e.id)}>{f ? 'Aus dem Fokus' : 'In den Fokus'}</button></div>
        </section>
      })}</div>
    </>
  )
}

/** Puzzles, die gerade greifbar sind: bei mir zu Hause, bei Paarübungen auch bei der Duo-Person. */
function useShelf(duo: boolean) {
  const t = useTraining()
  const other = duo ? t.partner?.profile_id : undefined
  return useAsync(async () => {
    const ids = [t.uid, ...(other ? [other] : [])]
    const all = await Promise.all(ids.map((id) => rpc<ShelfRow[]>('shelf_items', { p_profile: id }).then((r) => r.filter((x) => x.holder_id === id && !x.is_with_guest && !x.is_reserved).map((x) => ({ ...x, mine: id === t.uid })))))
    const seen = new Set<string>()
    return all.flat().filter((x) => !seen.has(x.puzzle_id) && seen.add(x.puzzle_id))
  }, [t.uid, other])
}

const draftKey = (ex: string) => `training-entwurf-${ex}`
function loadDraft(ex: string): SessionData | null { try { return JSON.parse(localStorage.getItem(draftKey(ex)) ?? 'null') as SessionData | null } catch { return null } }
function storeDraft(ex: string, d: SessionData | null) { try { if (d) localStorage.setItem(draftKey(ex), JSON.stringify(d)); else localStorage.removeItem(draftKey(ex)) } catch { /* privater Modus: Entwurf bleibt nur im Speicher */ } }

function Plan() {
  const t = useTraining()
  const nav = useNavigate()
  const ex = exercise(useParams().ex ?? '')
  const lastNext = t.mine.find((s) => s.exercise === ex.id && s.status === 'done')?.data.refl?.next
  const ch = (useLocation().state as { challenge?: Pick<Challenge, 'key' | 'puzzles'> } | null)?.challenge
  const [d, setD] = useState<SessionData>(() => {
    const base = loadDraft(ex.id) ?? newSessionData(ex, lastNext)
    return ch ? { ...base, challenge: ch.key, puzzles: ch.puzzles, title: ch.puzzles.map((p) => p.title).join(', ').slice(0, 200), pieces: ch.puzzles.reduce((a, p) => a + p.pieces, 0) } : base
  })
  const [add, setAdd] = useState('')
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const shelf = useShelf(ex.duo)
  useEffect(() => storeDraft(ex.id, d), [ex.id, d])
  const set = (p: Partial<SessionData>) => setD((x) => ({ ...x, ...p }))
  const pred = (p: Partial<SessionData['pred']>) => setD((x) => ({ ...x, pred: { ...x.pred, ...p } }))
  const choices = useMemo(() => {
    const fits = (n: number) => n >= ex.pieces[0] && n <= ex.pieces[1]
    const needle = q.trim().toLowerCase()
    const pref = (r: ShelfRow) => (ex.prefer === 'new' ? Number(r.attempts_count > 0) : ex.prefer === 'solved' ? Number(r.attempts_count === 0) : 0)
    return (shelf.data ?? []).filter((r) => (needle ? `${r.title} ${r.brand ?? ''} ${r.piece_count}`.toLowerCase().includes(needle) : fits(r.piece_count))).sort((a, b) => pref(a) - pref(b) || a.piece_count - b.piece_count || a.title.localeCompare(b.title)).slice(0, 12)
  }, [shelf.data, q, ex])
  function pick(r: ShelfRow) {
    const ref: PuzzleRef = { id: r.puzzle_id, title: r.title, pieces: r.piece_count }
    const has = d.puzzles.some((p) => p.id === ref.id)
    const puzzles = has ? d.puzzles.filter((p) => p.id !== ref.id) : ex.multi ? [...d.puzzles, ref] : [ref]
    set({ challenge: undefined, puzzles, title: puzzles.map((p) => p.title).join(', ').slice(0, 200), pieces: puzzles.reduce((a, p) => a + p.pieces, 0) })
  }
  const addCheck = () => { const v = add.trim(); if (v) { set({ checks: [...d.checks, { t: v, d: false }] }); setAdd('') } }
  async function save(start: boolean) {
    setBusy(true)
    const v = add.trim()
    const data: SessionData = { ...d, checks: v ? [...d.checks, { t: v, d: false }] : d.checks, since: start ? Date.now() : null }
    let id = ''
    const ok = await t.run(async () => { id = await t.addSession(ex.id, data, start ? 'running' : 'planned') })
    setBusy(false)
    if (ok) { storeDraft(ex.id, null); nav(start ? `/training/lauf/${id}` : '/training') }
  }
  return (
    <>
      <Head>{ex.name}</Head>
      <Box><p><b>{ex.short}</b> {ex.why}</p>{ex.id !== 'frei' && <p className="tr-small">Quelle: <SourceLink ex={ex} /></p>}</Box>
      <div className="tr-two">
        <Box>
          <h2>Womit?</h2>
          {d.challenge && <p><span className="tr-tag">Regal-Challenge</span> Wählst du ein anderes Puzzle, entfällt der Zusatz.</p>}
          {(shelf.data?.length ?? 0) > 0 && <><input type="search" className="tr-in" aria-label="Im Regal suchen" placeholder="Im Regal suchen" value={q} onChange={(e) => setQ(e.target.value)} />
            <p className="tr-small">{q.trim() ? 'Treffer' : `Passend aus ${ex.duo && t.partner ? 'euren Regalen' : 'deinem Regal'}${ex.prefer === 'new' ? ', noch nie gestoppte zuerst' : ex.prefer === 'solved' ? ', schon gestoppte zuerst' : ''}`}{ex.multi ? '. Mehrere antippen.' : ''}</p>
            <div className="tr-seg">{choices.map((r) => <button type="button" key={r.puzzle_id} aria-pressed={d.puzzles.some((p) => p.id === r.puzzle_id)} onClick={() => pick(r)}>{r.title} <span style={{ fontWeight: 400 }}>({r.piece_count}{r.mine ? '' : ', beim Duo'})</span></button>)}</div>
            {!choices.length && <p>Kein passendes Puzzle gefunden. Trag es unten von Hand ein.</p>}</>}
          {shelf.error && <p className="tr-small">Dein Regal lässt sich gerade nicht laden. Trag das Puzzle von Hand ein.</p>}
          <label><span>Puzzle</span><input className="tr-in" maxLength={200} value={d.title} onChange={(e) => set({ title: e.target.value, puzzles: [], challenge: undefined })} /></label>
          <label><span>Teile insgesamt</span><input className="tr-in" inputMode="numeric" value={d.pieces || ''} onChange={(e) => set({ pieces: Math.min(50000, Number(e.target.value.replace(/\D/g, '')) || 0) })} /></label>
        </Box>
        <Box>
          <h2>Ein Vorsatz</h2>
          <p className="tr-small">Nur einer. Er steht beim Puzzeln gross auf dem Bildschirm{lastNext ? '. Vorgeschlagen ist, was du dir letztes Mal vorgenommen hast' : ''}.</p>
          <textarea className="tr-in" rows={2} maxLength={300} aria-label="Vorsatz" value={d.intent} onChange={(e) => set({ intent: e.target.value })} />
        </Box>
        <Box>
          <h2>Checkliste</h2>
          <ul className="tr-list">{d.checks.map((c, i) => <li key={i} className="tr-row"><textarea rows={c.t.length > 30 ? (c.t.length > 62 ? 3 : 2) : 1} className="tr-in grow" style={{ flex: '1 1 0' }} aria-label={`Punkt ${i + 1}`} maxLength={200} value={c.t} onChange={(e) => set({ checks: d.checks.map((x, j) => (j === i ? { ...x, t: e.target.value } : x)) })} /><button type="button" className="tr-x" aria-label={`Punkt ${i + 1} entfernen`} onClick={() => set({ checks: d.checks.filter((_, j) => j !== i) })}>×</button></li>)}</ul>
          <form className="tr-row" onSubmit={(e) => { e.preventDefault(); addCheck() }}><input className="tr-in grow" aria-label="Neuer Punkt" placeholder="Eigener Punkt" maxLength={200} value={add} onChange={(e) => setAdd(e.target.value)} /><button className="tr-btn alt" disabled={!add.trim() || d.checks.length >= 15}>Hinzufügen</button></form>
          <p className="tr-small">{CHECK_COINS} Teilchen pro abgehakten Punkt.</p>
        </Box>
        <Box>
          <h2>Prognose</h2>
          <p className="tr-small">Nach dem Puzzeln vergleichst du sie mit dem, was wirklich passiert ist. Mit Zeit, leicht und schwer gibt es {PRED_COINS} Teilchen.</p>
          <label><span>Zeit in Minuten</span><input className="tr-in" inputMode="numeric" value={d.pred.min} onChange={(e) => pred({ min: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></label>
          <label><span>Was wird leicht?</span><input className="tr-in" maxLength={300} value={d.pred.easy} onChange={(e) => pred({ easy: e.target.value })} /></label>
          <label><span>Was wird schwer?</span><input className="tr-in" maxLength={300} value={d.pred.hard} onChange={(e) => pred({ hard: e.target.value })} /></label>
          <label><span>Falls es schlecht läuft: woran lag es?</span><input className="tr-in" maxLength={300} value={d.pred.worst} onChange={(e) => pred({ worst: e.target.value })} /></label>
        </Box>
      </div>
      {ex.duo && !t.partner && <Box><p>Ihr seid noch nicht als Duo verbunden. Du kannst trotzdem starten, die Reflexion erscheint dann nur bei dir.</p></Box>}
      <button className="tr-btn big" disabled={busy} onClick={() => void save(true)}>Jetzt starten</button>
      <button className="tr-btn alt" disabled={busy} onClick={() => void save(false)}>Für später speichern</button>
    </>
  )
}

function useSession() {
  const t = useTraining(), { id } = useParams()
  return t.mine.find((s) => s.id === id)
}
const Gone = () => <Box><p>Dieses Training gibt es nicht mehr.</p><div><Link className="tr-btn" to="/training">Zur Stube</Link></div></Box>

function Run() {
  const s = useSession()
  if (!s) return <Gone />
  if (s.status === 'reflect') return <Navigate to={`/training/reflexion/${s.id}`} replace />
  if (s.status === 'done') return <Navigate to="/training/tagebuch" replace />
  return <Runner key={s.id} s={s} />
}
const REMIND_MS = 5 * 60000
function Runner({ s }: { s: TrainingSession }) {
  const t = useTraining()
  const nav = useNavigate()
  const ex = exercise(s.exercise)
  const [d, setD] = useState(() => ({ ...newSessionData(ex), ...s.data }))
  const [now, setNow] = useState(Date.now())
  const [end, setEnd] = useState(false)
  const [sound, setSound] = useState(false)
  const audio = useRef<AudioContext | null>(null)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const on = d.since !== null, ms = elapsed(d, now), beat = Math.floor(ms / REMIND_MS)
  useEffect(() => { if (!on) return; const i = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(i) }, [on])
  // Bildschirm anlassen, solange die Uhr läuft (nicht jeder Browser kann das)
  useEffect(() => {
    if (!on) return
    let lock: WakeLockSentinel | undefined, off = false
    const get = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((l) => { if (off) void l.release(); else lock = l }).catch(() => undefined) }
    get(); document.addEventListener('visibilitychange', get)
    return () => { off = true; document.removeEventListener('visibilitychange', get); void lock?.release() }
  }, [on])
  useEffect(() => {
    if (!on || beat < 1) return
    navigator.vibrate?.(200)
    const a = audio.current
    if (!sound || !a) return
    ;[660, 880].forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.06, a.currentTime + i * 0.15); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + i * 0.15 + 0.14); o.connect(g).connect(a.destination); o.start(a.currentTime + i * 0.15); o.stop(a.currentTime + i * 0.15 + 0.15) })
    // Nur beim Erreichen der nächsten 5 Minuten, nicht beim Umschalten des Tons
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat])
  /** Schreibt nacheinander, damit ein schneller zweiter Tipp den ersten nicht überholt. */
  function commit(next: SessionData, status: TrainingSession['status'] = 'running') {
    setD(next); setNow(Date.now())
    const job = queue.current.then(() => t.run(() => t.patchSession(s.id, { data: next, status })))
    queue.current = job
    return job
  }
  const stopped = () => ({ ...d, acc: elapsed(d, Date.now()), since: null })
  const lapSum = d.laps.reduce((a, l) => a + l.ms, 0)
  const lap = () => { const e = elapsed(d, Date.now()); void commit({ ...d, laps: [...d.laps, { n: lapName(ex, d.laps.length), ms: e - lapSum }] }) }
  async function finish() {
    const e = stopped()
    if (d.laps.length && e.acc - lapSum > 3000) e.laps = [...d.laps, { n: lapName(ex, d.laps.length), ms: e.acc - lapSum }]
    if (!(await commit(e, 'reflect'))) return
    if (ex.duo && !s.origin_id) await t.run(() => t.share(s.id))
    nav(`/training/reflexion/${s.id}`)
  }
  const tip = beat % 2 === 0 && d.intent ? d.intent : ex.tips[Math.floor(beat / 2) % ex.tips.length]
  return (
    <>
      <h1>{ex.name}</h1>
      <div className="tr-frame"><Scene label="Deine Figur puzzelt mit" me={t.me!.state.look} you={ex.duo ? t.partner?.state.look ?? null : undefined} solo={!ex.duo} pr={Math.min(0.95, ms / ((Number(d.pred.min) || 60) * 60000))} /></div>
      <p className="tr-say" aria-live="polite">{tip}</p>
      <Box>
        {d.title && <p className="text-center">{d.title}{d.pieces ? `, ${d.pieces} Teile` : ''}</p>}
        <div className="tr-clock" role="timer">{clock(ms)}</div>
        {on ? <div className="tr-row"><button className="tr-btn grow" onClick={lap}>{lapName(ex, d.laps.length)} fertig</button><button className="tr-btn alt" onClick={() => void commit(stopped())}>Pause</button></div>
          : <button className="tr-btn big" onClick={() => void commit({ ...d, since: Date.now() })}>{ms ? 'Weiter' : 'Uhr starten'}</button>}
        {d.laps.length > 0 && <ul className="tr-list">{d.laps.map((l, i) => <li key={i} className="tr-row" style={{ justifyContent: 'space-between' }}><span>{l.n}</span><b>{clock(l.ms)}</b></li>)}</ul>}
        <label className="tr-check"><input type="checkbox" checked={sound} onChange={(e) => { if (e.target.checked && !audio.current && window.AudioContext) audio.current = new AudioContext(); void audio.current?.resume(); setSound(e.target.checked) }} /><span>Alle 5 Minuten mit Ton an den Vorsatz erinnern</span></label>
      </Box>
      {d.checks.length > 0 && <Box><h2>Checkliste</h2><ul className="tr-list">{d.checks.map((c, i) => <li key={i}><label className={`tr-check ${c.d ? 'done' : ''}`}><input type="checkbox" checked={c.d} onChange={(e) => void commit({ ...d, checks: d.checks.map((x, j) => (j === i ? { ...x, d: e.target.checked } : x)) })} /><span>{c.t}</span></label></li>)}</ul></Box>}
      {end ? <Box><p><b>Fertig gepuzzelt?</b> Danach kommt die Reflexion.</p><div className="tr-row"><button className="tr-btn grow" onClick={() => void finish()}>Ja, zur Reflexion</button><button className="tr-btn alt" onClick={() => setEnd(false)}>Noch nicht</button></div></Box>
        : <button className="tr-btn big" onClick={() => setEnd(true)}>Training beenden</button>}
    </>
  )
}

function Reflect() {
  const s = useSession()
  const [won, setWon] = useState<Reward | null>(null)
  const nav = useNavigate()
  const t = useTraining()
  return <>
    {!s ? <Gone /> : s.status === 'done' && !won ? <Navigate to="/training/tagebuch" replace /> : s.status === 'planned' || s.status === 'running' ? <Navigate to={`/training/lauf/${s.id}`} replace /> : <ReflectForm key={s.id} s={s} onDone={setWon} />}
    {won && <div className="tr-pop" role="dialog" aria-modal="true" aria-labelledby="won"><div><div className="tr-frame"><Scene label="Deine Figur jubelt" me={t.me!.state.look} pr={1} solo wave /></div><Box>
      <h2 id="won">Training geschafft!</h2>
      <ul className="tr-list">{won.parts.map(([n, c]) => <li key={n} className="tr-row" style={{ justifyContent: 'space-between' }}><span>{n}</span><Coins n={c} plus /></li>)}</ul>
      <div className="tr-row" style={{ justifyContent: 'space-between' }}><b>Zusammen</b><span className="tr-tag"><Coins n={won.total} plus /></span></div>
      <button className="tr-btn big" autoFocus onClick={() => nav('/training/laden')}>Ab in den Laden</button><button className="tr-btn alt" onClick={() => nav('/training')}>Zur Stube</button></Box></div></div>}
  </>
}
const KEPT = ['Gar nicht', 'Selten', 'Halb', 'Meistens', 'Immer']
function ReflectForm({ s, onDone }: { s: TrainingSession; onDone: (r: Reward) => void }) {
  const t = useTraining()
  const ex = exercise(s.exercise)
  const d = { ...newSessionData(ex), ...s.data }
  const dk = `reflexion-${s.id}`
  const [f, setF] = useState(() => {
    const init = { kept: -1, fits: '', next: '', filmed: false, min: String(Math.max(1, Math.round(d.acc / 60000))), pieces: String(d.pieces || ''), log: !!ex.log }
    return { ...init, ...((loadDraft(dk) as unknown as Partial<typeof init>) ?? {}) }
  })
  const [busy, setBusy] = useState(false)
  const [hint, setHint] = useState('')
  useEffect(() => storeDraft(dk, f as unknown as SessionData), [dk, f])
  const canLog = d.puzzles.length === 1 && !s.origin_id && ex.id !== 'schwer' && ex.id !== 'endspiel' && ex.id !== 'wenden'
  const minutes = Number(f.min), pm = Number(d.pred.min)
  const flip = d.laps.find((l) => l.n === 'Wenden')
  async function save(e: FormEvent) {
    e.preventDefault()
    if (!(minutes > 0)) return setHint('Bitte die Zeit in Minuten eintragen.')
    if (f.kept < 0) return setHint('Wie gut hast du deinen Vorsatz durchgehalten?')
    if (f.fits.trim().length < 10 || f.next.trim().length < 10) return setHint('Schreib bei beiden Fragen mindestens einen kurzen Satz. Davon lebt das Training.')
    setHint(''); setBusy(true)
    const pieces = Number(f.pieces) || 0
    const data: SessionData = { ...d, pieces, minutes, refl: { kept: f.kept, fits: f.fits.trim(), next: f.next.trim(), filmed: f.filmed } }
    data.reward = rewardFor(ex, data, t.me!.state.focus, randomFind())
    const done_at = new Date().toISOString()
    const ok = await t.run(() => t.patchSession(s.id, { data, status: 'done', done_at }))
    if (!ok) return setBusy(false)
    storeDraft(dk, null)
    onDone(data.reward)
    if (canLog && f.log) {
      // Uhr genauer als die gerundeten Minuten, ausser die Zeit wurde von Hand geändert
      const sec = Math.round(d.acc / 60000) === minutes ? Math.max(1, Math.round(d.acc / 1000)) : minutes * 60
      await t.run(() => rpc('add_attempt', { p_puzzle: d.puzzles[0].id, p_solved_on: todayIso(), p_duration_seconds: sec, p_kind: 'training', p_team_size: ex.duo ? 2 : 1, p_round: null, p_notes: `Training: ${ex.name}`, p_participants: ex.duo ? [t.uid, ...(t.partner ? [t.partner.profile_id] : [])] : null }))
    }
  }
  return (
    <form onSubmit={save} className="tr-stack">
      <h1>Reflexion</h1>
      <div className="tr-two">
        <Box>
          <h2>{ex.name}</h2>{d.title && <p>{d.title}</p>}
          <div className="tr-row"><label className="grow"><span>Zeit in Minuten</span><input className="tr-in" inputMode="numeric" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></label><label className="grow"><span>Gelegte Teile</span><input className="tr-in" inputMode="numeric" value={f.pieces} onChange={(e) => setF({ ...f, pieces: e.target.value.replace(/\D/g, '').slice(0, 5) })} /></label></div>
          {minutes > 0 && Number(f.pieces) > 0 && <p><b>{(Number(f.pieces) / minutes).toFixed(1)}</b> Teile pro Minute</p>}
          {d.laps.length > 0 && <Laps d={d} />}
          {flip && flip.ms > 240000 && <p className="tr-say">Wenden dauerte {clock(flip.ms)}. Amelia wertet mehr als 4 Minuten als mögliches Zeichen für fehlende Dringlichkeit (18:50).</p>}
          {canLog && <label className="tr-check"><input type="checkbox" checked={f.log} onChange={(e) => setF({ ...f, log: e.target.checked })} /><span>Zeit auch im Puzzleregal eintragen{ex.duo ? ' (als Paar)' : ''}</span></label>}
        </Box>
        {(pm > 0 || d.pred.easy || d.pred.hard || d.pred.worst) && <Box><h2>Deine Prognose</h2>
          {pm > 0 && <p>Geschätzt <b>{pm} Min.</b>{minutes > 0 && <>, gebraucht <b>{minutes} Min.</b> {minutes === pm ? 'Punktlandung.' : `Das sind ${Math.abs(minutes - pm)} Min. ${minutes < pm ? 'weniger' : 'mehr'}.`}</>}</p>}
          <dl>{([['Leicht', d.pred.easy], ['Schwer', d.pred.hard], ['Falls es schlecht läuft', d.pred.worst]] as const).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="tr-small">{k}</dt><dd>{v}</dd></div>)}</dl></Box>}
        <Box>
          <fieldset><legend>Vorsatz durchgehalten?</legend>{d.intent && <p className="tr-small">«{d.intent}»</p>}<div className="tr-seg mt-2">{KEPT.map((k, i) => <button type="button" key={k} aria-pressed={f.kept === i} onClick={() => setF({ ...f, kept: i })}>{k}</button>)}</div></fieldset>
          <label><span>{d.pred.easy || d.pred.hard ? 'Was stimmte an der Prognose, was nicht?' : 'Was lief gut, wo bist du hängen geblieben?'}</span><textarea className="tr-in" rows={3} maxLength={1500} value={f.fits} onChange={(e) => setF({ ...f, fits: e.target.value })} /></label>
          <label><span>Was machst du nächstes Mal anders?</span><textarea className="tr-in" rows={3} maxLength={300} value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></label>
          <p className="tr-small">Das wird beim nächsten «{ex.name}» dein Vorsatz.</p>
          <label className="tr-check"><input type="checkbox" checked={f.filmed} onChange={(e) => setF({ ...f, filmed: e.target.checked })} /><span>Ich habe mich gefilmt und das Video angesehen</span></label>
        </Box>
      </div>
      {hint && <p role="alert" className="tr-say">{hint}</p>}
      <button className="tr-btn big" disabled={busy}>Abschliessen und Teilchen holen</button>
    </form>
  )
}
function Laps({ d }: { d: SessionData }) {
  const max = Math.max(...d.laps.map((l) => l.ms), 1)
  return <div className="tr-stack" style={{ gap: '.35rem' }}>{d.laps.map((l, i) => <div className="tr-time" key={i}><span>{l.n}</span><div><i style={{ width: `${(l.ms / max) * 100}%` }} /></div><b>{clock(l.ms)}</b></div>)}</div>
}

const SLOTS: [Slot, string][] = [['hat', 'Hüte'], ['pet', 'Tiere'], ['table', 'Tische'], ['bg', 'Orte'], ['extra', 'Extras'], ['color', 'Farben']]
function Shop() {
  const t = useTraining()
  const st = t.me!.state
  const [slot, setSlot] = useState<Slot>('hat')
  const [tryOn, setTryOn] = useState<Partial<Look>>({})
  const [busy, setBusy] = useState(false)
  const coins = wallet(st, t.mine).coins, gold = goldOf(st)
  const lack = (i: Item) => i.gold ? i.gold - gold : i.price - coins
  const look = { ...st.look, ...tryOn }
  const cur = ITEMS.find((i) => i.slot === slot && i.id === look[slot])
  const has = cur ? owns(st, cur) : true, locked = !!cur?.need && !cur.need.ok(t.mine)
  const act = async (fn: () => Promise<void>) => { setBusy(true); if (await t.run(fn)) setTryOn((x) => { const n = { ...x }; delete n[slot]; return n }); setBusy(false) }
  const wear = (i: Item) => act(() => t.saveState((s) => ({ ...s, look: { ...s.look, [i.slot]: i.id } })))
  const buy = (i: Item) => act(() => t.saveState((s) => {
    if (!owns(s, i) && (i.gold ? goldOf(s) < i.gold : wallet(s, t.mine).coins < i.price)) throw new Error(`Dafür reichen deine ${i.gold ? 'Goldteile' : 'Teilchen'} nicht.`)
    return { ...s, owned: owns(s, i) ? s.owned : { ...s.owned, [itemKey(i)]: i.price }, look: { ...s.look, [i.slot]: i.id } }
  }))
  function choose(i: Item) { if (owns(st, i)) { setTryOn((x) => ({ ...x, [slot]: i.id })); if (st.look[slot] !== i.id) void wear(i) } else setTryOn((x) => ({ ...x, [slot]: i.id })) }
  return (
    <>
      <Head>Laden</Head>
      <div className="tr-frame"><Scene label="Anprobe" me={look} pr={0.6} solo /></div>
      {cur && !has && <Box><div className="tr-row"><span className="grow"><b>{cur.name}</b>, anprobiert<br /><span className="tr-small">{locked ? `Freischalten: ${cur.need!.text}` : lack(cur) > 0 ? `Dir fehlen noch ${lack(cur)} ${cur.gold ? 'Goldteile. Die gibt es für fertige Runden der To-do-Liste.' : 'Teilchen.'}` : 'Steht dir gut.'}</span></span>
        <button className="tr-btn" disabled={busy || locked || lack(cur) > 0} onClick={() => void buy(cur)}>Kaufen {cur.gold ? <Gold n={cur.gold} /> : <Coins n={cur.price} />}</button></div></Box>}
      <Box>
        <div className="tr-seg">{SLOTS.map(([k, n]) => <button key={k} aria-pressed={slot === k} onClick={() => setSlot(k)}>{n}</button>)}</div>
        <div className="tr-grid">{ITEMS.filter((i) => i.slot === slot).map((i) => <button key={i.id} className="tr-item" aria-pressed={look[slot] === i.id} onClick={() => choose(i)}>
          <Thumb slot={i.slot} id={i.id} color={look.color} />{i.name}
          <span className="tr-small">{st.look[slot] === i.id ? 'In Gebrauch' : owns(st, i) ? 'Gehört dir' : i.need && !i.need.ok(t.mine) ? 'Noch verschlossen' : i.gold ? <Gold n={i.gold} /> : <Coins n={i.price} />}</span></button>)}</div>
      </Box>
    </>
  )
}

function Journal() {
  const t = useTraining()
  const members = useMembers()
  const [other, setOther] = useState(false)
  const src = other ? t.theirs : t.mine
  const done = src.filter((s) => s.status === 'done').sort((a, b) => (b.done_at ?? '').localeCompare(a.done_at ?? ''))
  const big = done.filter((s) => s.data.pieces >= 450 && s.data.pieces <= 550 && s.data.minutes && !['kette', 'schwer', 'endspiel', 'wenden', 'staffel'].includes(s.exercise)).slice(0, 10)
  const max = Math.max(90, ...big.map((s) => s.data.minutes!))
  const pname = t.partner ? members.names.get(t.partner.profile_id) ?? 'Duo' : ''
  return (
    <>
      <Head>Tagebuch</Head>
      {t.partner && <div className="tr-seg"><button aria-pressed={!other} onClick={() => setOther(false)}>Ich</button><button aria-pressed={other} onClick={() => setOther(true)}>{pname}</button></div>}
      {big.length > 0 && <Box><h2>500er im Vergleich</h2><p className="tr-small">Minuten pro Puzzle. Die rote Linie steht bei 60 Minuten, dem Limit im Halbfinale der Paare.</p>
        <div className="tr-stack" style={{ gap: '.4rem' }}>{big.map((s) => <div key={s.id} className="tr-time"><span>{new Date(s.done_at!).toLocaleDateString('de-CH', { day: 'numeric', month: 'short' })}{exercise(s.exercise).duo ? ' Duo' : ''}</span><div><i style={{ width: `${(s.data.minutes! / max) * 100}%` }} /><b style={{ left: `${(60 / max) * 100}%` }} /></div><b>{s.data.minutes} Min.</b></div>)}</div></Box>}
      {!done.length && <Box><p>{other ? 'Hier erscheint, was deine Duo-Person trainiert hat.' : 'Hier sammelst du deine Reflexionen. Die erste entsteht nach deinem ersten Training.'}</p>{!other && <div><Link className="tr-btn" to="/training/uebungen">Übung wählen</Link></div>}</Box>}
      <div className="tr-two">{done.map((s) => <Entry key={s.id} s={s} other={other} />)}</div>
    </>
  )
}
function Entry({ s, other }: { s: TrainingSession; other: boolean }) {
  const t = useTraining()
  const d = s.data, r = d.refl, ticks = d.checks.filter((c) => c.d).length
  return (
    <Box>
      <div className="tr-row" style={{ justifyContent: 'space-between' }}><h2>{exercise(s.exercise).name}</h2><span className="tr-tag"><Coins n={(d.reward?.total ?? 0) + (s.cheered_at ? CHEER_COINS : 0)} plus /></span></div>
      <p className="tr-small">{[fmtDate(s.done_at!), d.title, d.pieces ? `${d.pieces} Teile` : '', d.minutes ? `${d.minutes} Min.` : '', d.pieces && d.minutes ? `${(d.pieces / d.minutes).toFixed(1)} Teile/Min.` : '', Number(d.pred.min) ? `Prognose ${d.pred.min} Min.` : '', d.checks.length ? `${ticks} von ${d.checks.length} abgehakt` : ''].filter(Boolean).join(' · ')}</p>
      {r && <><p><b>Rückblick:</b> {r.fits}</p><p><b>Nächstes Mal:</b> {r.next}</p>{d.intent && <p className="tr-small">Vorsatz «{d.intent}»: {KEPT[r.kept]?.toLowerCase()} durchgehalten{r.filmed ? ', gefilmt' : ''}</p>}</>}
      {d.laps.length > 0 && <details><summary>Etappen</summary><Laps d={d} /></details>}
      {s.cheered_at ? <p><span className="tr-tag">{other ? 'Angefeuert' : 'Dein Duo hat dich angefeuert'}</span></p> : other && <div><button className="tr-btn" onClick={() => void t.run(() => t.cheer(s.id))}>Anfeuern</button></div>}
    </Box>
  )
}
