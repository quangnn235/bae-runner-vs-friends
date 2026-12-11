export const WORLD_HEIGHT = 480
export const GROUND = 375
export const BONUS_PER_GEM = 25

export type ObstacleType = 'barrier' | 'spikes' | 'drone'
export type GameEvent = 'jump' | 'gem' | 'crash'
export type Rect = { x: number; y: number; width: number; height: number }
export type Obstacle = Rect & { type: ObstacleType }
export type Gem = { x: number; y: number }
export type Burst = { x: number; y: number; age: number; color: string }

export type RunStats = { score: number; gems: number; seconds: number }

const obstacles: Record<ObstacleType, { width: number; height: number; bottom: number }> = {
  barrier: { width: 37, height: 48, bottom: GROUND },
  spikes: { width: 64, height: 28, bottom: GROUND },
  drone: { width: 52, height: 28, bottom: GROUND - 33 },
}

const startingSpeed = 300
const maximumSpeed = 640
const jumpVelocity = -640
const gravity = 1700

export function overlaps(a: Rect, b: Rect) {
  return a.x < b.x + b.width && a.x + a.width > b.x &&
    a.y < b.y + b.height && a.y + a.height > b.y
}

export class World {
  readonly obstacles: Obstacle[] = []
  readonly gems: Gem[] = []
  readonly bursts: Burst[] = []
  readonly runner = { x: 110, bottom: GROUND, velocity: 0, sliding: false }
  elapsed = 0
  distance = 0
  scenery = 0
  collected = 0
  crashed = false
  private nextObstacle = 0.45
  private slideHeld = false

  constructor(public width: number, private readonly random = Math.random) {
    this.resize(width)
  }

  resize(width: number) {
    this.width = width
    // Keep the runner and incoming hazards the same distance apart on resize.
    const x = Math.max(58, Math.min(width * 0.17, 152))
    const shift = x - this.runner.x
    this.runner.x = x
    for (const entity of [...this.obstacles, ...this.gems, ...this.bursts]) entity.x += shift
  }

  get speed() {
    return Math.min(maximumSpeed, startingSpeed + this.elapsed * 6)
  }

  get stats(): RunStats {
    return { score: Math.floor(this.distance / 10) + this.collected * BONUS_PER_GEM, gems: this.collected, seconds: this.elapsed }
  }

  get grounded() {
    return this.runner.bottom === GROUND
  }

  get hitbox(): Rect {
    const { x, bottom, sliding } = this.runner
    const height = sliding ? 23 : 47
    return { x: x - 13, y: bottom - height, width: sliding ? 40 : 26, height: height - 2 }
  }

  jump() {
    if (!this.grounded || this.crashed) return false
    this.runner.velocity = jumpVelocity
    this.runner.sliding = false
    this.bursts.push({ x: this.runner.x - 8, y: GROUND - 4, age: 0, color: '#77f8ff' })
    return true
  }

  slide(held: boolean) {
    this.slideHeld = held
    this.runner.sliding = held && this.grounded && this.runner.velocity === 0
  }

  step(delta: number): GameEvent[] {
    const events: GameEvent[] = []
    if (this.crashed || delta <= 0) return events

    this.elapsed += delta
    const speed = this.speed
    const travel = speed * Math.max(0.58, Math.min(1, this.width / 620)) * delta
    this.distance += speed * delta
    this.scenery += travel

    const wasGrounded = this.grounded
    if (!wasGrounded || this.runner.velocity < 0) {
      this.runner.velocity += gravity * delta
      this.runner.bottom = Math.min(GROUND, this.runner.bottom + this.runner.velocity * delta)
      if (this.grounded) {
        this.runner.velocity = 0
        this.runner.sliding = this.slideHeld
        this.bursts.push({ x: this.runner.x, y: GROUND - 3, age: 0, color: '#bc8dff' })
      }
    }

    this.nextObstacle -= delta
    if (this.nextObstacle <= 0) this.spawn()

    const hitbox = this.hitbox
    for (let index = this.obstacles.length - 1; index >= 0; index--) {
      const obstacle = this.obstacles[index]!
      obstacle.x -= travel
      if (obstacle.x + obstacle.width < -20) this.obstacles.splice(index, 1)
      else if (overlaps(hitbox, {
        x: obstacle.x + 4, y: obstacle.y + 4, width: obstacle.width - 8, height: obstacle.height - 4,
      })) this.crashed = true
    }

    for (let index = this.gems.length - 1; index >= 0; index--) {
      const gem = this.gems[index]!
      gem.x -= travel
      if (gem.x < -20) this.gems.splice(index, 1)
      else if (!this.crashed && overlaps(hitbox, { x: gem.x - 9, y: gem.y - 9, width: 18, height: 18 })) {
        this.gems.splice(index, 1)
        this.collected++
        events.push('gem')
        this.bursts.push({ x: gem.x, y: gem.y, age: 0, color: '#6afaff' })
      }
    }

    for (let index = this.bursts.length - 1; index >= 0; index--) {
      const burst = this.bursts[index]!
      burst.age += delta
      if (burst.age >= 0.4) this.bursts.splice(index, 1)
    }

    if (this.crashed) {
      events.push('crash')
      this.bursts.push({ x: this.runner.x, y: this.runner.bottom - 24, age: 0.14, color: '#ff5cb7' })
    }
    return events
  }

  private spawn() {
    const roll = this.random()
    const type = this.elapsed < 3 || roll < 0.43 ? 'barrier' : roll < 0.69 ? 'spikes' : 'drone'
    const { width, height, bottom } = obstacles[type]
    const x = this.width + 24
    this.obstacles.push({ x, y: bottom - height, width, height, type })

    const gemY = type === 'drone' ? GROUND - 17 : GROUND - (type === 'spikes' ? 80 : 92)
    if (this.elapsed < 1 || this.random() > 0.18) {
      this.gems.push({ x: x - 7, y: gemY + (type === 'drone' ? 0 : 14) })
      this.gems.push({ x: x + 19, y: gemY })
      this.gems.push({ x: x + 45, y: gemY + (type === 'drone' ? 0 : 14) })
    }
    this.nextObstacle = Math.max(0.98, 1.77 - this.elapsed / 95) + this.random() * 0.43
  }
}
