import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft, ArrowRight, ArrowUp, AudioLines, BookOpen, CheckCircle2, ChevronLeft, ChevronRight,
  Camera, Clock3, Crosshair, FileQuestion, Layers3, Link2, LoaderCircle, MessageCircle, Mic,
  Monitor, RotateCcw, Square, Volume2,
} from 'lucide-react'
import { listLessons } from '../api'
import Board from '../components/Board'
import { askQuestion, formatTime, type BoardSnapshot, type EvidenceReference, type Lesson, type SpeechSegment } from '../core'
import { normalize, previousStep } from '../core/matching'
import LessonLibrary, { demoSubject, demoTitle, LanguageSwitch, type Language } from './LessonLibrary'
import { useLessonVoice } from './useLessonVoice'
import './student.css'

interface WorkspaceProps {
  lessonId?: string
  onSelectLesson: (id?: string) => void
  language?: Language
  onLanguageChange?: (language: Language) => void
}

function suggestionsFor(lesson: Lesson, tamil: boolean): string[] {
  if (lesson.id === 'demo-linear') return tamil
    ? ['ஆசிரியர் ஏன் ஏழைக் கழித்தார்?', 'எந்த எண்ணை மறுபக்கத்திற்குக் கொண்டு சென்றார்?', 'முந்தைய படியில் என்ன நடந்தது?', 'அசல் சமன்பாட்டைக் காட்டு.']
    : ['Why did the teacher subtract seven?', 'Which number was moved?', 'What happened in the previous step?', 'Show me the original equation.']
  if (lesson.id === 'demo-geometry') return tamil
    ? ['கர்ணம் எது?', 'செங்கோணம் எங்கே உள்ளது?']
    : ['Which side is the hypotenuse?', 'Where is the right angle?']
  const labels = lesson.bindings.filter((binding) => binding.status === 'confirmed').map((binding) =>
    lesson.snapshots.find((snapshot) => snapshot.id === binding.snapshotId)?.objects.find((object) => object.id === binding.objectId)?.label)
  return Array.from(new Set(labels)).filter((label): label is string => Boolean(label)).slice(0, 3)
}

interface Reply {
  text: string
  evidence: EvidenceReference | null
}

// Authored descriptions correspond to the objects in the two bilingual sample lessons.
const tamilBoards: Record<string, { title: string; description: string }> = {
  'linear-original': { title: 'தொடக்கச் சமன்பாடு', description: 'மூன்று எக்ஸ் கூட்டல் ஏழு சமம் இருபத்திரண்டு.' },
  'linear-subtract': { title: 'இரு பக்கங்களிலும் கழித்தல்', description: 'மூன்று எக்ஸ் சமம் இருபத்திரண்டு கழித்தல் ஏழு.' },
  'linear-simplify': { title: 'சமன்பாட்டை எளிமைப்படுத்துதல்', description: 'மூன்று எக்ஸ் சமம் பதினைந்து.' },
  'linear-solution': { title: 'எக்ஸின் மதிப்பு', description: 'எக்ஸ் சமம் ஐந்து.' },
  'linear-cleared': { title: 'அழிக்கப்பட்ட பலகை', description: 'பலகையில் இருந்த சமன்பாடு அழிக்கப்பட்டுள்ளது.' },
  'geometry-diagram': { title: 'ABC முக்கோணம்', description: 'B-க்கு மேலே A உள்ளது. B-க்கு வலதுபுறம் C உள்ளது. AB பக்கத்தின் நீளம் மூன்று, BC பக்கத்தின் நீளம் நான்கு, AC பக்கத்தின் நீளம் ஐந்து.' },
  'geometry-angle': { title: 'B முனையில் செங்கோணம்', description: 'ABC முக்கோணத்தில் AB, BC ஆகிய பக்கங்கள் B முனையில் சந்திக்கின்றன. அங்கே குறிக்கப்பட்டுள்ள செங்கோணத்தின் அளவு தொண்ணூறு பாகை.' },
  'geometry-hypotenuse': { title: 'கர்ணத்தை அடையாளம் காணுதல்', description: 'செங்கோணத்திற்கு எதிரே உள்ள AC பக்கம் கர்ணம். அதன் நீளம் ஐந்து அலகுகள்.' },
}

const tamilGeometryObjects: Record<string, { label: string; description: string }> = {
  'geo-triangle': { label: 'ABC முக்கோணம்', description: 'B-க்கு மேலே A உள்ளது. B-க்கு வலதுபுறம் C உள்ளது. AB செங்குத்தாகவும் BC கிடைமட்டமாகவும் உள்ளன.' },
  'geo-right-angle': { label: 'B முனையில் செங்கோணம்', description: 'AB, BC ஆகிய பக்கங்கள் B முனையில் தொண்ணூறு பாகைக் கோணத்தில் சந்திக்கின்றன.' },
  'geo-hypotenuse': { label: 'கர்ணம் AC', description: 'AC பக்கம் B முனையில் உள்ள செங்கோணத்திற்கு எதிரே உள்ளது. அதன் நீளம் ஐந்து அலகுகள்.' },
}

function LessonReader({ lesson, language, onLanguage, onReturn }: {
  lesson: Lesson
  language: Language
  onLanguage: (language: Language) => void
  onReturn: () => void
}) {
  const [step, setStep] = useState(0)
  const [activeSegmentId, setActiveSegmentId] = useState('')
  const [question, setQuestion] = useState('')
  const [reply, setReply] = useState<Reply | null>(null)
  const [utterancePlayed, setUtterancePlayed] = useState(false)
  const [recordingError, setRecordingError] = useState(false)
  const [highlight, setHighlight] = useState<string | undefined>()
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const resultRef = useRef<HTMLElement | null>(null)
  const boardRef = useRef<HTMLElement | null>(null)
  const voice = useLessonVoice(language)
  const tamil = language === 'ta'
  const photos = lesson.mediaFrames ?? []
  const savedBoard = lesson.snapshots[step]
  const tamilBoard = tamil && lesson.isDemo && savedBoard ? tamilBoards[savedBoard.id] : undefined
  const snapshot = tamilBoard ? {
    ...savedBoard,
    label: tamilBoard.title,
    objects: savedBoard.objects.map(object => tamilGeometryObjects[object.id]
      ? { ...object, ...tamilGeometryObjects[object.id] } : object),
  } : savedBoard
  const nextSnapshot = lesson.snapshots[step + 1]
  const segments = lesson.segments.filter((segment) => {
    const binding = lesson.bindings.find((item) => item.segmentId === segment.id)
    if (binding) return binding.snapshotId === snapshot?.id
    return snapshot && segment.start >= snapshot.at && (!nextSnapshot || segment.start < nextSnapshot.at)
  })
  const segment = segments.find((item) => item.id === activeSegmentId) ?? segments[0]
  const segmentIndex = segments.indexOf(segment)
  const binding = segment && lesson.bindings.find((item) => item.segmentId === segment.id && item.snapshotId === snapshot?.id)
  const confirmed = binding?.status === 'confirmed'
  const boundObject = confirmed && snapshot?.objects.find((object) => object.id === binding.objectId)
  const selectedId = highlight ?? (boundObject && (!reply || reply.evidence) ? boundObject.id : undefined)
  const selectedObject = snapshot?.objects.find((object) => object.id === selectedId)
  const explanation = segment && (tamil && segment.translationTa ? segment.translationTa : segment.text)
  const explanationLanguage = tamil && segment?.translationTa ? 'ta' : segment?.language
  const suggestions = suggestionsFor(lesson, tamil)
  const boardLabel = (item: BoardSnapshot) => tamil && lesson.isDemo ? tamilBoards[item.id]?.title ?? item.label : item.label
  const answerMissing = reply && !reply.evidence
  const previousUnavailable = answerMissing && step === 0 && previousStep(normalize(reply.text))
  const missingMessage = previousUnavailable
    ? (tamil ? 'இது முதல் பலகைப் பதிவு. இதற்கு முந்தைய பதிவு எதுவும் இல்லை.' : 'You are viewing the first saved board state. There is no earlier step to retrieve.')
    : (tamil ? 'இந்தக் கேள்விக்கான விளக்கம் இப்பாடத்தில் கிடைக்கவில்லை.' : 'No explanation for this question was found in the saved lesson evidence.')
  const responseText = answerMissing ? missingMessage : explanation

  function stopAudio() {
    audioRef.current?.pause()
    voice.stopVoice()
  }

  function resetPlayback() {
    stopAudio()
    setRecordingError(false)
    setUtterancePlayed(false)
    setHighlight(undefined)
  }

  function goToStep(index: number) {
    if (index < 0 || index >= lesson.snapshots.length) return
    resetPlayback()
    setReply(null)
    setActiveSegmentId('')
    setStep(index)
  }

  function selectSegment(next: SpeechSegment) {
    resetPlayback()
    setReply(null)
    setActiveSegmentId(next.id)
  }

  function submitQuestion(rawText: string) {
    const text = rawText.trim().slice(0, 600)
    if (!text) return
    resetPlayback()
    const evidence = askQuestion(lesson, { text, language, snapshotId: snapshot?.id })
    if (evidence) {
      const index = lesson.snapshots.findIndex((item) => item.id === evidence.snapshotId)
      if (index !== -1) setStep(index)
      setActiveSegmentId(evidence.segmentId)
      setHighlight(evidence.objectId)
    }
    setReply({ text, evidence })
    setQuestion('')
    requestAnimationFrame(() => resultRef.current?.focus({ preventScroll: false }))
  }

  function submitForm(event: FormEvent) {
    event.preventDefault()
    submitQuestion(question)
  }

  function changeLanguage(value: Language) {
    resetPlayback()
    onLanguage(value)
    setQuestion('')
    setReply(null)
  }

  function readExplanation() {
    if (!responseText) return
    audioRef.current?.pause()
    setUtterancePlayed(true)
    const spokenLanguage = answerMissing ? language : explanationLanguage
    let target = ''
    if (!answerMissing && boundObject) {
      target = spokenLanguage === 'ta'
        ? ` பலகையில் ${boundObject.label} சுட்டிக்காட்டப்பட்டுள்ளது.`
        : ` The referenced board object is ${boundObject.label}.`
    }
    voice.speak(responseText + target, spokenLanguage)
  }

  function describeBoard() {
    if (!snapshot) return
    audioRef.current?.pause()
    const descriptions = snapshot.objects.map((object) => object.description || object.label)
    const description = tamilBoard?.description || [snapshot.label, ...descriptions].join('. ')
    voice.speak(description, /[\u0b80-\u0bff]/.test(description) ? 'ta' : 'en')
  }

  return (
    <section className="sw-reader" lang={language}>
      <div className="sw-topline">
        <button className="sw-back" type="button" onClick={onReturn}><ArrowLeft size={15} />{tamil ? 'பாட நூலகம்' : 'Lesson library'}</button>
        <LanguageSwitch value={language} onChange={changeLanguage} />
      </div>
      <div className="sw-reader-heading">
        <div className="sw-kicker"><span className="sw-kicker-line" />{demoSubject(lesson, tamil)}</div>
        <h1>{demoTitle(lesson, tamil)}</h1>
        <div className="sw-meta">
          {lesson.isDemo && <span className="sw-demo-pill"><BookOpen size={13} />{tamil ? 'மாதிரிப் பாடம்' : 'Demo lesson'}</span>}
          <span><Layers3 size={15} />{lesson.snapshots.length} {tamil ? 'பலகைப் பதிவுகள்' : 'board states'}</span>
          <span><AudioLines size={15} />{lesson.segments.length} {tamil ? 'விளக்கங்கள்' : 'explanations'}</span>
        </div>
      </div>
      <div className="sw-reader-grid">
        <div className="sw-board-column">
          <section ref={boardRef} tabIndex={-1} className="sw-panel sw-board-panel" aria-label={tamil ? 'சேமிக்கப்பட்ட பலகை' : 'Saved board'}>
            <div className="sw-panel-bar">
              <h2><Monitor size={18} />{tamil ? 'பாடப் பலகை' : 'Lesson board'}</h2>
              {snapshot && <span className="sw-version">{tamil ? 'பதிவு' : 'State'} {step + 1} / {lesson.snapshots.length}</span>}
            </div>
            {snapshot ? <>
              <div className="sw-board-surface"><Board snapshot={snapshot} description={tamilBoard?.description} highlightId={selectedId} onPoint={(_x, _y, id) => setHighlight(id)} /></div>
              <div className="sw-board-footer">
                <div><span className="sw-board-time"><Clock3 size={13} />{formatTime(snapshot.at)}</span><strong>{boardLabel(snapshot)}</strong></div>
                {voice.canSpeak && <button type="button" className="sw-icon-btn" onClick={voice.voiceState === 'speaking' ? voice.stopVoice : describeBoard} aria-label={voice.voiceState === 'speaking' ? (tamil ? 'பேச்சை நிறுத்து' : 'Stop speech') : (tamil ? 'பலகையை விவரி' : 'Read board description')} title={tamil ? 'பலகையை விவரி' : 'Read board description'}>{voice.voiceState === 'speaking' ? <Square size={15} /> : <Volume2 size={17} />}</button>}
              </div>
              {selectedObject && <p className="sw-selected"><Crosshair size={15} /><span>{selectedObject.label}{selectedObject.description && selectedObject.description !== selectedObject.label && ` · ${selectedObject.description}`}</span></p>}
            </> : <p className="sw-panel-message">{tamil ? 'பலகைப் பதிவுகள் இல்லை.' : 'This lesson has no board states.'}</p>}
          </section>
          {lesson.snapshots.length > 0 && <section className="sw-panel sw-timeline" aria-label={tamil ? 'பலகை வரலாறு' : 'Board history'}>
            <div className="sw-panel-bar"><h2><Layers3 size={18} />{tamil ? 'பலகை வரலாறு' : 'Board history'}</h2><div className="sw-step-controls">
              <button type="button" className="sw-icon-btn" aria-label={tamil ? 'முந்தைய பலகைப் பதிவு' : 'Previous board state'} onClick={() => goToStep(step - 1)} disabled={step === 0}><ChevronLeft size={17}/></button>
              <button type="button" className="sw-icon-btn" aria-label={tamil ? 'அடுத்த பலகைப் பதிவு' : 'Next board state'} onClick={() => goToStep(step + 1)} disabled={step === lesson.snapshots.length - 1}><ChevronRight size={17}/></button>
            </div></div>
            <ol className="sw-step-list">
              {lesson.snapshots.map((item, index) => <li key={item.id}><button type="button" className={index === step ? 'sw-step sw-step-active' : 'sw-step'} aria-current={index === step ? 'step' : undefined} onClick={() => goToStep(index)}>
                <span className="sw-step-node" /><span className="sw-step-time">{formatTime(item.at)}</span><span className="sw-step-title">{boardLabel(item)}</span>
              </button></li>)}
            </ol>
          </section>}
          {photos.length > 0 && (
            <section className="sw-panel sw-photos" aria-label={tamil ? 'வகுப்பறைப் படங்கள்' : 'Classroom photos'}>
              <div className="sw-panel-bar">
                <h2><Camera size={18} />{tamil ? 'வகுப்பறைப் படங்கள்' : 'Classroom photos'}</h2>
                <span className="sw-count">{photos.length}</span>
              </div>
              {photos.map((frame, index) => {
                const time = formatTime(frame.at)
                const label = tamil ? `பலகைப் படம் ${index + 1}` : `Board photo ${index + 1}`
                return <details className="sw-photo" key={frame.id}>
                  <summary>{label}<span>{time}</span></summary>
                  <img src={frame.imageUrl} width={frame.width} height={frame.height} loading="lazy"
                    alt={tamil ? `பாட நேரம் ${time} இல் ஆசிரியர் சேமித்த பலகைப் படம்` : `Board photographed by the teacher at lesson time ${time}`}/>
                  {frame.sourceTimeMs !== undefined && <p>
                    {tamil ? 'காணொளி நேரம்' : 'Position in source video'} · {formatTime(frame.sourceTimeMs)}
                  </p>}
                </details>
              })}
            </section>
          )}
        </div>
        <div className="sw-context-column">
          <section className="sw-panel sw-question-panel">
            <div className="sw-question-heading"><span className="sw-ask-icon"><MessageCircle size={20} /></span><h2>{tamil ? 'பாடம் குறித்த கேள்வி' : 'Ask about this lesson'}</h2></div>
            <form className="sw-question-form" onSubmit={submitForm}>
              <textarea rows={2} maxLength={600} value={question} onChange={(event) => setQuestion(event.target.value)} placeholder={voice.voiceState === 'listening'
                ? (tamil ? 'கேட்கிறது… உங்கள் கேள்வியைப் பேசுங்கள்' : 'Listening… ask your question aloud')
                : voice.canListen
                  ? (tamil ? 'உங்கள் கேள்வியைப் பேசுங்கள் அல்லது எழுதுங்கள்…' : 'Ask aloud with Use voice, or type your question…')
                  : (tamil ? 'உங்கள் கேள்வியை எழுதுங்கள்…' : 'Type your question…')} aria-label={tamil ? 'உங்கள் கேள்வி' : 'Your question'} onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  submitQuestion(question)
                }
              }} />
              <div className="sw-form-actions">
                {voice.canListen ? <button type="button" className="sw-mic" aria-describedby="sw-voice-service" aria-pressed={voice.voiceState === 'listening'} onClick={() => {
                  audioRef.current?.pause()
                  if (voice.voiceState === 'listening') voice.stopVoice()
                  else voice.listen((text) => setQuestion(text.slice(0, 600)))
                }}>{voice.voiceState === 'listening' ? <Square size={14} /> : <Mic size={15} />}{voice.voiceState === 'listening' ? (tamil ? 'கேட்கிறது · நிறுத்து' : 'Listening · Stop') : (tamil ? 'குரல் உள்ளீடு' : 'Use voice')}</button> : <span className="sw-type-hint">{tamil ? 'குரல் உள்ளீடு கிடைக்கவில்லை' : 'Voice input unavailable'}</span>}
                <button type="submit" className="sw-submit" disabled={!question.trim()} aria-label={tamil ? 'கேள்வியை அனுப்பு' : 'Submit question'}><ArrowUp size={17} /></button>
              </div>
            </form>
            {voice.canListen && <p className="sw-voice-service" id="sw-voice-service">{tamil ? 'குரல் உள்ளீட்டிற்கு உலாவியின் பேச்சறிதல் சேவை பயன்படும்.' : 'Voice input uses your browser’s speech service.'}</p>}
            {suggestions.length > 0 && <div className="sw-suggestions"><p>{tamil ? 'இந்தக் கேள்விகளை முயலுங்கள்' : 'Try a question'}</p>{suggestions.map((prompt) =>
              <button type="button" key={prompt} onClick={() => submitQuestion(prompt)}>{prompt}<ArrowRight size={14} /></button>)}</div>}
          </section>
          <section ref={resultRef} tabIndex={-1} aria-label={reply ? (tamil ? 'பதிலுக்கான சான்று' : 'Answer evidence') : (tamil ? 'ஆசிரியரின் விளக்கம்' : 'Teacher explanation')} className="sw-panel sw-evidence" aria-live="polite" aria-atomic="false">
            <div className="sw-panel-bar"><h2><Link2 size={18}/>{reply ? (tamil ? 'பதிலுக்கான சான்று' : 'Answer evidence') : (tamil ? 'ஆசிரியரின் விளக்கம்' : 'Teacher explanation')}</h2></div>
            <div className="sw-evidence-inner">
              {reply && <p className="sw-asked"><span>{tamil ? 'உங்கள் கேள்வி' : 'Your question'}</span>{reply.text}</p>}
              {answerMissing ? <div className="sw-not-found"><FileQuestion size={23} /><p>{missingMessage}</p></div> :
                segment ? <>
                  {segments.length > 1 && <div className="sw-segment-nav">
                    <span>{tamil ? 'விளக்கம்' : 'Explanation'} {segmentIndex + 1} / {segments.length}</span>
                    <div className="sw-step-controls">
                      <button type="button" className="sw-icon-btn" aria-label={tamil ? 'முந்தைய விளக்கம்' : 'Previous explanation'} disabled={segmentIndex <= 0} onClick={() => selectSegment(segments[segmentIndex - 1])}><ChevronLeft size={15} /></button>
                      <button type="button" className="sw-icon-btn" aria-label={tamil ? 'அடுத்த விளக்கம்' : 'Next explanation'} disabled={segmentIndex >= segments.length - 1} onClick={() => selectSegment(segments[segmentIndex + 1])}><ChevronRight size={15} /></button>
                    </div>
                  </div>}
                  <span className="sw-evidence-label">{tamil && segment.translationTa ? 'தமிழ் மொழிபெயர்ப்பு' : (tamil ? 'ஆசிரியரின் சொற்கள்' : 'Teacher’s words')}</span>
                  <blockquote lang={explanationLanguage}>“{explanation}”</blockquote>
                  {tamil && segment.translationTa && segment.translationTa !== segment.text && <details className="sw-original"><summary>ஆசிரியரின் அசல் சொற்கள்</summary><p lang={segment.language}>{segment.text}</p></details>}
                  <div className="sw-evidence-meta"><span><Clock3 size={14} />{formatTime(reply?.evidence?.at ?? segment.start)}</span>{binding && <span className="sw-binding-status">{confirmed ? <CheckCircle2 size={14} /> : <FileQuestion size={14} />}{confirmed ? (tamil ? 'உறுதியான இணைப்பு' : 'Confirmed link') : (tamil ? 'இணைப்பு உறுதியாகவில்லை' : 'Unresolved link')}</span>}</div>
                  {boundObject && <button type="button" className="sw-object" onClick={() => {
                    setHighlight(boundObject.id)
                    boardRef.current?.focus()
                  }}><Crosshair size={14} />{tamil ? 'பலகையில் காட்டு' : 'Show on board'} · {boundObject.label}</button>}
                  {segment.audioUrl && <div className="sw-recording"><span>{tamil ? 'ஆசிரியரின் ஒலிப்பதிவு' : 'Original teacher recording'}</span><audio key={segment.id} ref={audioRef} controls preload="none" src={segment.audioUrl} onPlay={voice.stopVoice} onError={() => setRecordingError(true)} aria-label={tamil ? 'ஆசிரியரின் ஒலிப்பதிவு' : 'Original teacher recording'} />{recordingError && <p>{tamil ? 'ஒலிப்பதிவை இயக்க முடியவில்லை.' : 'This recording could not be played.'}</p>}</div>}
                </> : <p className="sw-panel-message">{tamil ? 'இந்தப் பலகைப் பதிவுக்கு விளக்கம் சேமிக்கப்படவில்லை.' : 'No teacher explanation was saved for this board state.'}</p>}
              {responseText && (voice.canSpeak ? <button type="button" className="sw-read" onClick={voice.voiceState === 'speaking' ? voice.stopVoice : readExplanation}>{voice.voiceState === 'speaking' ? <Square size={15} /> : utterancePlayed ? <RotateCcw size={15} /> : <Volume2 size={16} />}{voice.voiceState === 'speaking' ? (tamil ? 'பேச்சை நிறுத்து' : 'Stop reading') : utterancePlayed ? (tamil ? 'மீண்டும் வாசி' : 'Read again') : (tamil ? 'உரக்க வாசி' : 'Read aloud')}</button> : <p className="sw-type-hint">{tamil ? 'குரல் வாசிப்பு இங்கே கிடைக்கவில்லை.' : 'Read-aloud is unavailable in this browser.'}</p>)}
            </div>
          </section>
          {voice.voiceMessage && <p className="sw-feedback" role="status">{voice.voiceMessage}</p>}
        </div>
      </div>
    </section>
  )
}

export default function StudentWorkspace({ lessonId, onSelectLesson, language: sharedLanguage, onLanguageChange }: WorkspaceProps) {
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [localLanguage, setLocalLanguage] = useState<Language>('en')
  const language = sharedLanguage ?? localLanguage
  function setLanguage(value: Language) {
    setLocalLanguage(value)
    onLanguageChange?.(value)
  }
  useEffect(() => {
    let active = true
    setError(false)
    setLoading(true)
    listLessons().then((result) => {
      if (active) setLessons(result.filter((lesson) => lesson.published))
    }).catch(() => { if (active) setError(true) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [retry, lessonId])

  if (loading) return <div className="sw-empty sw-loading" role="status"><LoaderCircle size={23} />{language === 'ta' ? 'பாடங்கள் ஏற்றப்படுகின்றன…' : 'Loading lessons…'}</div>
  if (error) return <div className="sw-empty" role="alert"><BookOpen size={28} /><h2>{language === 'ta' ? 'பாடங்களை ஏற்ற முடியவில்லை' : 'Could not load the lessons'}</h2><button className="sw-read" type="button" onClick={() => setRetry((value) => value + 1)}><RotateCcw size={15}/>{language === 'ta' ? 'மீண்டும் முயற்சி' : 'Try again'}</button></div>
  if (!lessonId) return <LessonLibrary lessons={lessons} language={language} onLanguage={setLanguage} onSelectLesson={onSelectLesson} />
  const lesson = lessons.find((item) => item.id === lessonId)
  if (!lesson) return <div className="sw-empty"><BookOpen size={28} /><h2>{language === 'ta' ? 'பாடம் கிடைக்கவில்லை' : 'Lesson unavailable'}</h2><p>{language === 'ta' ? 'இந்தப் பாடம் நீக்கப்பட்டிருக்கலாம் அல்லது இன்னும் வெளியிடப்படவில்லை.' : 'This lesson may have been deleted or is awaiting publication.'}</p><button type="button" className="sw-read" onClick={() => onSelectLesson()}><ArrowLeft size={15} />{language === 'ta' ? 'பாட நூலகம்' : 'Return to library'}</button></div>
  return <LessonReader key={lesson.id} lesson={lesson} language={language} onLanguage={setLanguage} onReturn={() => onSelectLesson()} />
}
