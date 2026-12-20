import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { importName, writeRoute } from '../routeFile'

const mockDir = mkdtempSync(join(tmpdir(), 'devcheck-route-'))
jest.mock('../evidence', () => ({ ...jest.requireActual('../evidence'), evidenceDir: () => mockDir }))
afterAll(() => rmSync(mockDir, { recursive: true, force: true }))

describe('route', () => {
  it('writes a GPX that keeps the name given, for the file and for the trail its import makes', () => {
    const [path, said] = writeRoute('Crest, then flat', ['100:10%'], {}).split('\n')
    expect(path).toBe(join(mockDir, 'route-Crest-then-flat.gpx'))
    expect(said).toBe('100 m, 11 points, named "Crest, then flat"')
    expect(readFileSync(path, 'utf8')).toContain('<name>Crest, then flat</name>')
    expect(importName(path)).toBe('Crest, then flat')
  })
})
