import {
  AudioLines,
  BookOpen,
  ChevronRight,
  GraduationCap,
  Layers3,
  MonitorPlay,
  PencilRuler,
  Play,
  Presentation,
  Shapes,
  Sigma,
} from 'lucide-react'
import { ChalkDiagram, LessonArt } from './Artwork'

interface OverviewProps {
  navigate: (route: string) => void
  tamil: boolean
}

export default function Overview({ navigate, tamil }: OverviewProps) {
  const t = (en: string, ta: string) => (tamil ? ta : en)
  const modes = [
    {
      route: 'teacher',
      Icon: Presentation,
      Art: PencilRuler,
      label: t('FOR EDUCATORS', 'ஆசிரியர்களுக்கு'),
      title: t('Teacher Studio', 'ஆசிரியர் அரங்கு'),
      desc: t(
        'Capture your explanations and link them to the board.',
        'உங்கள் விளக்கங்களைப் பதிவு செய்து பலகையுடன் இணைக்கவும்.',
      ),
      action: t('Open studio', 'அரங்கைத் திற'),
      className: 'teacher-mode',
    },
    {
      route: 'student',
      Icon: GraduationCap,
      Art: BookOpen,
      label: t('FOR LEARNERS', 'மாணவர்களுக்கு'),
      title: t('Student Workspace', 'மாணவர் பணியிடம்'),
      desc: t(
        'Ask questions and revisit the exact moment in a lesson.',
        'கேள்விகள் கேட்டு பாடத்தின் குறிப்பிட்ட தருணத்தை மீண்டும் பாருங்கள்.',
      ),
      action: t('Explore workspace', 'பணியிடத்தைத் திற'),
      className: 'student-mode',
    },
  ]
  return (
    <div className="overview">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="hero-tag">
            <AudioLines size={16} />
            {t('VOICE-TO-VISUAL LEARNING', 'குரல்வழிக் கற்றல்')}
          </div>
          <h1 id="hero-title">
            {t('Hear the Knowledge.', 'அறிவைக் கேளுங்கள்.')}
            <br />
            <em>{t('See the Meaning.', 'பொருளைக் காணுங்கள்.')}</em>
          </h1>
          <p>
            {t(
              'Connect every spoken explanation to the equations and diagrams behind it.',
              'ஆசிரியரின் ஒவ்வொரு விளக்கத்தையும் அதற்குரிய சமன்பாடுகள் மற்றும் வரைபடங்களுடன் இணைக்கவும்.',
            )}
          </p>
          <button className="demo-button" onClick={() => navigate('student/demo-linear')}>
            <Play size={15} fill="currentColor" />
            {t('Try interactive demo', 'மாதிரிப் பாடத்தைத் திற')}
          </button>
        </div>
        <div className="hero-visual">
          <ChalkDiagram />
        </div>
      </section>
      <section aria-labelledby="workspace-title" className="home-section">
        <div className="section-heading">
          <div>
            <h2 id="workspace-title">{t('Your workspaces', 'உங்கள் பணியிடங்கள்')}</h2>
            <p>
              {t(
                'Choose how you’d like to enter the classroom.',
                'வகுப்பறையைப் பயன்படுத்தும் முறையைத் தேர்ந்தெடுக்கவும்.',
              )}
            </p>
          </div>
        </div>
        <div className="mode-grid">
          {modes.map(({ route, Icon, Art, label, title, desc, action, className }) => (
            <button key={route} className={'mode-card ' + className} onClick={() => navigate(route)}>
              <div className="mode-top">
                <span className="mode-icon">
                  <Icon size={24} strokeWidth={1.7} />
                </span>
                <span className="mode-label">{label}</span>
              </div>
              <span className="mode-title">{title}</span>
              <span className="mode-description">{desc}</span>
              <span className="mode-action">
                {action}
                <ChevronRight size={15} />
              </span>
              <Art className="mode-watermark" aria-hidden="true" strokeWidth={0.85} />
            </button>
          ))}
        </div>
      </section>
      <section aria-labelledby="demo-title" className="home-section demo-section">
        <div className="section-heading">
          <div>
            <h2 id="demo-title">{t('Demo lessons', 'மாதிரிப் பாடங்கள்')}</h2>
            <p>
              {t(
                'Explore voice-to-visual binding in a sample lesson.',
                'மாதிரிப் பாடத்தில் குரலையும் படத்தையும் இணைத்துப் பாருங்கள்.',
              )}
            </p>
          </div>
          <button className="section-link" onClick={() => navigate('library')}>
            {t('View library', 'நூலகம்')}
            <ChevronRight size={15} />
          </button>
        </div>
        <div className="home-lessons">
          {[
            {
              id: 'demo-linear',
              title: t('Linear Equations', 'நேரியல் சமன்பாடுகள்'),
              subject: t('Algebra', 'இயற்கணிதம்'),
              steps: 5,
              Icon: Sigma,
            },
            {
              id: 'demo-geometry',
              title: t('Right-Angled Triangles', 'செங்கோண முக்கோணங்கள்'),
              subject: t('Geometry', 'வடிவியல்'),
              steps: 3,
              Icon: Shapes,
            },
          ].map(({ id, title, subject, steps, Icon }, index) => (
            <button className="home-lesson" key={id} onClick={() => navigate('student/' + id)}>
              <div className="lesson-picture">
                <LessonArt geometry={!!index} />
                <span className="picture-tag">
                  <MonitorPlay size={12} />
                  {t('Demo lesson', 'மாதிரிப் பாடம்')}
                </span>
              </div>
              <div className="lesson-summary">
                <span className="subject-caption">
                  <Icon size={14} />
                  {subject}
                </span>
                <strong>{title}</strong>
                <span className="lesson-meta">
                  <Layers3 size={13} />
                  {steps} {t('board states', 'பலகை நிலைகள்')}
                  <span>·</span>
                  {t('English + Tamil', 'ஆங்கிலம் + தமிழ்')}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
