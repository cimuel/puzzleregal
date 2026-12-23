import { describe, expect, it } from 'vitest'
import type { RoundOverviewRow } from './api'
import { eventNamesOfYear, findEventName, findRoundByUrl, normalizeResultsUrl } from './importMatch'

const round = (round_id: string, event_name: string, event_year: number, results_url: string | null) => ({ round_id, event_name, event_year, results_url }) as RoundOverviewRow
const site = 'https://worldjigsawpuzzle.org'
const rounds = [
  round('a', 'Puzzle-Weltmeisterschaft', 2025, `${site}/wjpc/2025/individual/A`),
  round('b', 'Puzzle-Weltmeisterschaft', 2025, `${site}/wjpc/2025/individual/b`),
  round('c', 'SPM', 2024, `${site}/schweizerpuzzlemeisterschaft/2024/[pairs]/d`),
  round('d', 'Ohne Link', 2025, null),
]

describe('Bestehende Runde finden', () => {
  it('vergleicht Adressen ohne Gross-/Kleinschreibung, Parameter und Schrägstrich am Ende', () => {
    expect(normalizeResultsUrl(`${site}/wjpc/2025/individual/A/?lang=de`)).toBe('worldjigsawpuzzle.org/wjpc/2025/individual/a')
    expect(findRoundByUrl(rounds, `${site}/wjpc/2025/individual/a`)?.round_id).toBe('a')
    expect(findRoundByUrl(rounds, `${site}/schweizerpuzzlemeisterschaft/2024/%5Bpairs%5D/d`)?.round_id).toBe('c')
  })
  it('wählt ohne Link oder bei mehreren Treffern nichts aus', () => {
    expect(findRoundByUrl(rounds, undefined)).toBeNull()
    expect(findRoundByUrl([...rounds, round('a2', 'Doppelt', 2025, `${site}/wjpc/2025/individual/a`)], `${site}/wjpc/2025/individual/a`)).toBeNull()
  })
  it('übernimmt den erfassten Namen der Meisterschaft nur bei gleichem Anlass und Jahr', () => {
    expect(findEventName(rounds, `${site}/wjpc/2025/pairs/final`, 2025)).toBe('Puzzle-Weltmeisterschaft')
    expect(findEventName(rounds, `${site}/wjpc/2026/pairs/final`, 2026)).toBeNull()
    expect(findEventName(rounds, undefined, 2025)).toBeNull()
  })
  it('listet die Meisterschaften eines Jahres ohne Wiederholung', () => {
    expect(eventNamesOfYear(rounds, 2025)).toEqual(['Ohne Link', 'Puzzle-Weltmeisterschaft'])
  })
})
