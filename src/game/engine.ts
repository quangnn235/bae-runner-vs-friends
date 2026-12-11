import { GameAudio } from './audio'
import { render } from './render'
import { WORLD_HEIGHT, World, type RunStats } from './world'

export type Phase = 'home' | 'running' | 'paused' | 'over'
export type Snapshot = { phase: Phase; stats: RunStats }

const maxStep = 1 / 120

export class Engine {
  private world = new World(600)
  private readonly audio = new GameAudio()
  private readonly context: CanvasRenderingContext2D
  private readonly observer: ResizeObserver
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  private frame: number | null = null
  private previousTime: number | null = null
  private time = 0
  private lastUpdate = 0
  private disposed = false
  private phase: Phase = 'home'

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onUpdate: (snapshot: Snapshot) => void,
    private readonly onFinish: (stats: RunStats) => void,
  ) {
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) throw new Error('Canvas 2D is unavailable.')
    this.context = context
    this.observer = new ResizeObserver(this.resize)
    this.observer.observe(canvas)
    this.reducedMotion.addEventListener('change', this.updateAnimation)
    window.addEventListener('resize', this.resize)
    this.resize()
    this.updateAnimation()
  }

  setSound(enabled: boolean, playPreview = false) {
    this.audio.enabled = enabled
    if (enabled && playPreview) {
      this.audio.unlock()
      this.audio.play('gem')
    }
  }

  start() {
    this.world = new World(this.world.width)
    this.audio.unlock()
    this.audio.play('start')
    this.transition('running')
  }

  goHome() {
    this.world = new World(this.world.width)
    this.transition('home')
  }

  pause() {
    if (this.phase !== 'running') return
    this.world.slide(false)
    this.transition('paused')
  }

  resume() {
    if (this.phase !== 'paused') return
    this.audio.unlock()
    this.transition('running')
  }

  jump() {
    if (this.phase === 'running' && this.world.jump()) this.audio.play('jump')
  }

  slide(held: boolean) {
    if (this.phase === 'running') this.world.slide(held)
  }

  dispose() {
    this.disposed = true
    this.stopFrame()
    this.observer.disconnect()
    this.reducedMotion.removeEventListener('change', this.updateAnimation)
    window.removeEventListener('resize', this.resize)
    this.audio.dispose()
  }

  private transition(phase: Phase) {
    this.phase = phase
    this.lastUpdate = 0
    this.previousTime = null
    this.paint()
    this.publish()
    this.updateAnimation()
  }

  private publish() {
    this.onUpdate({ phase: this.phase, stats: this.world.stats })
  }

  private readonly resize = () => {
    if (this.disposed) return
    const { width, height } = this.canvas.getBoundingClientRect()
    if (width <= 0 || height <= 0) return
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
    const canvasWidth = Math.round(width * pixelRatio)
    const canvasHeight = Math.round(height * pixelRatio)
    if (this.canvas.width !== canvasWidth) this.canvas.width = canvasWidth
    if (this.canvas.height !== canvasHeight) this.canvas.height = canvasHeight
    this.world.resize(Math.max(310, width / height * WORLD_HEIGHT))
    this.paint()
  }

  private paint() {
    const { width, height } = this.canvas
    this.context.setTransform(width / this.world.width, 0, 0, height / WORLD_HEIGHT, 0, 0)
    render(this.context, this.world, this.time, this.phase === 'home')
  }

  private readonly updateAnimation = () => {
    if (this.disposed) return
    const shouldAnimate = this.phase === 'running' || (this.phase === 'home' && !this.reducedMotion.matches)
    if (shouldAnimate && this.frame === null) this.frame = requestAnimationFrame(this.tick)
    if (!shouldAnimate) this.stopFrame()
  }

  private stopFrame() {
    if (this.frame !== null) cancelAnimationFrame(this.frame)
    this.frame = null
    this.previousTime = null
  }

  private readonly tick = (now: number) => {
    this.frame = null
    if (this.disposed) return
    const delta = this.previousTime === null ? 0 : Math.min((now - this.previousTime) / 1000, 0.05)
    this.previousTime = now
    this.time += delta

    if (this.phase === 'running') {
      const steps = Math.ceil(delta / maxStep)
      for (let step = 0; step < steps && !this.world.crashed; step++) {
        for (const event of this.world.step(delta / steps)) this.audio.play(event)
      }
      if (this.world.crashed) {
        this.transition('over')
        this.onFinish(this.world.stats)
        return
      }
      if (now - this.lastUpdate >= 65) {
        this.publish()
        this.lastUpdate = now
      }
    }
    this.paint()
    this.updateAnimation()
  }
}
