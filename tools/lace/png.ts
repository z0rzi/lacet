import { crc32, deflateSync } from 'node:zlib'

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const uint32 = (value: number): Buffer => {
  const bytes = Buffer.alloc(4)
  bytes.writeUInt32BE(value)
  return bytes
}

function chunk(type: string, data: Buffer): Buffer {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data])
  return Buffer.concat([uint32(data.length), body, uint32(crc32(body))])
}

// A square 8-bit RGBA image, with one text note in it.
export function encodePng(size: number, pixels: Buffer, note: { keyword: string; text: string }): Buffer {
  const header = Buffer.concat([uint32(size), uint32(size), Buffer.from([8, 6, 0, 0, 0])])
  const row = size * 4
  // Each row starts with its filter: 0, none.
  const rows = Buffer.concat(Array.from({ length: size }, (_, y) => Buffer.concat([Buffer.alloc(1), pixels.subarray(y * row, (y + 1) * row)])))
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('tEXt', Buffer.from(`${note.keyword}\0${note.text}`, 'latin1')),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// The text of an image's note, or null when the image has no note of this keyword.
export function readPngNote(png: Buffer, keyword: string): string | null {
  if (!png.subarray(0, SIGNATURE.length).equals(SIGNATURE)) return null
  let at = SIGNATURE.length
  while (at + 8 <= png.length) {
    const length = png.readUInt32BE(at)
    const type = png.toString('latin1', at + 4, at + 8)
    const data = png.subarray(at + 8, at + 8 + length)
    const end = data.indexOf(0)
    if (type === 'tEXt' && data.toString('latin1', 0, end) === keyword) return data.toString('latin1', end + 1)
    at += length + 12
  }
  return null
}
