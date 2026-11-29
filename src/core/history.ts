import type { BoardObject, BoardSnapshot, Language, Lesson } from './models'

export function newId(): string {
  // getRandomValues also works on a local-network HTTP origin.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
}

export function createLesson(title: string, subject: string, language: Language = 'en'): Lesson {
  return {
    id: newId(), title, subject, language, published: false, isDemo: false,
    createdAt: new Date().toISOString(),
    snapshots: [{ id: newId(), at: 0, label: 'Empty board', objects: [] }],
    segments: [], pointerEvents: [], bindings: [], concepts: [],
  }
}

export function getSnapshotAt(lesson: Lesson, at: number): BoardSnapshot {
  let snapshot = lesson.snapshots[0]
  for (const next of lesson.snapshots) {
    if (next.at > at) break
    snapshot = next
  }
  return snapshot
}

export function appendSnapshot(lesson: Lesson, objects: BoardObject[], at: number, label: string): Lesson {
  if (!Number.isFinite(at) || at < lesson.snapshots[lesson.snapshots.length - 1].at)
    throw new Error('Board changes must follow the lesson clock.')
  if (new Set(objects.map(object => object.id)).size !== objects.length)
    throw new Error('Each object on the board must have a unique identifier.')
  const snapshot = { id: newId(), at, label, objects: objects.map(object => ({ ...object })) }
  return { ...lesson, snapshots: [...lesson.snapshots, snapshot] }
}

export function sessionTime(lesson: Lesson): number {
  let latest = 0
  for (const snapshot of lesson.snapshots) latest = Math.max(latest, snapshot.at)
  for (const frame of lesson.mediaFrames ?? []) latest = Math.max(latest, frame.at)
  for (const event of lesson.pointerEvents) latest = Math.max(latest, event.at)
  for (const segment of lesson.segments) latest = Math.max(latest, segment.end)
  return latest
}

export function formatTime(milliseconds: number): string {
  const seconds = Math.floor(Math.max(0, milliseconds) / 1000)
  return Math.floor(seconds / 60).toString().padStart(2, '0') + ':' + (seconds % 60).toString().padStart(2, '0')
}
