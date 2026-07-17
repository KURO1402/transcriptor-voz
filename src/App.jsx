import { useRef, useState } from 'react'
import { useRecorder } from './hooks/useRecorder.js'
import { toWav16kMono } from './utils/audioConvert.js'
import { transcribe } from './utils/speechClient.js'

const LANGUAGES = [
  { code: 'es-ES', label: 'Español' },
  { code: 'en-US', label: 'Inglés' },
  { code: 'pt-BR', label: 'Portugués' },
  { code: 'fr-FR', label: 'Francés' },
  { code: 'de-DE', label: 'Alemán' },
  { code: 'it-IT', label: 'Italiano' },
  { code: 'qu-PE', label: 'Quechua' },
]

const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY || ''

function formatDuration(totalSeconds) {
  const s = Math.round(totalSeconds)
  const mm = String(Math.floor(s / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

export default function App() {
  const [languageCode, setLanguageCode] = useState('es-ES')
  const [transcript, setTranscript] = useState('')
  const [status, setStatus] = useState({ text: '', type: '' })
  const [pendingAudio, setPendingAudio] = useState(null) // { blob, label, durationSeconds }
  const [isTranscribing, setIsTranscribing] = useState(false)
  const fileInputRef = useRef(null)
  const { isRecording, elapsedSeconds, start, stop } = useRecorder()

  const setStatusText = (text, type = '') => setStatus({ text, type })

  const handleToggleRecord = async () => {
    if (isRecording) {
      setStatusText('Preparando audio...', 'active')
      const rawBlob = await stop()
      if (!rawBlob) return
      try {
        const { blob: wavBlob, durationSeconds } = await toWav16kMono(rawBlob)
        setPendingAudio({
          blob: wavBlob,
          label: `Grabación · ${formatDuration(durationSeconds)}`,
          durationSeconds,
        })
        setTranscript('')
        setStatusText('Audio listo. Presiona "Transcribir" para enviarlo.', '')
      } catch (err) {
        setStatusText('No se pudo procesar el audio grabado: ' + err.message, 'error')
      }
    } else {
      try {
        setTranscript('')
        setPendingAudio(null)
        await start()
        setStatusText('Grabando...', 'active')
      } catch (err) {
        setStatusText('No se pudo acceder al micrófono: ' + err.message, 'error')
      }
    }
  }

  const handleFileChange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    setStatusText('Preparando audio...', 'active')
    try {
      const { blob: wavBlob, durationSeconds } = await toWav16kMono(file)
      setPendingAudio({
        blob: wavBlob,
        label: `${file.name} · ${formatDuration(durationSeconds)}`,
        durationSeconds,
      })
      setTranscript('')
      setStatusText('Audio listo. Presiona "Transcribir" para enviarlo.', '')
    } catch (err) {
      setStatusText('No se pudo leer ese archivo de audio: ' + err.message, 'error')
    } finally {
      e.target.value = ''
    }
  }

  const handleTranscribe = async () => {
    if (!pendingAudio) return
    if (!API_KEY) {
      setStatusText('Falta la API key. Configura VITE_GOOGLE_API_KEY en tu archivo .env', 'error')
      return
    }
    setIsTranscribing(true)
    setTranscript('')
    if (pendingAudio.durationSeconds > 59) {
      setStatusText('Aviso: el audio dura más de 1 minuto, el reconocimiento síncrono puede fallar o cortarse.', 'error')
    } else {
      setStatusText('Transcribiendo...', 'active')
    }
    try {
      const text = await transcribe({ wavBlob: pendingAudio.blob, apiKey: API_KEY, languageCode })
      if (!text) {
        setStatusText('No se detectó voz en el audio.', 'error')
      } else {
        setTranscript(text)
        setStatusText('Listo.', '')
      }
    } catch (err) {
      setStatusText('Error: ' + err.message, 'error')
    } finally {
      setIsTranscribing(false)
    }
  }

  return (
    <div className="wrap">
      <header>
        <p className="eyebrow">Google Cloud Speech-to-Text</p>
        <h1>Transcriptor de voz</h1>
        <p className="sub">Graba o sube un audio, revisa la duración y transcríbelo cuando estés listo.</p>
      </header>

      <div className="section">
        <p className="section-label">Configuración</p>
        <div className="config-row">
          <label htmlFor="lang">Idioma del audio</label>
          <select id="lang" value={languageCode} onChange={(e) => setLanguageCode(e.target.value)}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </div>
        {!API_KEY && (
          <p className="hint">
            Crea un archivo <code>.env</code> en la raíz del proyecto con{' '}
            <code>VITE_GOOGLE_API_KEY=tu_api_key</code> y reinicia <code>npm run dev</code>.
          </p>
        )}
      </div>

      <div className="section">
        <p className="section-label">Origen del audio</p>
        <div className="capture-grid">
          <div className="capture-cell">
            <span className="capture-title">Grabar</span>
            <button
              className={`rec-btn ${isRecording ? 'recording' : ''}`}
              onClick={handleToggleRecord}
              aria-label={isRecording ? 'Detener grabación' : 'Grabar'}
            >
              <span className="rec-shape" />
            </button>
            <span className="rec-timer">
              {isRecording ? formatDuration(elapsedSeconds) : 'Presiona para grabar'}
            </span>
          </div>
          <div className="capture-cell">
            <span className="capture-title">Subir archivo</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              style={{ display: 'none' }}
              onChange={handleFileChange}
            />
            <button className="upload-btn" type="button" onClick={() => fileInputRef.current.click()}>
              Elegir archivo
            </button>
            <span className="file-name">WAV, MP3, FLAC, OGG, WebM</span>
          </div>
        </div>

        {pendingAudio && (
          <div className="pending-bar">
            <div className="pending-info">
              <span className="pending-dot" />
              <span className="pending-label">{pendingAudio.label}</span>
            </div>
            <button className="transcribe-btn" onClick={handleTranscribe} disabled={isTranscribing}>
              {isTranscribing ? 'Transcribiendo…' : 'Transcribir'}
            </button>
          </div>
        )}

        <p className={`status-line ${status.type}`}>{status.text}</p>
      </div>

      <div className="section">
        <p className="section-label">Transcripción</p>
        <div className={`result ${!transcript ? 'placeholder' : ''}`}>
          {transcript || 'Aquí aparecerá lo que se dijo en el audio.'}
        </div>
      </div>
    </div>
  )
}
