import { describe, expect, it } from 'vitest'
import manifestText from '../../public/manifest.webmanifest?raw'
import html from '../../index.html?raw'

const manifest = JSON.parse(manifestText)
// Alle Dateien aus public/ als Pfade (ohne Inhalt) – zum Prüfen, ob Icons existieren
const publicFiles = Object.keys(import.meta.glob('../../public/*.png', { query: '?url' })).map((p) => p.split('/').pop())

describe('App-Installation (Manifest)', () => {
  it('hat Name, Startseite und Standalone-Anzeige', () => {
    expect(manifest.name).toBe('Puzzleregal')
    expect(manifest.display).toBe('standalone')
    expect(manifest.start_url).toBe('./#/')
  })
  it('verweist nur auf vorhandene Icons, inkl. 512er und maskable', () => {
    for (const i of manifest.icons) expect(publicFiles).toContain(i.src)
    expect(manifest.icons.some((i: { sizes: string }) => i.sizes === '512x512')).toBe(true)
    expect(manifest.icons.some((i: { purpose: string }) => i.purpose === 'maskable')).toBe(true)
  })
  it('index.html verlinkt Manifest und Apple-Icon', () => {
    expect(html).toContain('rel="manifest" href="./manifest.webmanifest"')
    expect(html).toContain('rel="apple-touch-icon"')
    expect(publicFiles).toContain('apple-touch-icon.png')
  })
})
