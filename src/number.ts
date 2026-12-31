/** Works out whether a search is a company number, a name, or a name with other digits beside it. */

/** The official layout: L or U, then # for a digit and A for a letter. */
const LAYOUT = 'L#####AA####AAA######'
/** Letters, digits, and the marks that belong to them, such as Hindi vowel signs. */
export const WORD = /[\p{L}\p{M}\p{N}]+/gu

/** Turns the digits of any script into 0 to 9. In Unicode, each set of ten runs in order from zero. */
export const plainDigits = (text: string): string =>
  text.replace(/[^\P{Nd}0-9]/gu, (digit) => {
    const code = digit.codePointAt(0)!
    let first = code
    while (/\p{Nd}/u.test(String.fromCodePoint(first - 1))) first -= 1
    return String((code - first) % 10)
  })

export type Reading =
  /** Full numbers, or the last six digits of one, and the letters and digits read as each other, such as "O as 0". */
  | { kind: 'number'; endings: string[]; hasOtherText: boolean; corrections: string[] }
  /** The letters and digits typed, without spaces or punctuation. */
  | { kind: 'incomplete'; plain: string }
  /** The text to search names with, any digits left out of it, and what to say if no name matches. */
  | { kind: 'name'; text: string; ignoredDigits: string | null; ifNothing: 'not_found' | 'number_incomplete' | 'keep_typing' }

export function readSearch(typed: string): Reading {
  const text = plainDigits(typed)
  // "CIN" in front of a number is a label, not part of it, even with no space after it.
  const words = text.replace(/^[^\p{L}\p{N}]*cin(?=[^\p{L}\p{N}]|$|[lu]\d)/iu, '').toUpperCase().match(WORD) ?? []
  const plain = words.join('')

  const full = fullNumbers(words)
  if (full.numbers.length > 0) {
    return { kind: 'number', endings: full.numbers, hasOtherText: full.wordsUsed < words.length, corrections: full.corrections }
  }
  const digits = plain.replaceAll('O', '0').replaceAll('I', '1')
  if (realDigits(plain) > 0 && /^\d{6}$/.test(digits)) {
    return { kind: 'number', endings: [digits], hasOtherText: false, corrections: corrections(plain, digits) }
  }

  if (realDigits(plain) < 5) {
    const ifNothing = plain.length <= 2 ? 'keep_typing' : /^[LU]?\d+$/.test(plain) ? 'number_incomplete' : 'not_found'
    return { kind: 'name', text, ignoredDigits: null, ifNothing }
  }
  const hasPlainWord = words.some((word) => !/\p{N}/u.test(word))
  if (!hasPlainWord || startsLikeNumber(plain)) return { kind: 'incomplete', plain }

  // A name with a PIN code, phone number or part of a company number beside it.
  const ignored: string[] = []
  const name = text.replace(WORD, (word) => {
    if (!/^\p{N}+$/u.test(word) && realDigits(word) < 5) return word
    ignored.push(word)
    return ' '
  })
  return { kind: 'name', text: name, ignoredDigits: ignored.length > 0 ? ignored.join(' ') : null, ifNothing: 'not_found' }
}

const realDigits = (text: string) => text.match(/\d/g)?.length ?? 0

/** Every full number in the text. One may be split by spaces or dashes, but must start and end with a whole word. */
function fullNumbers(words: readonly string[]): { numbers: string[]; wordsUsed: number; corrections: string[] } {
  const numbers = new Set<string>()
  const corrected = new Set<string>()
  let wordsUsed = 0
  for (let start = 0; start < words.length; start++) {
    let joined = ''
    for (let end = start; end < words.length && joined.length < LAYOUT.length; end++) {
      joined += words[end]!
      const number = joined.length === LAYOUT.length && realDigits(joined) >= 5 ? fit(joined, LAYOUT) : null
      if (number === null) continue
      numbers.add(number)
      for (const correction of corrections(joined, number)) corrected.add(correction)
      wordsUsed += end - start + 1
      start = end
    }
  }
  return { numbers: [...numbers], wordsUsed, corrections: [...corrected] }
}

/** Each character that was read as another one, such as "O as 0", once. */
const corrections = (typed: string, read: string): string[] =>
  [...new Set([...typed].flatMap((char, i) => (char === read[i] ? [] : [`${char} as ${read[i]}`])))]

/** The full numbers that swapping two neighbouring characters back would give. */
export function swappedBack(typed: string): string[] {
  if (typed.length !== LAYOUT.length) return []
  return [...typed].slice(1).flatMap((char, i) => {
    const number = char === typed[i] ? null : fit(typed.slice(0, i) + char + typed[i] + typed.slice(i + 2), LAYOUT)
    return number === null ? [] : [number]
  })
}

/** True for the first part of a full number, with or without its first letter, and for one that is too long. */
const startsLikeNumber = (plain: string) =>
  fit(plain.slice(0, LAYOUT.length), LAYOUT) !== null || fit(plain.slice(0, LAYOUT.length - 1), LAYOUT.slice(1)) !== null

/** The text with O and 0, and I and 1, corrected by position, or null if it does not fit the layout. Digits never change. */
function fit(text: string, layout: string): string | null {
  let fitted = ''
  for (let i = 0; i < text.length; i++) {
    const wanted = layout[i]
    let char = text[i]!
    if (wanted === '#') char = char === 'O' ? '0' : char === 'I' ? '1' : char
    if (wanted === 'A') char = char === '0' ? 'O' : char === '1' ? 'I' : char
    const allowed = wanted === '#' ? /\d/ : wanted === 'A' ? /[A-Z]/ : /[LU]/
    if (!allowed.test(char)) return null
    fitted += char
  }
  return fitted
}
