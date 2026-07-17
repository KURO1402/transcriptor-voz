# Transcriptor de voz

App en React + Vite que graba o recibe un archivo de audio, lo convierte
a WAV 16kHz mono en el navegador, y lo transcribe con Google Cloud
Speech-to-Text. El envío a la API ocurre solo cuando presionas
**Transcribir**, nunca automáticamente.

## Requisitos

- Node.js 18 o superior
- Una API key de Google Cloud con la **Cloud Speech-to-Text API** habilitada

## Instalación

```bash
npm install
cp .env.example .env
```

Abre `.env` y pon tu key:

```
VITE_GOOGLE_API_KEY=tu_api_key_de_google_cloud
```

```bash
npm run dev
```

Abre la URL que muestre la terminal (normalmente `http://localhost:5173`).

## Uso

1. Elige el idioma del audio.
2. Graba con el botón rojo (vuelve a presionarlo para detener), o sube un
   archivo de audio (WAV, MP3, FLAC, OGG o WebM).
3. Cuando el audio esté listo aparece una barra con su duración y el
   botón **Transcribir** — nada se envía hasta que lo presiones.
4. La transcripción aparece debajo.

## Notas

- La API key vive en `.env`, que está en `.gitignore` y nunca se sube
  al repositorio. Vite la inyecta en el bundle del navegador al hacer
  build, así que sigue siendo visible para quien inspeccione el código
  del sitio ya desplegado — para ocultarla de verdad frente a usuarios
  finales, la llamada a la API debería pasar por un backend propio.
- El reconocimiento usado (`speech:recognize`) es síncrono y admite clips
  de hasta ~1 minuto. Para audios más largos habría que migrar a
  `longrunningrecognize` (asíncrono).

## Estructura

```
src/
  App.jsx                componente principal
  hooks/useRecorder.js    grabación de audio con MediaRecorder + cronómetro
  utils/audioConvert.js   conversión a WAV 16kHz mono
  utils/speechClient.js   llamada a la API de Speech-to-Text
  index.css               estilos
.env.example              plantilla de variables de entorno
```

## Build de producción

```bash
npm run build
```

Genera los archivos estáticos en `dist/`.
