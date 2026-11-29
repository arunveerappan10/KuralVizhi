const equivalentNumbers: Record<string, string> = {
  zero: '0', one: '1', two: '2', three: '3', four: '4', five: '5',
  six: '6', seven: '7', eight: '8', nine: '9', ten: '10',
  eleven: '11', twelve: '12', fifteen: '15', twenty: '20',
  ஏழு: '7', மூன்று: '3', ஐந்து: '5',
}

export function normalize(text: string): string {
  const words = text.normalize('NFKC').toLocaleLowerCase()
    .replace(/twenty[ -]two/gu, '22')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim().split(/\s+/u)
  return words.map(word => Object.hasOwn(equivalentNumbers, word) ? equivalentNumbers[word] : word).join(' ')
}

export function containsPhrase(text: string, phrase: string): boolean {
  return Boolean(phrase) && (' ' + text + ' ').includes(' ' + phrase + ' ')
}

export function previousStep(text: string): boolean {
  return /previous\s+(?:board|equation|step)|step\s+before|earlier\s+step|முந்தைய|முன்னைய|முன்பு|கடந்த\s*படி/u.test(text)
}
