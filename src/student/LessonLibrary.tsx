import { useState } from 'react'
import { ArrowRight, BookOpen, Clock3, Layers3, LibraryBig, Search, X } from 'lucide-react'
import { LessonArt } from '../components/Artwork'
import Board from '../components/Board'
import { formatTime, sessionTime, type Language, type Lesson } from '../core'

export type { Language } from '../core'

export function LanguageSwitch({ value, onChange }: { value: Language; onChange: (language: Language) => void }) {
  return (
    <div className="sw-language" role="group" aria-label={value === 'ta' ? 'மொழி' : 'Workspace language'}>
      <button type="button" lang="en" aria-pressed={value === 'en'} onClick={() => onChange('en')}>English</button>
      <button type="button" lang="ta" aria-pressed={value === 'ta'} onClick={() => onChange('ta')}>தமிழ்</button>
    </div>
  )
}

export function demoTitle(lesson: Lesson, tamil: boolean) {
  if (tamil && lesson.id === 'demo-linear') return 'நேரியல் சமன்பாடுகள்'
  if (tamil && lesson.id === 'demo-geometry') return 'செங்கோண முக்கோணங்கள்'
  return lesson.title
}

export function demoSubject(lesson: Lesson, tamil: boolean) {
  if (tamil && lesson.id === 'demo-linear') return 'கணிதம்'
  if (tamil && lesson.id === 'demo-geometry') return 'வடிவியல்'
  return lesson.subject
}

function LessonCover({ lesson }: { lesson: Lesson }) {
  if (lesson.id === 'demo-linear' || lesson.id === 'demo-geometry') {
    return <div className="sw-cover" aria-hidden="true"><LessonArt geometry={lesson.id === 'demo-geometry'} /></div>
  }
  const snapshot = lesson.snapshots.find((item) => item.objects.length)
  return <div className="sw-cover sw-cover-custom" aria-hidden="true">{snapshot ? <Board snapshot={snapshot} /> : <BookOpen size={55} />}</div>
}

export default function LessonLibrary({ lessons, language, onLanguage, onSelectLesson }: {
  lessons: Lesson[]
  language: Language
  onLanguage: (language: Language) => void
  onSelectLesson: (id: string) => void
}) {
  const [query, setQuery] = useState('')
  const tamil = language === 'ta'
  const search = query.trim().toLocaleLowerCase()
  const filtered = lessons.filter((lesson) => [lesson.title, demoTitle(lesson, tamil), lesson.subject, demoSubject(lesson, tamil)]
    .some((text) => text.toLocaleLowerCase().includes(search)))
  return (
    <section className="sw-library" lang={language}>
      <div className="sw-kicker"><span className="sw-kicker-line" />{tamil ? 'மாணவர் பகுதி' : 'Student workspace'}</div>
      <div className="sw-header-row">
        <div>
          <h1>{tamil ? 'பாட நூலகம்' : 'Lesson library'}</h1>
          <p className="sw-intro">{tamil ? 'ஆசிரியரின் விளக்கங்களையும் அவற்றுடன் இணைந்த பலகைப் பதிவுகளையும் பாருங்கள்.' : 'Explore the board, replay an explanation, and ask questions about a lesson.'}</p>
        </div>
        <LanguageSwitch value={language} onChange={onLanguage} />
      </div>
      <div className="sw-library-toolbar">
        <h2><LibraryBig size={21} />{tamil ? 'வெளியிடப்பட்ட பாடங்கள்' : 'Published lessons'} <span className="sw-count">{lessons.length}</span></h2>
        <label className="sw-search"><Search size={17} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={tamil ? 'பாடங்களைத் தேடுங்கள்…' : 'Search lessons…'} aria-label={tamil ? 'பாடங்களைத் தேடுங்கள்' : 'Search lessons'} />{query && <button type="button" onClick={() => setQuery('')} aria-label={tamil ? 'தேடலை அழி' : 'Clear search'}><X size={15} /></button>}</label>
      </div>
      {filtered.length === 0 ? <div className="sw-empty"><BookOpen size={30} /><h3>{search ? (tamil ? 'பாடங்கள் கிடைக்கவில்லை' : 'No matching lessons') : (tamil ? 'பாடங்கள் இன்னும் வெளியாகவில்லை' : 'No lessons published yet')}</h3><p>{search ? (tamil ? 'வேறு தலைப்பு அல்லது பாடப்பிரிவைத் தேடுங்கள்.' : 'Try another title or subject.') : (tamil ? 'ஆசிரியர் வெளியிடும் பாடங்கள் இங்கே தோன்றும்.' : 'Lessons appear here when a teacher publishes them.')}</p></div> :
        <div className="sw-library-grid">
          {filtered.map((lesson) => (
            <article className="sw-lesson-card" key={lesson.id}>
              <div className="sw-cover-wrap">
                <LessonCover lesson={lesson} />
                {lesson.isDemo && <span className="sw-demo-label">{tamil ? 'மாதிரிப் பாடம்' : 'Demo lesson'}</span>}
              </div>
              <div className="sw-card-body">
                <span className="sw-subject">{demoSubject(lesson, tamil)}</span>
                <h3>{demoTitle(lesson, tamil)}</h3>
                <div className="sw-meta"><span><Layers3 size={15} />{lesson.snapshots.length} {tamil ? 'பலகைப் பதிவுகள்' : 'board states'}</span><span><Clock3 size={15} />{formatTime(sessionTime(lesson))}</span></div>
                <button type="button" className="sw-open" onClick={() => onSelectLesson(lesson.id)} aria-label={tamil ? `${demoTitle(lesson, true)} பாடத்தைத் திற` : `Open lesson: ${lesson.title}`}>{tamil ? 'பாடத்தைத் திற' : 'Open lesson'}<ArrowRight size={17} /></button>
              </div>
            </article>
          ))}
        </div>}
    </section>
  )
}
