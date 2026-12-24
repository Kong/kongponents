import { describe, it, expect, vi } from 'vitest'
import { getMatchingLineNumbers, escapeInnerHTML, escapeHTMLIfNeeded, normalizeHighlightedLines, highlightMatchingChars, wrapMark } from './codeBlockHelpers'

const code = `{
  "compilerOptions": {
    "target": "es2020",
    "module": "esnext",
    "moduleResolution": "node",
    "allowUnreachableCode": false,
    "exactOptionalPropertyTypes": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitReturns": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "strict": true,
    "jsx": "preserve"
  },
  "include": [
    "./src",
    "./types",
    "./particularly-long-value-that-will-inadvertently-cause-scrolling-for-narrower-containers"
  ],
  "markup": "<div class="title">Hello & Hi.</div>",
}
`

describe('getMatchingLineNumbers', () => {
  it('gets matched line numbers by exact match', () => {
    expect(getMatchingLineNumbers(code, 'true', false)).toEqual([7, 8, 9, 10, 11, 12, 13])
    expect(getMatchingLineNumbers(code, ' ', false)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21])
    expect(getMatchingLineNumbers(code, '<', false)).toEqual([21])
    expect(getMatchingLineNumbers(code, 'kong', false)).toEqual([])
  })

  it('gets matched line numbers by exact match with case sensitivity', () => {
    expect(getMatchingLineNumbers(code, 'TRUE', false)).toEqual([])
  })

  it('gets matched line numbers by regexp match', () => {
    expect(getMatchingLineNumbers(code, 'tru.', true)).toEqual([7, 8, 9, 10, 11, 12, 13])
    expect(getMatchingLineNumbers(code, '[ ]', true)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21])
    expect(getMatchingLineNumbers(code, '.', true)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22])
    expect(getMatchingLineNumbers(code, '<[^>]+>', true)).toEqual([21])
    expect(getMatchingLineNumbers(code, 'kong', true)).toEqual([])
  })

  it('gets matched line numbers by regexp match with case sensitivity', () => {
    expect(getMatchingLineNumbers(code, 'TRU.', true)).toEqual([])
  })

  it('finishes and ignores empty matches when the regexp can match an empty string', () => {
    expect(getMatchingLineNumbers(code, 'jsx|', true)).toEqual([14])
    expect(getMatchingLineNumbers(code, 'z*', true)).toEqual([])
    expect(getMatchingLineNumbers(code, '^', true)).toEqual([])
  })
})

describe('escapeInnerHTML', () => {
  it('escapes only < and &', () => {
    expect(escapeInnerHTML('<script>alert("hi")</script>')).toBe('&lt;script>alert("hi")&lt;/script>')
    expect(escapeInnerHTML('<div>&larr; & &rarr;</div>')).toBe('&lt;div>&amp;larr; &amp; &amp;rarr;&lt;/div>')
    expect(escapeInnerHTML('foo')).toBe('foo')
    expect(escapeInnerHTML('')).toBe('')
  })
})

describe('escapeHTMLIfNeeded', () => {
  it('escapes only < and &', () => {
    const regex = /<&>/
    const escape = vi.fn((v: string) => v)

    expect(escapeHTMLIfNeeded('{ foo: "bar" }', regex, escape)).toBe('{ foo: "bar" }')
    expect(escape).not.toHaveBeenCalled()
  })

  it('escapes only < and & by default', () => {
    expect(escapeHTMLIfNeeded('<script>alert("hi")</script>')).toBe('&lt;script>alert("hi")&lt;/script>')
    expect(escapeHTMLIfNeeded('<div>&larr; & &rarr;</div>')).toBe('&lt;div>&amp;larr; &amp; &amp;rarr;&lt;/div>')
    expect(escapeHTMLIfNeeded('foo')).toBe('foo')
    expect(escapeHTMLIfNeeded('')).toBe('')
  })
})

describe('highlightMatchingChars', () => {

  it('continues to encode correctly when throwing', () => {
    expect(highlightMatchingChars('<script>alert("hi")</script>', '(?:lets|throw', true)).toBe('&lt;script>alert("hi")&lt;/script>')
  })

  it('returns code unchanged when the regex throws and no characters need escaping', () => {
    expect(highlightMatchingChars('plain code text', '(?:lets|throw', true)).toBe('plain code text')
  })

  it('wraps matched characters matched by exact match with a <mark> element', () => {
    expect(highlightMatchingChars(code, 'true', false)).toBe(`{
  "compilerOptions": {
    "target": "es2020",
    "module": "esnext",
    "moduleResolution": "node",
    "allowUnreachableCode": false,
    "exactOptionalPropertyTypes": ${wrapMark('true')},
    "noFallthroughCasesInSwitch": ${wrapMark('true')},
    "noImplicitReturns": ${wrapMark('true')},
    "noUncheckedIndexedAccess": ${wrapMark('true')},
    "noUnusedLocals": ${wrapMark('true')},
    "noUnusedParameters": ${wrapMark('true')},
    "strict": ${wrapMark('true')},
    "jsx": "preserve"
  },
  "include": [
    "./src",
    "./types",
    "./particularly-long-value-that-will-inadvertently-cause-scrolling-for-narrower-containers"
  ],
  "markup": "&lt;div class="title">Hello &amp; Hi.&lt;/div>",
}
`)

    expect(highlightMatchingChars(code, '.', false)).toBe(`{
  "compilerOptions": {
    "target": "es2020",
    "module": "esnext",
    "moduleResolution": "node",
    "allowUnreachableCode": false,
    "exactOptionalPropertyTypes": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitReturns": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "strict": true,
    "jsx": "preserve"
  },
  "include": [
    "${wrapMark('.')}/src",
    "${wrapMark('.')}/types",
    "${wrapMark('.')}/particularly-long-value-that-will-inadvertently-cause-scrolling-for-narrower-containers"
  ],
  "markup": "&lt;div class="title">Hello &amp; Hi${wrapMark('.')}&lt;/div>",
}
`)
  })

  it('wraps matched characters matched by exact match with a <mark> element', () => {
    expect(highlightMatchingChars(code, '<div class="title">', false)).toBe(`{
  "compilerOptions": {
    "target": "es2020",
    "module": "esnext",
    "moduleResolution": "node",
    "allowUnreachableCode": false,
    "exactOptionalPropertyTypes": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitReturns": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "strict": true,
    "jsx": "preserve"
  },
  "include": [
    "./src",
    "./types",
    "./particularly-long-value-that-will-inadvertently-cause-scrolling-for-narrower-containers"
  ],
  "markup": "${wrapMark('&lt;div class="title">')}Hello &amp; Hi.&lt;/div>",
}
`)
  })

  it('wraps matched characters matched by regexp with a <mark> element', () => {
    expect(highlightMatchingChars(code, 'true', true)).toBe(`{
  "compilerOptions": {
    "target": "es2020",
    "module": "esnext",
    "moduleResolution": "node",
    "allowUnreachableCode": false,
    "exactOptionalPropertyTypes": ${wrapMark('true')},
    "noFallthroughCasesInSwitch": ${wrapMark('true')},
    "noImplicitReturns": ${wrapMark('true')},
    "noUncheckedIndexedAccess": ${wrapMark('true')},
    "noUnusedLocals": ${wrapMark('true')},
    "noUnusedParameters": ${wrapMark('true')},
    "strict": ${wrapMark('true')},
    "jsx": "preserve"
  },
  "include": [
    "./src",
    "./types",
    "./particularly-long-value-that-will-inadvertently-cause-scrolling-for-narrower-containers"
  ],
  "markup": "&lt;div class="title">Hello &amp; Hi.&lt;/div>",
}
`)

    expect(highlightMatchingChars(code, '.', true)).toBe(`${wrapMark(`{
  "compilerOptions": {
    "target": "es2020",
    "module": "esnext",
    "moduleResolution": "node",
    "allowUnreachableCode": false,
    "exactOptionalPropertyTypes": true,
    "noFallthroughCasesInSwitch": true,
    "noImplicitReturns": true,
    "noUncheckedIndexedAccess": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "strict": true,
    "jsx": "preserve"
  },
  "include": [
    "./src",
    "./types",
    "./particularly-long-value-that-will-inadvertently-cause-scrolling-for-narrower-containers"
  ],
  "markup": "&lt;div class="title">Hello &amp; Hi.&lt;/div>",
}
`)}`)
  })
})

describe('highlightMatchingChars with a regexp that can match an empty string', () => {
  it('finishes and only wraps non-empty matches', () => {
    expect(highlightMatchingChars('a jsx <b>', 'jsx|', true)).toBe(`a ${wrapMark('jsx')} &lt;b>`)
    expect(highlightMatchingChars('foo', 'z*', true)).toBe('foo')
    expect(highlightMatchingChars('foo', '^', true)).toBe('foo')
  })
})

describe('normalizeHighlightedLines', () => {
  it('converts string expression to lines', () => {
    expect(normalizeHighlightedLines('1,2,4-6', 10)).toEqual([1, 2, 4, 5, 6])
    expect(normalizeHighlightedLines('15', 10)).toEqual([])
    expect(normalizeHighlightedLines('7,5-9,10-9,12,0,3,1', 11)).toEqual([1, 3, 5, 6, 7, 8, 9, 10])
    expect(normalizeHighlightedLines('1,2,3', 0)).toEqual([])
    expect(normalizeHighlightedLines('1,1,3-3,5-6,5-6', 10)).toEqual([1, 3, 5, 6])
  })

  it('normalizes ranges to lines', () => {
    expect(normalizeHighlightedLines([1, 2, [4, 6]], 10)).toEqual([1, 2, 4, 5, 6])
    expect(normalizeHighlightedLines([15], 10)).toEqual([])
    expect(normalizeHighlightedLines([7, [5, 9], [10, 9], 12, 0, 3, 1], 11)).toEqual([1, 3, 5, 6, 7, 8, 9, 10])
    expect(normalizeHighlightedLines([1, 2, 3], 0)).toEqual([])
    expect(normalizeHighlightedLines([1, 1, [3, 3], [5, 6], [5, 6]], 10)).toEqual([1, 3, 5, 6])
  })

  it('throws error for invalid expression', () => {
    expect(() => normalizeHighlightedLines('', 10)).toThrow('Invalid line number expression.')
    expect(() => normalizeHighlightedLines('foo', 10)).toThrow('Invalid line number expression.')
    expect(() => normalizeHighlightedLines('1,2,4-6,-5', 10)).toThrow('Invalid line number expression.')
  })
})
