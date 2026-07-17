import { blobToBase64 } from './audioConvert.js'

// Llama a Google Cloud Speech-to-Text con un WAV PCM16 16kHz mono.
export async function transcribe({ wavBlob, apiKey, languageCode }) {
  const base64Audio = await blobToBase64(wavBlob)

  const response = await fetch(
    `https://speech.googleapis.com/v1/speech:recognize?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        config: {
          encoding: 'LINEAR16',
          sampleRateHertz: 16000,
          languageCode,
          enableAutomaticPunctuation: true,
        },
        audio: { content: base64Audio },
      }),
    }
  )

  const data = await response.json()

  if (data.error) {
    throw new Error(data.error.message || 'Error en Speech-to-Text')
  }

  const transcript = (data.results || [])
    .map((r) => r.alternatives[0].transcript)
    .join(' ')
    .trim()

  return transcript
}
