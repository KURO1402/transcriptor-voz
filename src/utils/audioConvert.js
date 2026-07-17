// Decodifica cualquier audio soportado por el navegador y lo convierte
// a WAV PCM16 mono a 16kHz, que es el formato mas confiable para la
// API de Google Speech-to-Text (evita fallos por encoding mal detectado).
export async function toWav16kMono(blob) {
  const arrayBuffer = await blob.arrayBuffer()
  const decodeCtx = new (window.AudioContext || window.webkitAudioContext)()
  let decoded
  try {
    decoded = await decodeCtx.decodeAudioData(arrayBuffer.slice(0))
  } finally {
    decodeCtx.close()
  }

  const targetRate = 16000
  const offlineCtx = new OfflineAudioContext(
    1,
    Math.ceil(decoded.duration * targetRate),
    targetRate
  )

  let monoBuffer = decoded
  if (decoded.numberOfChannels > 1) {
    monoBuffer = offlineCtx.createBuffer(1, decoded.length, decoded.sampleRate)
    const mixed = monoBuffer.getChannelData(0)
    for (let ch = 0; ch < decoded.numberOfChannels; ch++) {
      const chData = decoded.getChannelData(ch)
      for (let i = 0; i < chData.length; i++) {
        mixed[i] = (mixed[i] || 0) + chData[i] / decoded.numberOfChannels
      }
    }
  }

  const source = offlineCtx.createBufferSource()
  source.buffer = monoBuffer
  source.connect(offlineCtx.destination)
  source.start(0)

  const rendered = await offlineCtx.startRendering()
  const samples = rendered.getChannelData(0)
  return {
    blob: encodeWav(samples, targetRate),
    durationSeconds: rendered.duration,
  }
}

function encodeWav(samples, sampleRate) {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, samples.length * 2, true)

  let offset = 44
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  return new Blob([view], { type: 'audio/wav' })
}

export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}
