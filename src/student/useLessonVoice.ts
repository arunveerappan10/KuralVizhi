import { useCallback, useEffect, useRef, useState } from 'react'

type Language = 'en' | 'ta'
type VoiceState = 'idle' | 'listening' | 'speaking'

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  abort(): void
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}

export function useLessonVoice(language: Language) {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle')
  const [voiceMessage, setVoiceMessage] = useState('')
  const recognitionRef = useRef<Recognition | null>(null)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const browser = window as SpeechWindow
  const Recognizer = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
  const canSpeak = Boolean(window.speechSynthesis) && typeof SpeechSynthesisUtterance === 'function'
  const tamil = language === 'ta'

  const stopVoice = useCallback(() => {
    const recognition = recognitionRef.current
    recognitionRef.current = null
    if (recognition) {
      recognition.onend = null
      recognition.onerror = null
      recognition.onresult = null
      try { recognition.abort() } catch { /* The speech service may have already stopped. */ }
    }
    if (utteranceRef.current) {
      utteranceRef.current.onend = null
      utteranceRef.current.onerror = null
      utteranceRef.current = null
      window.speechSynthesis.cancel()
    }
    setVoiceState('idle')
  }, [])

  useEffect(() => {
    setVoiceMessage('')
    return stopVoice
  }, [language, stopVoice])

  function listen(onText: (text: string) => void) {
    stopVoice()
    setVoiceMessage('')
    if (!Recognizer) return
    let recognition: Recognition
    try {
      recognition = new Recognizer()
    } catch {
      setVoiceMessage(tamil ? 'மைக்ரோஃபோனைத் திறக்க முடியவில்லை. உங்கள் கேள்வியைத் தட்டச்சு செய்யவும்.' : 'The microphone could not start. Please type your question.')
      return
    }
    recognitionRef.current = recognition
    recognition.lang = tamil ? 'ta-IN' : 'en-IN'
    // Show words in the question field while the student is still speaking.
    recognition.interimResults = true
    recognition.continuous = false
    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return
      const text = Array.from(event.results).map((result) => result[0]?.transcript).filter(Boolean).join(' ')
      if (text) onText(text)
    }
    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return
      recognitionRef.current = null
      setVoiceState('idle')
      if (event.error === 'aborted') return
      setVoiceMessage(event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? (tamil ? 'மைக்ரோஃபோனுக்கு அனுமதி தேவை. உங்கள் கேள்வியைத் தட்டச்சு செய்யலாம்.' : 'Microphone access was denied. You can type your question.')
        : (tamil ? 'குரலைப் பதிவு செய்ய முடியவில்லை. மீண்டும் முயலவும் அல்லது தட்டச்சு செய்யவும்.' : 'Speech input could not finish. Try again or type your question.'))
    }
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return
      recognitionRef.current = null
      setVoiceState('idle')
    }
    try {
      setVoiceState('listening')
      recognition.start()
    } catch {
      stopVoice()
      setVoiceMessage(tamil ? 'மைக்ரோஃபோனைத் திறக்க முடியவில்லை. உங்கள் கேள்வியைத் தட்டச்சு செய்யவும்.' : 'The microphone could not start. Please type your question.')
    }
  }

  function speak(text: string, spokenLanguage: Language = language) {
    stopVoice()
    setVoiceMessage('')
    if (!canSpeak || !text) return
    try {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = spokenLanguage === 'ta' ? 'ta-IN' : 'en-IN'
      const voices = window.speechSynthesis.getVoices()
      const voice = voices.find((item) => item.lang.toLowerCase() === utterance.lang.toLowerCase())
        ?? voices.find((item) => item.lang.toLowerCase().startsWith(spokenLanguage))
      if (voice) utterance.voice = voice
      if (!voice && voices.length && spokenLanguage === 'ta') {
        setVoiceMessage(tamil ? 'இந்தச் சாதனத்தில் தமிழ்க் குரல் கிடைக்கவில்லை. உரையைப் படிக்கலாம்.' : 'This device has no Tamil voice installed. The text is available below.')
        return
      }
      utteranceRef.current = utterance
      const settle = () => {
        if (utteranceRef.current !== utterance) return
        utteranceRef.current = null
        setVoiceState('idle')
      }
      utterance.onend = settle
      utterance.onerror = () => {
        if (utteranceRef.current !== utterance) return
        settle()
        setVoiceMessage(tamil ? 'இந்தச் சாதனத்தில் குரல் ஒலிக்கவில்லை. உரையைப் படிக்கலாம்.' : 'Speech playback is unavailable on this device. You can read the text below.')
      }
      setVoiceState('speaking')
      window.speechSynthesis.speak(utterance)
    } catch {
      stopVoice()
      setVoiceMessage(tamil ? 'குரல் ஒலிக்கவில்லை. உரையைப் படிக்கலாம்.' : 'Speech playback could not start. You can read the text below.')
    }
  }

  return { canListen: Boolean(Recognizer), canSpeak, voiceState, voiceMessage, stopVoice, listen, speak }
}
