import { Camera } from 'lucide-react'
import { useState, type ChangeEvent } from 'react'
import { scanPhoto } from './api'
import type { Medicine } from './types'
import { Notice, Title } from './ui'

interface Props {
  onScanned: (medicine: Medicine, photo: File) => void
  onManual: () => void
  onSample: () => void
}

export function ScanScreen({ onScanned, onManual, onSample }: Props) {
  const [reading, setReading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const photo = input.files?.[0]
    if (!photo) return
    setReading(true)
    setError(null)
    try {
      onScanned(await scanPhoto(photo), photo)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Something went wrong.')
      setReading(false)
      input.value = '' // lets the same photo be chosen again
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Title>Add a medicine from its box</Title>
        <p className="text-xl text-soft">Photograph the side that shows the name and strength.</p>
      </div>

      <BoxGuide />

      <div role="alert">
        {error && (
          <Notice title="The photo was not read">
            {error} You can try again or type the details yourself.
          </Notice>
        )}
      </div>

      <div className="space-y-3">
        <label
          className={`btn w-full text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-carton ${
            reading ? 'cursor-default bg-soft' : 'bg-carton hover:bg-carton-dark'
          }`}
        >
          <Camera aria-hidden className="size-6" strokeWidth={2} />
          <span role="status">{reading ? 'Reading the box…' : 'Take or choose a photo'}</span>
          <input type="file" accept="image/*" className="sr-only" disabled={reading} onChange={handlePhoto} />
        </label>
        <button type="button" className="btn-quiet w-full" disabled={reading} onClick={onManual}>
          Type it in instead
        </button>
      </div>

      <p className="text-soft">
        Your photo is sent to Google Gemini to read the text, and Google may use it to improve its
        products. Keep names, addresses and prescription labels out of the photo.
      </p>

      {import.meta.env.DEV && (
        <button type="button" className="min-h-11 cursor-pointer underline" disabled={reading} onClick={onSample}>
          Developer preview: open sample data
        </button>
      )}
    </div>
  )
}

/** Shows which parts of the box need to be in the photo. */
function BoxGuide() {
  return (
    <svg
      viewBox="0 0 360 232"
      className="w-full"
      role="img"
      aria-label="A medicine box inside a camera frame, with its name and strength facing the camera"
    >
      <path d="M8 44V8h36M316 8h36v36M352 188v36h-36M44 224H8v-36" fill="none" stroke="#1d3fa8" strokeWidth="4" />
      <path d="M72 46h216l24 26H48z" fill="#cfd5e0" />
      <path d="M72 46h216l5 6H67z" fill="#b6bfce" />
      <path d="M48 72h264v118H48z" fill="#fff" />
      <path d="M48 160h264v30H48z" fill="#1d3fa8" />
      <g fontSize="24" fontWeight="600">
        <text x="68" y="112" fill="#161c28">Medicine name</text>
        <text x="68" y="142" fill="#4a5466" fontWeight="400" fontSize="20">Ingredient and strength</text>
      </g>
    </svg>
  )
}
