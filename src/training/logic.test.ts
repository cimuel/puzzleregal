import { describe, expect, it } from 'vitest'
import { EXERCISES, ITEMS, addTick, claimStage, clock, daysUntil, exercise, goldOf, itemKey, lapName, level, newSessionData, normalizeState, randomFind, removeTick, rewardFor, stageDone, stageOf, todoBonus, todoRows, wallet, weekKey, weekStreak, weeklyChallenges, type TrainingSession } from './logic'

const sess = (p: Partial<TrainingSession>, total = 50): TrainingSession => ({ id: 'x', profile_id: 'me', origin_id: null, status: 'done', exercise: 'pick', cheered_at: null, done_at: '2027-01-06T12:00:00', created_at: '', data: { ...newSessionData(exercise('pick')), reward: { parts: [], total } }, ...p })

describe('Teilchen', () => {
  it('ein komplettes Pick & Place mit Checkliste reicht für den Zauberhut', () => {
    const ex = exercise('pick'), d = newSessionData(ex)
    d.checks.forEach((c) => { c.d = true })
    expect(rewardFor(ex, d, []).total).toBe(70)
    expect(ITEMS.find((i) => itemKey(i) === 'hat:zauber')!.price).toBeLessThanOrEqual(70)
  })
  it('Prognose zählt nur vollständig, Fokus und Challenge kommen dazu', () => {
    const ex = exercise('detail'), d = { ...newSessionData(ex), pred: { min: '40', easy: 'Rand', hard: ' ', worst: '' } }
    expect(rewardFor(ex, d, []).total).toBe(40)
    d.pred.hard = 'Himmel'
    expect(rewardFor(ex, { ...d, challenge: 'w' }, ['detail'], 15).total).toBe(40 + 10 + 10 + 15 + 15)
  })
  it('Zufallsfund liegt zwischen 10 und 25 oder ist 0', () => {
    expect(randomFind(() => 0.5)).toBe(0)
    expect([10, 15, 20, 25]).toContain(randomFind(() => 0.29))
  })
  it('Kontostand: nur abgeschlossene Trainings, minus Einkäufe, nie negativ', () => {
    const p = normalizeState({ owned: { 'hat:zauber': 60 }, bonus: { a: { d: '', n: 2 } } })
    expect(wallet(p, [sess({}, 50), sess({ status: 'reflect' }, 99), sess({ cheered_at: 'x' }, 10)])).toEqual({ earned: 67, coins: 7 })
    expect(wallet(p, []).coins).toBe(0)
  })
  it('To-dos: höchstens fünf pro Tag, Zurücknehmen macht es rückgängig', () => {
    let p = normalizeState({})
    for (let i = 0; i < 7; i++) p = todoBonus(p, String(i), true, '2027-01-01')
    expect(Object.keys(p.bonus)).toHaveLength(5)
    p = todoBonus(todoBonus(p, '0', false, '2027-01-01'), '6', true, '2027-01-01')
    expect(Object.keys(p.bonus)).toHaveLength(5)
    expect(Object.keys(todoBonus(p, '9', true, '2027-01-02').bonus)).toHaveLength(6)
  })
  it('Stufen steigen bei 80 und 200', () => {
    expect([0, 79, 80, 199, 200].map((n) => level(n).level)).toEqual([1, 1, 2, 2, 3])
  })
})

describe('To-do-Liste', () => {
  const all = (p = normalizeState({}), duo = false) => todoRows(duo, p, []).reduce((a, r) => addTick(a, r.ex.id, `${r.ex.id}-${a.ticks.length}`, '2027-01-04'), p)
  it('Stufe 1 braucht jede Übung einmal, Mehrfaches ersetzt keine ausgelassene', () => {
    const rows = todoRows(false, normalizeState({}), [sess({ id: 'a' }), sess({ id: 'b' }), sess({ id: 'c', status: 'reflect', exercise: 'kette' })])
    expect(rows.map((r) => r.ex.id)).not.toContain('frei')
    expect(rows.find((r) => r.ex.id === 'pick')!.count).toBe(2)
    expect(stageDone(rows, 1)).toBe(1)
  })
  it('fertige Stufe gibt genau einmal Goldteile, danach gilt Stufe 2 und Gold ist ausgebbar', () => {
    let p = all()
    expect(stageDone(todoRows(false, p, []), 1)).toBe(9)
    p = claimStage(claimStage(p, false, 1), false, 1)
    expect([stageOf(p, false), stageOf(p, true), goldOf(p)]).toEqual([2, 1, 3])
    expect(stageDone(todoRows(false, p, []), 2)).toBe(0)
    expect(stageDone(todoRows(false, all(p), []), 2)).toBe(9)
    expect(goldOf({ ...p, owned: { 'hat:goldzauber': 0 } })).toBe(0)
    expect(wallet({ ...p, bonus: {}, owned: { 'hat:goldzauber': 0 } }, [sess({}, 50)]).coins).toBe(50)
  })
  it('Paar: gemeinsames Training zählt einmal, Häkchen beider zählen, Einzel bleibt getrennt', () => {
    const me = addTick(normalizeState({}), 'zonen', 't1', '2027-01-04'), you = addTick(addTick(normalizeState({}), 'zonen', 't2', '2027-01-04'), 'pick', 't3', '2027-01-04')
    const mine = [sess({ id: 's1', exercise: 'probe60' })], theirs = [sess({ id: 's2', origin_id: 's1', exercise: 'probe60', profile_id: 'you' }), sess({ id: 's3', profile_id: 'you' })]
    const n = (duo: boolean, id: string) => todoRows(duo, me, mine, you, theirs).find((r) => r.ex.id === id)!.count
    expect([n(true, 'probe60'), n(true, 'zonen'), n(false, 'pick')]).toEqual([1, 2, 0])
  })
  it('Häkchen zurücknehmen nimmt auch die Teilchen zurück', () => {
    const p = removeTick(addTick(normalizeState({}), 'pick', 't1', '2027-01-04'), 't1')
    expect([p.ticks, p.bonus]).toEqual([[], {}])
  })
})

describe('Zeit', () => {
  it('Woche beginnt am Montag, auch über den Jahreswechsel', () => {
    expect(weekKey(new Date(2027, 0, 3))).toBe('2026-12-28')
    expect(weekKey(new Date(2027, 0, 4))).toBe('2027-01-04')
  })
  it('Serie zählt Wochen in Folge, die laufende leere Woche bricht sie nicht', () => {
    const l = [sess({}), sess({ done_at: '2026-12-30T12:00:00' })]
    expect(weekStreak(l, new Date(2027, 0, 12))).toBe(2)
    expect(weekStreak(l, new Date(2027, 0, 19))).toBe(0)
  })
  it('Uhr, Tage bis zur SPM und Etappennamen', () => {
    expect([clock(65000), clock(3725000)]).toEqual(['1:05', '1:02:05'])
    expect(daysUntil(new Date(2027, 0, 1, 23), 2027, 10, 9)).toBe(281)
    expect([0, 1, 2, 3].map((i) => lapName(exercise('etappen'), i))).toEqual(['Wenden', 'Rand', 'Abschnitt 1', 'Abschnitt 2'])
    expect(lapName(exercise('kette'), 1)).toBe('Puzzle 2')
    expect(lapName(exercise('probe60'), 4)).toBe('Etappe 5')
  })
})

describe('Regal-Challenges', () => {
  const p = (puzzle_id: string, piece_count: number, attempts_count = 0) => ({ puzzle_id, title: puzzle_id, piece_count, attempts_count })
  const own = [p('a', 99), p('b', 99), p('c', 99), p('d', 54), p('e', 500, 2), p('f', 1000)]
  it('nutzt nur passende Puzzles und bleibt in derselben Woche gleich', () => {
    const c = weeklyChallenges(own, [...own, p('neu', 500)], '2027-01-04', 'me')
    expect(c.map((x) => x.ex.id)).toEqual(['pick', 'kette', 'schwer', 'probe60'])
    expect(c[1].puzzles.map((x) => x.id)).not.toContain(c[0].puzzles[0].id)
    expect(c[2].puzzles[0].id).toBe('e')
    expect(c[3].puzzles[0].id).toBe('neu')
    expect(weeklyChallenges([...own].reverse(), [p('neu', 500)], '2027-01-04', 'me').map((x) => x.text)).toEqual(c.map((x) => x.text))
  })
  it('leeres Regal ergibt keine Challenges', () => expect(weeklyChallenges([], [], 'w', 'me')).toEqual([]))
})

it('Übungen: Kennungen eindeutig, Einzel und Paar vorhanden, jede mit Hinweisen', () => {
  expect(new Set(EXERCISES.map((e) => e.id)).size).toBe(EXERCISES.length)
  expect(EXERCISES.some((e) => e.duo) && EXERCISES.some((e) => !e.duo)).toBe(true)
  expect(EXERCISES.every((e) => e.tips.length > 0)).toBe(true)
})
