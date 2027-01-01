import { describe, expect, it } from 'vitest'
import { EXERCISES, ITEMS, clock, daysUntil, exercise, itemKey, lapName, level, newSessionData, normalizeState, randomFind, rewardFor, todoBonus, wallet, weekKey, weekStreak, weeklyChallenges, type TrainingSession } from './logic'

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
