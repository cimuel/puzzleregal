import type { RoundOverviewRow } from './api'

/** Zeitlimits darunter sind fast sicher ein Tippfehler: «1:30» wird als 1 Minute 30 gelesen, gemeint sind 1:30:00. */
export const MIN_LIMIT_SECONDS = 600

/** Adresse vergleichbar machen: ohne Protokoll, Parameter, Schrägstrich am Ende und Gross-/Kleinschreibung. */
export function normalizeResultsUrl(url: string | null | undefined): string {
  const bare = (url ?? '').trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/[?#].*$/, '').replace(/\/+$/, '')
  return bare.replace(/%5B/gi, '[').replace(/%5D/gi, ']').toLowerCase()
}

/** Bestehende Runde mit derselben Ergebnisseite. Bei mehreren Treffern keine Vorauswahl. */
export function findRoundByUrl(rounds: RoundOverviewRow[], url: string | null | undefined): RoundOverviewRow | null {
  const key = normalizeResultsUrl(url)
  if (!key) return null
  const hits = rounds.filter((r) => normalizeResultsUrl(r.results_url) === key)
  return hits.length === 1 ? hits[0] : null
}

/**
 * Name, unter dem die Meisterschaft schon erfasst ist. Alle Runden einer Meisterschaft haben denselben Anfang der Adresse,
 * z. B. «worldjigsawpuzzle.org/wjpc/2025/». Nur bei gleichem Jahr und eindeutigem Namen.
 */
export function findEventName(rounds: RoundOverviewRow[], url: string | null | undefined, year: number | undefined): string | null {
  const prefix = (u: string | null | undefined) => {
    const parts = normalizeResultsUrl(u).split('/')
    return parts.length > 3 ? parts.slice(0, 3).join('/') : ''
  }
  const key = prefix(url)
  if (!key) return null
  const names = new Set(rounds.filter((r) => r.event_year === year && prefix(r.results_url) === key).map((r) => r.event_name))
  return names.size === 1 ? [...names][0] : null
}

/** Bereits erfasste Meisterschaften eines Jahres, ohne Wiederholungen. */
export function eventNamesOfYear(rounds: RoundOverviewRow[], year: number): string[] {
  return [...new Set(rounds.filter((r) => r.event_year === year).map((r) => r.event_name))].sort((a, b) => a.localeCompare(b, 'de'))
}
