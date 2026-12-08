// Reading TypeScript source as text, for the gates that look for a shape in the code itself.

export const isQuote = (c: string) => c === "'" || c === '"' || c === '`'

// The index of the quote that closes the string opening at `at`.
export function skipString(text: string, at: number): number {
  const quote = text[at]
  let i = at + 1
  while (i < text.length && text[i] !== quote) {
    if (text[i] === '\\') i += 1
    else if (quote === '`' && text[i] === '$' && text[i + 1] === '{') i = closingBracket(text, i + 1)
    i += 1
  }
  return i
}

// Comments become spaces, newlines kept, so every index and line of the text still holds.
export function blankComments(text: string): string {
  const out = text.split('')
  for (let i = 0; i < text.length; i += 1) {
    if (isQuote(text[i])) i = skipString(text, i)
    else if (text.startsWith('//', i) || text.startsWith('/*', i)) {
      const close = text.startsWith('//', i) ? text.indexOf('\n', i) : text.indexOf('*/', i) + 2
      const end = close < i ? text.length : close
      for (let j = i; j < end; j += 1) if (out[j] !== '\n') out[j] = ' '
      i = end - 1
    }
  }
  return out.join('')
}

// The index of the bracket that closes the one at `open`, strings skipped.
export function closingBracket(text: string, open: number): number {
  let depth = 0
  for (let i = open; i < text.length; i += 1) {
    const c = text[i]
    if (isQuote(c)) i = skipString(text, i)
    else if (c === '(' || c === '{' || c === '[') depth += 1
    else if (c === ')' || c === '}' || c === ']') {
      depth -= 1
      if (depth === 0) return i
    }
  }
  return text.length
}

export const lineAt = (text: string, index: number) => text.slice(0, index).split('\n').length
