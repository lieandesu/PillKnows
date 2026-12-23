import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Camera, ImagePlus, PencilLine, RefreshCcw, ScanLine, ShieldCheck, X, CopyCheck } from 'lucide-react'
import { publicDemo, scanPhoto } from './api'
import { HeroArt, Package } from './Artwork'
import { examples } from './knowledge'
import type { CabinetItem, ScanResult } from './types'
import { MedicineRow, Notice, Title } from './ui'

interface Props {
  quick?: boolean
  onMap: () => void
  onSamples: () => void
  onCompare?: () => void
  retake?: boolean
  recent: CabinetItem[]
  onOpen: (item: CabinetItem) => void
  onScanned: (medicine: ScanResult, photo: File) => void
  onManual: () => void
  onExample: (name: string) => void
}

export function ScanScreen({ quick, onMap, onSamples, onCompare, retake, recent, onOpen, onScanned, onManual, onExample }: Props) {
  const [reader, setReader] = useState('')
  useEffect(() => {
    if (publicDemo) return
    const controller = new AbortController()
    fetch('/api/reader', { signal: controller.signal, cache: 'no-store' })
      .then(response => response.json())
      .then(data => setReader(data.provider))
      .catch(() => {})
    return () => controller.abort()
  }, [])
  const [mode, setMode] = useState<'home' | 'camera' | 'reading'>(retake ? 'camera' : 'home')
  const [review, setReview] = useState<{ label: ScanResult; photo: File }>()
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const video = useRef<HTMLVideoElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const native = useRef<HTMLInputElement>(null)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  useEffect(() => {
    if (mode !== 'camera') return
    let live = true
    let stream: MediaStream | undefined
    function stop() {
      stream?.getTracks().forEach((t) => t.stop())
    }
    const startup = window.setTimeout(() => {
      live = false
      stop()
      setError('Camera startup timed out. Retry, use your device camera, or upload a photo.')
    }, 25000)
    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } },
          audio: false,
        })
        if (!live || !video.current) {
          stop()
          return
        }
        video.current.srcObject = stream
        await video.current.play()
        window.clearTimeout(startup)
        if (live) setReady(true)
      } catch {
        window.clearTimeout(startup)
        stop()
        if (live)
          setError(
            'Live camera unavailable. Allow camera access on HTTPS or localhost, use your device camera, or upload a photo.',
          )
      }
    }
    void start()
    return () => {
      window.clearTimeout(startup)
      live = false
      stop()
    }
  }, [mode, attempt])

  function camera() {
    if (!window.isSecureContext) {
      native.current?.click()
      return
    }
    setReview(undefined)
    setError('')
    setReady(false)
    setMode('camera')
  }
  function cancel() {
    request.current?.abort()
    setMode('home')
    setError('')
  }
  async function read(photo: File) {
    setReview(undefined)
    const controller = new AbortController()
    request.current?.abort()
    request.current = controller
    setError('')
    setMode('reading')
    try {
      const m = await scanPhoto(photo, controller.signal)
      if (controller.signal.aborted) return
      if (!m.product_name && !m.ingredients.some((i) => i.name)) {
        setReview({ label: m, photo })
        setError(
          'We couldn’t read a medicine name. Try a clearer photo of the printed label or enter it yourself.',
        )
        setMode('home')
        return
      }
      onScanned(m, photo)
    } catch (err) {
      if (controller.signal.aborted) return
      setMode('home')
      setError(
        err instanceof Error && err.name === 'TimeoutError'
          ? 'Photo reading took too long. Try again or enter the label yourself.'
          : err instanceof Error
            ? err.message
            : 'Photo reading failed. Try again or enter the label yourself.',
      )
    }
  }
  function capture() {
    const v = video.current
    if (!v?.videoWidth) return
    const canvas = document.createElement('canvas')
    canvas.width = v.videoWidth
    canvas.height = v.videoHeight
    canvas.getContext('2d')?.drawImage(v, 0, 0)
    const stream = v.srcObject
    canvas.toBlob(
      (blob) => {
        if (!v.isConnected || v.srcObject !== stream) return
        if (blob) void read(new File([blob], 'label.jpg', { type: 'image/jpeg' }))
        else setError('Could not capture the image. Try uploading a photo.')
      },
      'image/jpeg',
      0.93,
    )
  }
  function choose(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) void read(file)
  }
  const upload = (
    <button className="secondary" onClick={() => gallery.current?.click()}>
      <ImagePlus />
      Upload photo
    </button>
  )
  const manual = (
    <button className="link" onClick={onManual}>
      <PencilLine size={20} />
      Enter manually
    </button>
  )
  const comparison = (
    <div className="compareActions">
      <button className="secondary" onClick={onSamples}><CopyCheck />Try two sample labels</button>
      {onCompare && <button className="link" onClick={onCompare}>Compare my labels</button>}
    </div>
  )
  const privacy = (
    <p className="fine privacy">
      <ShieldCheck size={18} />
      {publicDemo
        ? 'Your browser reads English labels on this device. Photos stay here.'
        : reader === 'windows'
        ? 'Windows reads English labels on the server computer. Photos stay off Gemini.'
        : 'Photos may go to Google Gemini and be used to improve its services.'}
      {' '}Keep personal details out of the frame.
      {!window.isSecureContext && <strong> This Wi-Fi connection is unencrypted. Use only public packaging or examples.</strong>}
    </p>
  )
  return (
    <>
      <input
        ref={gallery}
        hidden
        type="file"
        aria-label="Choose photo"
        accept="image/*"
        onChange={choose}
      />
      <input
        ref={native}
        hidden
        type="file"
        aria-label="Device camera"
        capture="environment"
        accept="image/*"
        onChange={choose}
      />
      {mode === 'home' ? (
        <>
          {error && (
            <Notice title="Photo not read">
              {error}
              {review && <button className="link" onClick={camera}><Camera/>Retake photo</button>}
              {review && (
                <button className="link" onClick={() => onScanned(review.label, review.photo)}>
                  Review photo and enter details
                </button>
              )}
            </Notice>
          )}
          {quick ? <div className="stack">
            <div className="pair quick">
            <button className="primary" aria-label="Scan with camera" onClick={camera}><Camera />Scan</button>
            {upload}
            </div>
            {comparison}
            {!publicDemo && privacy}
          </div> : <>
          <section className="hero">
            <div className="intro">
              <Title>
                <span>Understand</span>
                <br />
                <span>your <span className="ink">medicine.</span></span>
              </Title>
              <p>Scan a label to learn what’s inside and what each ingredient is commonly used for.</p>
            </div>
            <div className="illustration">
              <HeroArt />
            </div>
            <div className="actions">
              <button className="primary scan" onClick={camera}>
                <Camera />
                Scan medicine
              </button>
              <div className="alternatives">
                {upload}
                {manual}
              </div>
              {comparison}
              {privacy}
            </div>
          </section>
          {recent.length > 0 && (
            <section>
              <h2>Recently scanned</h2>
              <div className="pair">
                {recent.slice(0, 2).map((m) => (
                  <MedicineRow key={m.id} item={m} open={onOpen} />
                ))}
              </div>
            </section>
          )}
          <section className="examples">
            <h2>Try an example label</h2>
            <div className="pair">
              {examples.slice(0, 3).map(({ name, ingredients }, i) => (
                <button className="row" key={name} onClick={() => onExample(name)}>
                  <span className="thumb">
                    <Package kind={i ? 2 : 5} />
                  </span>
                  <span>
                    <b>{name}</b>
                    <small>{ingredients.length > 1 ? 'Cold remedy · 3 ingredients' : 'Paracetamol 500 mg'}</small>
                  </span>
                  <span className="arrow">›</span>
                </button>
              ))}
              <button className="row practice" onClick={() => onExample('unclear')}>
                <span className="thumb"><ScanLine /></span>
                <span><b>Review an unclear label</b><small>Practice finding a missing number</small></span>
                <span className="arrow">›</span>
              </button>
            </div>
            <button className="secondary mapLink" onClick={onMap}>Explore the example map</button>
          </section>
          </>}
        </>
      ) : (
        <section className="stack scanner">
          <div className="between">
            <Title>{mode === 'reading' ? 'Reading your label…' : 'Scan medicine'}</Title>
            <button className="icon" aria-label="Cancel scan" onClick={cancel}>
              <X />
            </button>
          </div>
          {mode === 'reading' ? (
            <>
              <div className="processing">
                <HeroArt />
                <div />
              </div>
              <p role="status">
                Looking for the name, ingredients and strength. You’ll check the text next.
                {publicDemo && ' The first scan downloads the English reader and may take a moment.'}
              </p>
              <button className="secondary" onClick={cancel}>
                Cancel
              </button>
            </>
          ) : (
            <>
              <p>
                Face the printed side of the box, blister pack, bottle or label toward the camera. Keep
                the name and strength in focus.
              </p>
              {error ? (
                <>
                  <Notice title="Camera">{error}</Notice>
                  <button className="primary" onClick={() => native.current?.click()}>
                    <Camera />
                    Use device camera
                  </button>
                  <button
                    className="link"
                    onClick={() => {
                      camera()
                      setAttempt((n) => n + 1)
                    }}
                  >
                    <RefreshCcw />
                    Retry live camera
                  </button>
                </>
              ) : (
                <>
                  <div className="viewfinder">
                    <video ref={video} muted autoPlay playsInline />
                    {!ready && <ScanLine />}
                    <div />
                  </div>
                  <button disabled={!ready} className="primary" onClick={capture}>
                    <Camera />
                    Capture label
                  </button>
                </>
              )}
              <div className="alternatives">
                {upload}
                {manual}
              </div>
              {privacy}
            </>
          )}
        </section>
      )}
    </>
  )
}
