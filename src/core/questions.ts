import { containsPhrase, normalize, previousStep } from './matching.ts'
import type { EvidenceReference, Lesson, SemanticBinding, SpeechSegment, StudentQuestion } from './models'

const commonWords = new Set(
  ('a an the how why what which where who did do does is was were are to by on ' +
   'this that at in of as from for and me show please tell teacher explain can you i my ' +
   'lesson about give happens happened happens எது என்ன எப்படி ஏன் எந்த எங்கே ஆசிரியர் கூறுங்கள்').split(' '),
)

function terms(text: string): Set<string> {
  return new Set(normalize(text).split(' ').filter(word => word && !commonWords.has(word))
    .map(word => {
      if (/subtract(?:ed|ing|ion)?$/.test(word)) return 'subtract'
      if (/mov(?:e|ed|ing)$/.test(word)) return 'move'
      if (/divid(?:e|ed|ing)$/.test(word)) return 'divide'
      return word
    }))
}

function matchScore(query: string, words: Set<string>, value: string): number {
  const normalized = normalize(value)
  if (query === normalized) return 1
  const indexed = terms(value)
  let hits = 0
  for (const word of words) if (indexed.has(word)) hits++
  if (!hits || !words.size) return 0
  const coverage = hits / words.size
  const specificity = hits / Math.max(1, indexed.size)
  return coverage * (0.76 + 0.24 * specificity)
}

interface Captured {
  binding: SemanticBinding
  segment: SpeechSegment
  label: string
}

function capturedEvidence(lesson: Lesson): Captured[] {
  const segments = new Map(lesson.segments.map(item => [item.id, item]))
  const snapshots = new Map(lesson.snapshots.map(item => [item.id, item]))
  const records: Captured[] = []
  for (const binding of lesson.bindings) {
    if (binding.status !== 'confirmed' || !binding.objectId) continue
    const segment = segments.get(binding.segmentId)
    const object = snapshots.get(binding.snapshotId)?.objects.find(item => item.id === binding.objectId)
    if (segment && object) records.push({ binding, segment, label: object.label })
  }
  return records.sort((a, b) => a.segment.start - b.segment.start)
}

function reference(record: Captured | undefined, question: StudentQuestion): EvidenceReference | null {
  if (!record || !record.binding.objectId) return null
  const { segment, binding } = record
  return {
    snapshotId: binding.snapshotId, objectId: binding.objectId!, segmentId: segment.id, at: segment.start,
    confidence: binding.confidence, status: 'confirmed', originalText: segment.text,
    explanation: question.language === 'ta' && segment.translationTa ? segment.translationTa : segment.text,
  }
}

export function askQuestion(lesson: Lesson, question: StudentQuestion): EvidenceReference | null {
  const query = normalize(question.text)
  const words = terms(question.text)
  if (!query) return null
  const records = capturedEvidence(lesson)
  if (previousStep(query)) {
    const index = question.snapshotId
      ? lesson.snapshots.findIndex(snapshot => snapshot.id === question.snapshotId)
      : lesson.snapshots.length - 1
    return reference(index > 0
      ? records.find(record => record.binding.snapshotId === lesson.snapshots[index - 1].id) : undefined, question)
  }
  if (/^(?:please )?(?:show me |what was |recall |display )?(?:the )?(?:original|initial|first|starting) (?:equation|diagram|board|step)(?: please)?$/.test(query)
    || /^(?:அசல்|ஆரம்ப|முதல்|தொடக்க)\s+(?:சமன்பா|வரைபடம்|பலகை)/u.test(query)) {
    const first = lesson.snapshots.find(snapshot => snapshot.objects.length)
    return reference(records.find(record => record.binding.snapshotId === first?.id), question)
  }
  const title = normalize(lesson.title)
  if (query === title || (containsPhrase(query, title) && /summari[sz]e|overview|சுருக்கம்/u.test(query)))
    return reference(records[0], question)

  let winner: Captured | undefined
  let best = 0.70
  for (const record of records) {
    const { segment } = record
    const fields = [segment.text, segment.translationTa ?? '', record.label]
    for (const concept of lesson.concepts) {
      if (concept.segmentIds.includes(segment.id)) fields.push(concept.label, ...concept.aliases)
    }
    const score = Math.max(...fields.map(field => matchScore(query, words, field)))
    if (score > best) {
      best = score
      winner = record
    }
  }
  return reference(winner, question)
}
