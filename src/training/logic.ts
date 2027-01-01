// Regeln des Trainingsbereichs: Übungen, Teilchen (Punkte), Laden, Wochen. Ohne Oberfläche, darum direkt testbar.
export const VIDEO = 'https://www.youtube.com/watch?v=D7kN5mFQISY'

export interface Check { t: string; d: boolean }
export interface Lap { n: string; ms: number }
export interface PuzzleRef { id: string; title: string; pieces: number }
export interface Forecast { min: string; easy: string; hard: string; worst: string }
export interface Reflection { kept: number; fits: string; next: string; filmed: boolean }
export interface Reward { parts: [string, number][]; total: number }
export interface SessionData {
  title: string; puzzles: PuzzleRef[]; pieces: number; checks: Check[]; intent: string; pred: Forecast
  acc: number; since: number | null; laps: Lap[]; challenge?: string; minutes?: number; refl?: Reflection; reward?: Reward
}
export type SessionStatus = 'planned' | 'running' | 'reflect' | 'done'
export interface TrainingSession {
  id: string; profile_id: string; origin_id: string | null; status: SessionStatus; exercise: string
  data: SessionData; cheered_at: string | null; done_at: string | null; created_at: string
}
export interface Todo { id: string; profile_id: string; is_duo: boolean; text: string; done_at: string | null; done_by: string | null; created_at: string }

export type Slot = 'hat' | 'extra' | 'pet' | 'table' | 'bg' | 'color'
export type Look = Record<Slot, string>
/** Von Hand abgehakt, ohne Training in der App */
export interface Tick { id: string; e: string; d: string }
export interface PlayerState {
  look: Look; owned: Record<string, number>; focus: string[]; bonus: Record<string, { d: string; n: number }>
  ticks: Tick[]; stages: Record<string, number>
}
export interface Player { profile_id: string; partner_id: string | null; state: PlayerState }

export const DEFAULT_LOOK: Look = { hat: 'none', extra: 'none', pet: 'none', table: 'holz', bg: 'stube', color: '#4fa3e0' }
/** Gespeicherte Daten ergänzen, damit ältere oder leere Einträge nie zu Fehlern führen. */
export function normalizeState(s: Partial<PlayerState> | null | undefined): PlayerState {
  return {
    ...s, look: { ...DEFAULT_LOOK, ...(s?.look ?? {}) }, owned: s?.owned ?? {}, focus: s?.focus ?? [], bonus: s?.bonus ?? {},
    ticks: s?.ticks ?? [], stages: s?.stages ?? {},
  }
}

export type Source = { kind: 'amelia'; at: string; sec: number } | { kind: 'web'; label: string; url: string } | { kind: 'own'; label: string }
export interface Exercise {
  id: string; duo: boolean; name: string; short: string; why: string; coins: number; source: Source
  pieces: [number, number]; prefer?: 'new' | 'solved'; multi?: boolean; log?: boolean
  checks: string[]; intent: string; laps?: string[]; tips: string[]
}
const am = (at: string): Source => { const [m, s] = at.split(':').map(Number); return { kind: 'amelia', at, sec: m * 60 + s } }
const arcade: Source = { kind: 'web', label: 'Puzzles Arcade', url: 'https://www.puzzlesarcade.com/amazing-feats/inside-speed-puzzling-how-teams-finish-500-piece-jigsaws-in-under-an-hour' }
const relay: Source = { kind: 'web', label: 'Speed Puzzling Tips', url: 'https://speedpuzzlingtips.com/speed-puzzling-pairs-relay/' }

export const EXERCISES: Exercise[] = [
  { id: 'pick', duo: false, name: 'Pick & Place', short: 'Teil blind ziehen, Packung schauen, hinlegen.', coins: 60, source: am('10:18'), pieces: [40, 300],
    why: 'Für alle, die eher auf die Teile als aufs Bild schauen. Hilft bei Wimmelbildern.',
    intent: 'Ich finde den Platz nur mit der Packung, nie mit dem Gelegten.',
    checks: ['Rand aussortieren und fertig legen', 'Alle übrigen Teile in die Schachtel geben', 'Teile blind ziehen, nicht auswählen', 'Packung vor das Gelegte halten, bis der Platz klar ist', 'Das ganze Puzzle so fertig legen'],
    tips: ['Deckst du das Gelegte ab? Sonst suchst du nur die Lücke.', 'Zuerst den Platz auf dem Bild wissen, dann legen.', 'Nicht wühlen: Nimm das Teil, das du erwischst.'] },
  { id: 'kette', duo: false, name: 'Tempo-Kette', short: 'Mehrere kleine Puzzles ohne Pause, zusammen etwa 500 Teile.', coins: 50, source: am('1:53'), pieces: [20, 200], multi: true,
    why: 'Verbindet das hohe Tempo kleiner Puzzles mit der Ausdauer eines 500ers.',
    intent: 'Keine Pause zwischen den Puzzles.', laps: ['Puzzle'],
    checks: ['Kleine Puzzles bereitlegen (zusammen etwa 500 Teile)', 'Jedes Puzzle für sich lassen, Teile nicht mischen', 'Nach jedem Puzzle nur «Etappe» tippen und gleich weiter'],
    tips: ['Gleich das nächste. Die Uhr läuft weiter.', 'Halte das Tempo vom ersten Puzzle.'] },
  { id: 'schwer', duo: false, name: 'Schwere Stelle', short: 'Nur die schwierigste Partie, mehrmals hintereinander.', coins: 30, source: am('6:19'), pieces: [300, 1000], prefer: 'solved',
    why: 'Im Wettkampf kommt das Schwere zum Schluss, wenn du müde bist. Hier übst du es ausgeruht.',
    intent: 'Ich merke mir, woran ich die Teile erkenne.', laps: ['Durchgang'],
    checks: ['Schwierigste Partie aus einem gelösten Puzzle heraustrennen', 'In einen eigenen Beutel packen', 'Mindestens dreimal legen, jedes Mal als Etappe stoppen'],
    tips: ['Was verrät dir die Form, wenn die Farbe nichts hergibt?', 'Ruhig bleiben, nur diese Partie zählt.'] },
  { id: 'mystery', duo: false, name: 'Mystery-Puzzle', short: 'Ein Beutel Teile, keine Packung, kein Bild.', coins: 50, source: am('10:18'), pieces: [40, 500], prefer: 'new',
    why: 'Für alle, die viel aufs Bild schauen. Übt den Blick für Farbe, Muster und Form.',
    intent: 'Ich lasse die Teile sprechen und rate nicht am Motiv herum.',
    checks: ['Jemand gibt dir ein unbekanntes Puzzle ohne Schachtel', 'Bild vorher nicht nachschauen', 'Erst am Schluss mit der Packung vergleichen'],
    tips: ['Welche Farbe kommt am seltensten vor?', 'Achte auf Linien, die über den Teilerand laufen.'] },
  { id: 'etappen', duo: false, name: 'Etappen-Rennen', short: 'Jede Etappe ist ein eigener Wettkampf.', coins: 50, source: am('18:50'), pieces: [300, 600], prefer: 'new', log: true,
    why: 'Dringlichkeit entsteht leichter für eine kurze Etappe als für ein ganzes Puzzle. Über 4 Minuten fürs Wenden kann ein Warnzeichen sein.',
    intent: 'Jetzt zählt nur diese eine Etappe.', laps: ['Wenden', 'Rand', 'Abschnitt'],
    checks: ['500 Teile in höchstens 4 Minuten wenden', 'Jede Etappe einzeln stoppen', 'Vor jeder Etappe sagen, was jetzt dran ist'],
    tips: ['Stell dir vor, alle haben gleichzeitig mit dieser Etappe begonnen.', 'Nur bis zur nächsten Strassenlaterne.', 'Du weisst, wohin das Teil gehört? Dann schnellere Hände.'] },
  { id: 'detail', duo: false, name: 'Detail-Jagd', short: 'Immer ein Detail wählen statt auf alles zu schauen.', coins: 40, source: am('22:07'), pieces: [200, 600], log: true,
    why: 'Nicht zu wissen, was als Nächstes kommt, heisst meist: Du achtest auf alles gleichzeitig.',
    intent: 'Ich suche immer genau ein Detail.',
    checks: ['Mit der seltensten Farbe möglichst nahe am Rand beginnen', 'Innerhalb der Farbe das nächstkleinere Detail wählen', 'Prüfen: Ist die Farbe klug gewählt oder nur auffällig?'],
    tips: ['Welches eine Detail suchst du gerade?', 'Leicht zu finden heisst nicht leicht zu legen.'] },
  { id: 'prognose', duo: false, name: 'Prognose-Puzzle', short: 'Vorher aufschreiben, was leicht und was schwer wird.', coins: 50, source: am('27:02'), pieces: [300, 600], prefer: 'new', log: true,
    why: 'Im Rückblick redet man sich vieles schön. Eine Prognose lässt sich überprüfen.',
    intent: 'Ich puzzle jetzt nur. Analysiert wird danach.',
    checks: ['Prognose vollständig ausfüllen', 'Dich beim Puzzeln filmen', 'Erst nach dem letzten Teil analysieren'],
    tips: ['Nicht jetzt analysieren. Weiterlegen.', 'Stimmt deine Reihenfolge noch? Egal, das klärst du danach.'] },
  { id: 'tricks', duo: false, name: 'Trick-Werkstatt', short: 'Inseln, Randteile, Drehen und die Sudoku-Methode.', coins: 40, source: am('27:52'), pieces: [200, 600],
    why: 'Vier kleine Handgriffe, die bleiben, sobald sie einmal klick gemacht haben.',
    intent: 'Ich probiere heute bewusst einen Trick aus.',
    checks: ['Inseln gleich an die richtige Stelle legen', 'Keine losen Teile in die Mitte legen', 'Randteil zuerst wenden, dann mehrere in der Hand sammeln', 'Hochformat gegen Ende quer drehen', 'Im grossen Loch: Stelle mit zwei gleichen Anschlüssen nebeneinander suchen und dort die seltenen Formen probieren'],
    tips: ['Liegt diese Insel wirklich am richtigen Ort?', 'Ist die Lücke weit weg? Dreh das Puzzle.'] },
  { id: 'ausdauer', duo: false, name: 'Langstrecke', short: 'Ein Puzzle mit 750 Teilen oder mehr am Stück.', coins: 60, source: am('4:59'), pieces: [700, 2000], log: true,
    why: 'Wer 5 Kilometer laufen will, trainiert längere Strecken. Danach fühlt sich ein 500er kürzer an.',
    intent: 'Ich halte mein Tempo bis zum letzten Teil.', laps: ['Viertel'],
    checks: ['Wasser und gutes Licht bereitstellen', 'Ohne Unterbruch durchpuzzeln', 'Jedes Viertel als Etappe stoppen'],
    tips: ['Schultern locker, Hände schnell.', 'Nur das nächste Viertel zählt.'] },
  { id: 'frei', duo: false, name: 'Eigene Übung', short: 'Deine Idee, deine Checkliste.', coins: 30, source: { kind: 'own', label: 'frei' }, pieces: [1, 5000],
    why: 'Wenn du etwas Bestimmtes verbessern willst, das hier fehlt.', intent: '', checks: [], tips: ['Bleib bei deinem Vorsatz.'] },

  { id: 'probe60', duo: true, name: 'Generalprobe 60', short: 'Ein neues 500er zu zweit, Ziel unter 60 Minuten.', coins: 70, source: { kind: 'web', label: 'Ausschreibung SPM 2027', url: 'https://worldjigsawpuzzle.org/schweizerpuzzlemeisterschaft/2027/register' }, pieces: [450, 550], prefer: 'new', log: true,
    why: 'Die Qualifikation dauert 90 Minuten, Halbfinale und Final nur noch 60.',
    intent: 'Wir puzzeln wie am Wettkampf: ohne Handy, ohne Pause.', laps: ['Wenden', 'Rand', 'Hälfte', 'Letzte 100'],
    checks: ['Ein Puzzle wählen, das ihr beide nicht kennt', 'Aufteilung vorher in einer Minute abmachen', 'Nach 60 Minuten stoppen und fehlende Teile zählen'],
    tips: ['Was braucht das Puzzle gerade am meisten?', 'Sagt euch kurz, wo ihr steht.'] },
  { id: 'ansagen', duo: true, name: 'Kurze Ansagen', short: 'Nur kurze, genaue Sätze. Alles andere bleibt still.', coins: 50, source: arcade, pieces: [200, 600], log: true,
    why: 'Genaue Ansagen verhindern, dass ihr beide dasselbe sucht.',
    intent: 'Ich sage, was ich sammle, und melde, wenn ich fertig bin.',
    checks: ['Beim Start ansagen: «Ich sammle das grüne Dach»', 'Fertige oder aufgegebene Abschnitte melden', 'Fehlendes Teil beschreiben: Farbe, Nasen und Buchten, Richtung', 'Sagen, wenn du eine gemeinsame Gruppe verschiebst'],
    tips: ['Weiss die andere Person, was du gerade suchst?', 'Beschreibe die Lücke laut.'] },
  { id: 'zonen', duo: true, name: 'Zonen-Vertrag', short: 'Farbzonen aufteilen, die Mitte bleibt frei.', coins: 50, source: arcade, pieces: [300, 600], log: true,
    why: 'Arme, die sich über der Mitte kreuzen, kosten Zeit und brechen fertige Stücke.',
    intent: 'Ich bleibe in meiner Zone, bis sie fertig ist.', laps: ['Wenden', 'Rand', 'Zonen', 'Schluss'],
    checks: ['Bild eine Minute ansehen und Farbzonen verteilen', 'Abmachen, wer den Rand legt und wer schon innen beginnt', 'Sortierschalen auf der eigenen Seite, Mitte frei', 'Wer fertig ist, fragt: «Was fehlt am meisten?»'],
    tips: ['Ist die Mitte frei?', 'Fremde Farbe in der Hand? Gib sie hinüber.'] },
  { id: 'staffel', duo: true, name: 'Coach-Staffel', short: 'Eine Person legt, die andere schaut und sagt an. Wechsel alle 5 Minuten.', coins: 50, source: relay, pieces: [100, 500],
    why: 'Wer nicht anfassen darf, lernt, genau zu beschreiben. Das Format kommt aus dem Staffel-Wettkampf.',
    intent: 'Als Coach berühre ich kein einziges Teil.', laps: ['Wechsel'],
    checks: ['Coach steht dahinter, zeigt und beschreibt, berührt nichts', 'Alle 5 Minuten wechseln und «Etappe» tippen', 'Vor dem Wechsel 3 bis 4 leichte Teile halb an ihren Platz legen'],
    tips: ['Coach: Form, Farbe, Richtung.', 'Bald Wechsel? Leg einfache Teile bereit.'] },
  { id: 'wenden', duo: true, name: 'Wende-Rennen', short: '500 Teile zu zweit wenden und Rand aussortieren.', coins: 30, source: arcade, pieces: [300, 1000],
    why: 'Die erste Etappe ist reine Handarbeit und lässt sich am schnellsten verbessern.',
    intent: 'Beide Hände, keine Pause, nicht puzzeln.', laps: ['Runde'],
    checks: ['Tischhälften aufteilen', 'Randteile zuerst wenden, dann in der Hand sammeln', 'Drei Runden stoppen und vergleichen'],
    tips: ['Nur wenden. Nicht schauen, was es ist.'] },
  { id: 'tausch', duo: true, name: 'Rollentausch', short: 'Ihr übernehmt, was sonst die andere Person macht.', coins: 50, source: { kind: 'own', label: 'Idee von Claude, abgeleitet aus Amelias «Schwächen üben»' }, pieces: [200, 600], log: true,
    why: 'Wenn jemand von euch müde wird, muss die andere Person alles können.',
    intent: 'Ich mache heute das, was ich sonst abgebe.',
    checks: ['Aufschreiben, wer sonst was macht', 'Alles tauschen: Rand, Farben, schwere Flächen', 'Nach der Hälfte kurz fragen: Was fällt dir schwer?'],
    tips: ['Ungewohnt ist gut. Genau das übt ihr.'] },
  { id: 'endspiel', duo: true, name: 'Endspiel', short: 'Die letzten 100 Teile, wieder und wieder.', coins: 40, source: { kind: 'own', label: 'Idee von Claude, abgeleitet aus «Schwere Stelle»' }, pieces: [300, 1000], prefer: 'solved',
    why: 'Am Schluss wollen vier Hände in dieselbe Lücke.', intent: 'Eine Person sucht, die andere legt.', laps: ['Durchgang'],
    checks: ['100 Teile aus einem gelösten Puzzle lösen', 'Durchgang 1: beide legen', 'Durchgang 2: eine Person sortiert nach Form, die andere legt', 'Vergleichen, was schneller war'],
    tips: ['Nach Form ordnen, dann reichen.', 'Stehst du im Weg? Dann sortiere.'] },
]
export const exercise = (id: string): Exercise => EXERCISES.find((e) => e.id === id) ?? EXERCISES.find((e) => e.id === 'frei')!

export function newSessionData(ex: Exercise, lastNext?: string): SessionData {
  return { title: '', puzzles: [], pieces: 0, checks: ex.checks.map((t) => ({ t, d: false })), intent: lastNext || ex.intent, pred: { min: '', easy: '', hard: '', worst: '' }, acc: 0, since: null, laps: [] }
}

// ---------- Zeit ----------
const pad = (n: number) => String(n).padStart(2, '0')
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
/** Montag der Woche in Ortszeit, als Schlüssel. */
export function weekKey(d: Date): string {
  return dayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)))
}
export const elapsed = (d: Pick<SessionData, 'acc' | 'since'>, now: number) => d.acc + (d.since ? Math.max(0, now - d.since) : 0)
export function clock(ms: number): string {
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600)
  return (h ? `${h}:${pad(Math.floor(s / 60) % 60)}` : `${Math.floor(s / 60)}`) + `:${pad(s % 60)}`
}
export function daysUntil(now: Date, y: number, m: number, d: number): number {
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5)
}
export function lapName(ex: Exercise, i: number): string {
  const l = ex.laps
  if (!l) return `Etappe ${i + 1}`
  if (l.length === 1) return `${l[0]} ${i + 1}`
  if (i < l.length - 1) return l[i]
  return l[l.length - 1] === 'Abschnitt' ? `Abschnitt ${i - l.length + 2}` : l[i] ?? `Etappe ${i + 1}`
}

// ---------- Teilchen ----------
export const CHECK_COINS = 2, PRED_COINS = 10, FOCUS_COINS = 10, CHEER_COINS = 5, TODO_COINS = 2, TODO_MAX_PER_DAY = 5, DUO_CHEST = 40, CHALLENGE_COINS = 15, WEEK_GOAL = 3, MAX_FOCUS = 5, STAGE_GOLD = 3
/** Teilchen gibt es erst nach der Reflexion und nie fürs Tempo. `find` ist ein Zufallsfund (0 = keiner). */
export function rewardFor(ex: Exercise, d: SessionData, focus: string[], find = 0): Reward {
  const parts: [string, number][] = [[ex.name, ex.coins]]
  const ticks = d.checks.filter((c) => c.d).length
  if (ticks) parts.push([`Checkliste (${ticks})`, ticks * CHECK_COINS])
  if (Number(d.pred.min) > 0 && d.pred.easy.trim() && d.pred.hard.trim()) parts.push(['Prognose', PRED_COINS])
  if (focus.includes(ex.id)) parts.push(['Im Fokus', FOCUS_COINS])
  if (d.challenge) parts.push(['Regal-Challenge', CHALLENGE_COINS])
  if (find) parts.push(['Zufallsfund', find])
  return { parts, total: parts.reduce((a, [, n]) => a + n, 0) }
}
export const randomFind = (r: () => number = Math.random) => (r() < 0.3 ? 10 + Math.floor(r() * 4) * 5 : 0)
export function wallet(p: PlayerState, mine: TrainingSession[]) {
  const earned = mine.reduce((a, s) => a + (s.status === 'done' ? (s.data.reward?.total ?? 0) + (s.cheered_at ? CHEER_COINS : 0) : 0), 0)
    + Object.values(p.bonus).reduce((a, b) => a + b.n, 0)
  const spent = Object.values(p.owned).reduce((a, n) => a + n, 0)
  return { earned, coins: Math.max(0, earned - spent) }
}
const TITLES = ['Randteil', 'Eckstück', 'Farbsammler', 'Inselbauer', 'Detailjäger', 'Lückenfüller', 'Sudoku-Fuchs', 'Puzzlemagier']
/** Jede Stufe braucht etwas mehr: 80, 200, 360, 560 … */
export function level(earned: number) {
  const need = (l: number) => 20 * (l - 1) * (l + 2)
  let l = 1
  while (earned >= need(l + 1)) l++
  return { level: l, title: TITLES[Math.min(l - 1, TITLES.length - 1)], from: need(l), to: need(l + 1) }
}
/** Abhaken bringt Teilchen (höchstens fünfmal pro Tag), Zurücknehmen nimmt sie wieder weg. */
export function todoBonus(p: PlayerState, id: string, done: boolean, today: string): PlayerState {
  const bonus = { ...p.bonus }, k = `todo-${id}`
  if (!done) delete bonus[k]
  else if (!bonus[k] && Object.entries(bonus).filter(([x, b]) => x.startsWith('todo-') && b.d === today).length < TODO_MAX_PER_DAY) bonus[k] = { d: today, n: TODO_COINS }
  return { ...p, bonus }
}
export const doneInWeek = (s: TrainingSession[], week: string) => s.filter((x) => x.status === 'done' && x.done_at && weekKey(new Date(x.done_at)) === week).length
/** Wochen in Folge mit mindestens einem abgeschlossenen Training. Die laufende Woche bricht die Serie nicht. */
export function weekStreak(s: TrainingSession[], now: Date): number {
  let n = 0
  for (let i = 0; i < 520; i++) {
    const w = weekKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7 * i))
    if (doneInWeek(s, w) > 0) n++
    else if (i > 0) break
  }
  return n
}

// ---------- To-do-Liste in Runden: zuerst jede Übung 1x, dann jede 2x, dann 3x … ----------
export const listKey = (duo: boolean) => (duo ? 'paar' : 'einzel')
/** Die Runde steigt erst, wenn die Goldteile der letzten abgeholt sind. */
export const stageOf = (p: PlayerState, duo: boolean) => (p.stages[listKey(duo)] ?? 0) + 1
export interface TodoRow { ex: Exercise; count: number; own: Tick[] }
/** Abgeschlossene Trainings zählen von selbst. Bei Paarübungen zählt ein gemeinsames Training einmal für beide. */
export function todoRows(duo: boolean, me: PlayerState, mine: TrainingSession[], partner?: PlayerState | null, theirs: TrainingSession[] = []): TodoRow[] {
  const done = [...mine, ...(duo ? theirs : [])].filter((s) => s.status === 'done')
  return EXERCISES.filter((e) => e.duo === duo && e.id !== 'frei').map((ex) => {
    const own = me.ticks.filter((t) => t.e === ex.id)
    const other = duo ? (partner?.ticks ?? []).filter((t) => t.e === ex.id).length : 0
    return { ex, own, count: new Set(done.filter((s) => s.exercise === ex.id).map((s) => s.origin_id ?? s.id)).size + other + own.length }
  })
}
/** Wie viele Übungen die Runde schon erreicht haben. Mehr vom Gleichen ersetzt keine ausgelassene Übung. */
export const stageDone = (rows: TodoRow[], stage: number) => rows.filter((r) => r.count >= stage).length
export function claimStage(p: PlayerState, duo: boolean, stage: number): PlayerState {
  return stageOf(p, duo) === stage ? { ...p, stages: { ...p.stages, [listKey(duo)]: stage } } : p
}
export function addTick(p: PlayerState, e: string, id: string, today: string): PlayerState {
  return todoBonus({ ...p, ticks: [...p.ticks, { id, e, d: today }] }, id, true, today)
}
export const removeTick = (p: PlayerState, id: string): PlayerState => todoBonus({ ...p, ticks: p.ticks.filter((t) => t.id !== id) }, id, false, '')
/** Goldteile gibt es nur für fertige Runden, ausgeben kann man sie nur für goldene Sachen. */
export function goldOf(p: PlayerState): number {
  const earned = Object.values(p.stages).reduce((a, n) => a + n, 0) * STAGE_GOLD
  return Math.max(0, earned - ITEMS.reduce((a, i) => a + (i.gold && itemKey(i) in p.owned ? i.gold : 0), 0))
}

// ---------- Regal-Challenges: jede Woche konkrete Übungen mit Puzzles, die ihr habt ----------
export interface ShelfPuzzle { puzzle_id: string; title: string; piece_count: number; attempts_count: number }
export interface Challenge { key: string; ex: Exercise; puzzles: PuzzleRef[]; text: string }
/** Mischt stabil: gleiche Woche und gleiche Person ergeben immer dieselbe Auswahl. */
function shuffled<T>(list: T[], seed: string): T[] {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const r = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909); return (h >>> 0) / 4294967296 }
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
export function weeklyChallenges(own: ShelfPuzzle[], shared: ShelfPuzzle[], week: string, seed: string): Challenge[] {
  const ref = (p: ShelfPuzzle): PuzzleRef => ({ id: p.puzzle_id, title: p.title, pieces: p.piece_count })
  const sort = (l: ShelfPuzzle[], salt: string) => shuffled([...l].sort((a, b) => a.puzzle_id.localeCompare(b.puzzle_id)), week + seed + salt)
  const out: Challenge[] = []
  const push = (id: string, puzzles: PuzzleRef[], text: string) => out.push({ key: `${week}-${id}`, ex: exercise(id), puzzles, text })
  const small = sort(own.filter((p) => p.piece_count >= 20 && p.piece_count <= 200), 'klein')
  if (small[0]) push('pick', [ref(small[0])], `Leg «${small[0].title}» komplett mit Pick & Place.`)
  const chain: PuzzleRef[] = []
  for (const p of small.slice(1)) { if (chain.reduce((a, x) => a + x.pieces, 0) >= 450 || chain.length >= 6) break; chain.push(ref(p)) }
  if (chain.length >= 2) push('kette', chain, `${chain.length} kleine Puzzles ohne Pause: ${chain.map((p) => `«${p.title}»`).join(', ')}.`)
  const hard = sort(own.filter((p) => p.piece_count >= 300 && p.piece_count <= 1000 && p.attempts_count > 0), 'schwer')[0]
  if (hard) push('schwer', [ref(hard)], `Nimm dir aus «${hard.title}» die schwierigste Partie vor.`)
  const fresh = sort(shared.filter((p) => p.piece_count >= 450 && p.piece_count <= 550 && p.attempts_count === 0), 'duo')[0]
  if (fresh) push('probe60', [ref(fresh)], `Zu zweit: «${fresh.title}» in höchstens 60 Minuten.`)
  return out
}

// ---------- Laden ----------
export interface Item { slot: Slot; id: string; name: string; price: number; gold?: number; need?: { text: string; ok: (s: TrainingSession[]) => boolean } }
const I = (slot: Slot, id: string, name: string, price: number, need?: Item['need']): Item => ({ slot, id, name, price, need })
const Gold = (slot: Slot, id: string, name: string, gold: number): Item => ({ slot, id, name, price: 0, gold })
const under60 = (s: TrainingSession[]) => s.some((x) => x.status === 'done' && x.exercise === 'probe60' && x.data.pieces >= 500 && (x.data.minutes ?? 999) <= 60)
const tenDone = (s: TrainingSession[]) => s.filter((x) => x.status === 'done').length >= 10
export const ITEMS: Item[] = [
  I('hat', 'none', 'Ohne Hut', 0), I('hat', 'zauber', 'Zauberhut', 60), I('hat', 'stroh', 'Strohhut', 40), I('hat', 'muetze', 'Bommelmütze', 50), I('hat', 'blume', 'Blumenkranz', 70), I('hat', 'koch', 'Kochmütze', 80), I('hat', 'detektiv', 'Detektivmütze', 110), I('hat', 'astro', 'Raumhelm', 180),
  I('hat', 'krone', 'Meisterkrone', 200, { text: 'Generalprobe mit 500 Teilen in höchstens 60 Minuten', ok: under60 }),
  Gold('hat', 'goldzauber', 'Goldener Zauberhut', 3),
  I('pet', 'none', 'Ohne Tier', 0), I('pet', 'katze', 'Katze', 120), I('pet', 'hund', 'Hund', 120), I('pet', 'murmel', 'Murmeltier', 150), I('pet', 'fuchs', 'Fuchs', 180), I('pet', 'eule', 'Eule', 220), I('pet', 'drache', 'Drache', 400),
  Gold('pet', 'goldkatze', 'Goldkatze', 5), Gold('pet', 'golddrache', 'Golddrache', 9),
  I('table', 'holz', 'Holztisch', 0), I('table', 'picknick', 'Picknicktisch', 70), I('table', 'stein', 'Steintisch', 90), I('table', 'eis', 'Eistisch', 160), I('table', 'zauber', 'Runentisch', 240),
  I('table', 'gold', 'Goldtisch', 300, { text: '10 abgeschlossene Trainings', ok: tenDone }),
  I('bg', 'stube', 'Puzzlestube', 0), I('bg', 'hof', 'Bauernhof', 80), I('bg', 'wald', 'Abendwald', 110), I('bg', 'bruecke', 'Alte Brücke', 130), I('bg', 'see', 'Unter Wasser', 160), I('bg', 'burg', 'Burg', 200), I('bg', 'weltall', 'Weltall', 260),
  I('extra', 'none', 'Ohne Extra', 0), I('extra', 'fliege', 'Fliege', 30), I('extra', 'brille', 'Brille', 40), I('extra', 'schal', 'Schal', 50), I('extra', 'umhang', 'Umhang', 120),
  I('color', '#4fa3e0', 'Himmelblau', 0), I('color', '#f08a5d', 'Koralle', 0), I('color', '#6cc070', 'Apfelgrün', 0), I('color', '#c77dd6', 'Flieder', 0), I('color', '#ffd45e', 'Honig', 20), I('color', '#ff8fab', 'Himbeere', 20), I('color', '#9aa7b8', 'Silber', 40), I('color', '#4b3f72', 'Mitternacht', 60),
]
export const itemKey = (i: Pick<Item, 'slot' | 'id'>) => `${i.slot}:${i.id}`
export const owns = (p: PlayerState, i: Item) => (i.price === 0 && !i.gold) || itemKey(i) in p.owned

export interface Spm { text: string; time: string; limit: string }
/** Quelle: worldjigsawpuzzle.org, abgerufen am 1. Januar 2027. */
export const SPM_ROUNDS: Spm[] = [
  { text: 'Qualifikation', time: 'Sa 9. Okt., 13:00 oder 15:30', limit: '90 Min.' },
  { text: 'Halbfinale', time: 'Sa 9. Okt., 20:30', limit: '60 Min.' },
  { text: 'Final', time: 'So 10. Okt., 11:00', limit: '60 Min.' },
]
