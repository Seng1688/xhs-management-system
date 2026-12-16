import { useEffect, useRef, useState } from "react"

export type DictationLanguage = "en-US" | "zh-CN"

type DictationPhase = "idle" | "starting" | "listening" | "stopping"

type SpeechRecognizer = {
  lang: string
  continuous: boolean
  onstart: () => void
  onend: () => void
  onerror: (event: { error: string }) => void
  onresult: (event: {
    resultIndex: number
    results: SpeechRecognitionResultList
  }) => void
  start: () => void
  stop: () => void
  abort: () => void
}

type SpeechBrowser = Window & {
  SpeechRecognition?: new () => SpeechRecognizer
  webkitSpeechRecognition?: new () => SpeechRecognizer
}

const dictationLanguageKey = "xhs-agent-dictation-language"

function loadDictationLanguage(): DictationLanguage {
  if (typeof window === "undefined") return "en-US"

  try {
    return window.localStorage.getItem(dictationLanguageKey) === "zh-CN"
      ? "zh-CN"
      : "en-US"
  } catch {
    return "en-US"
  }
}

const recognitionErrors: Partial<Record<string, string>> = {
  "audio-capture": "No microphone is available.",
  "language-not-supported":
    "This browser can’t transcribe the selected language.",
  network:
    "Can’t reach the speech service. Check your connection and try again.",
  "no-speech": "No speech detected. Try speaking again.",
  "not-allowed": "Allow microphone access in your browser to use dictation.",
  "service-not-allowed": "The browser’s speech service is unavailable.",
}

export function useSpeechDictation(
  onTranscript: (text: string, language: DictationLanguage) => void
) {
  const recognizer = useRef<SpeechRecognizer | null>(null)
  const [language, setLanguage] = useState(loadDictationLanguage)
  const [phase, setPhase] = useState<DictationPhase>("idle")
  const [error, setError] = useState("")

  useEffect(() => {
    return () => {
      const current = recognizer.current
      recognizer.current = null
      current?.abort()
    }
  }, [])

  function start() {
    if (recognizer.current) return
    setError("")

    const browser = window as SpeechBrowser
    const Recognition =
      browser.SpeechRecognition ?? browser.webkitSpeechRecognition
    if (!browser.isSecureContext) {
      setError("Open this page over HTTPS to use dictation.")
      return
    }
    if (!Recognition) {
      setError("Dictation is unavailable in this browser.")
      return
    }

    try {
      const current = new Recognition()
      current.lang = language
      current.continuous = true
      recognizer.current = current

      current.onstart = () => {
        if (recognizer.current === current) setPhase("listening")
      }
      current.onresult = ({ resultIndex, results }) => {
        if (recognizer.current !== current) return
        for (let index = resultIndex; index < results.length; index++) {
          const result = results[index]
          if (!result?.isFinal) continue
          const text = result[0]?.transcript.trim()
          if (text) onTranscript(text, language)
        }
      }
      function finish() {
        recognizer.current = null
        setPhase("idle")
      }
      current.onerror = ({ error: code }) => {
        if (recognizer.current !== current) return
        if (code !== "aborted") {
          setError(recognitionErrors[code] ?? "Dictation stopped. Try again.")
        }
        finish()
      }
      current.onend = () => {
        if (recognizer.current === current) finish()
      }

      setPhase("starting")
      current.start()
    } catch {
      recognizer.current = null
      setPhase("idle")
      setError("Couldn’t start dictation. Check your microphone and try again.")
    }
  }

  function stop() {
    const current = recognizer.current
    if (!current) return
    if (phase === "starting") {
      recognizer.current = null
      setPhase("idle")
      current.abort()
    } else if (phase === "listening") {
      setPhase("stopping")
      current.stop()
    }
  }

  function changeLanguage(value: DictationLanguage) {
    setLanguage(value)
    setError("")
    try {
      window.localStorage.setItem(dictationLanguageKey, value)
    } catch {
      // The selected language still applies when browser storage is unavailable.
    }
  }

  return {
    language,
    changeLanguage,
    phase,
    active: phase !== "idle",
    error,
    start,
    stop,
  }
}
