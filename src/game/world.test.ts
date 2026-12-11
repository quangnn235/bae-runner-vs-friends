import { describe, expect, it } from 'vitest'
import { BONUS_PER_GEM, GROUND, overlaps, World, type Obstacle } from './world'

function advance(world: World, seconds: number) {
  for (let frame = 0; frame < Math.round(seconds * 120); frame++) world.step(1 / 120)
}

function inPath(world: World, obstacle: Omit<Obstacle, 'x'>) {
  world.obstacles.push({ ...obstacle, x: world.runner.x - 1 })
}

describe('endless runner simulation', () => {
  it('uses elapsed time to increase speed and distance score', () => {
    const world = new World(10_000, () => 0)
    advance(world, 5)
    expect(world.elapsed).toBeCloseTo(5)
    expect(world.speed).toBeCloseTo(330)
    expect(world.stats.score).toBe(157)
  })

  it('jumps over a barrier, rejects a second jump in midair, and lands', () => {
    const world = new World(620, () => 0)
    expect(world.jump()).toBe(true)
    advance(world, 0.25)
    expect(world.runner.bottom).toBeLessThan(GROUND - 48)
    expect(world.jump()).toBe(false)
    inPath(world, { type: 'barrier', y: GROUND - 48, width: 37, height: 48 })
    advance(world, 0.52)
    expect(world.crashed).toBe(false)
    expect(world.grounded).toBe(true)
  })

  it.each(['standing', 'sliding'] as const)('resolves a drone encounter while %s', (stance) => {
    const world = new World(620)
    world.slide(stance === 'sliding')
    inPath(world, { type: 'drone', y: GROUND - 61, width: 52, height: 28 })
    const events = world.step(1 / 120)
    expect(events).toEqual(stance === 'standing' ? ['crash'] : [])
    expect(world.crashed).toBe(stance === 'standing')
    world.slide(false)
    expect(world.runner.sliding).toBe(false)
  })

  it('stops scoring and emits the crash event once when hit by spikes', () => {
    const world = new World(620)
    inPath(world, { type: 'spikes', y: GROUND - 28, width: 64, height: 28 })
    expect(world.step(1 / 120)).toEqual(['crash'])
    const result = world.stats
    expect(world.step(1 / 120)).toEqual([])
    expect(world.stats).toEqual(result)
  })

  it('collects a gem once and adds its bonus', () => {
    const world = new World(620)
    world.gems.push({ x: world.runner.x, y: GROUND - 20 })
    expect(world.step(1 / 120)).toEqual(['gem'])
    expect(world.stats).toMatchObject({ gems: 1, score: BONUS_PER_GEM })
    expect(world.gems).toHaveLength(0)
    expect(world.step(1 / 120)).toEqual([])
  })

  it('spawns different hazards and preserves spacing on resize', () => {
    const world = new World(12_000, () => 0.8)
    advance(world, 6)
    expect(world.obstacles.map(({ type }) => type)).toContain('barrier')
    expect(world.obstacles.map(({ type }) => type)).toContain('drone')
    const obstacle = world.obstacles[0]!
    const gap = obstacle.x - world.runner.x
    world.resize(320)
    expect(obstacle.x - world.runner.x).toBeCloseTo(gap)
    expect(world.runner.x).toBe(58)
  })

  it('treats the edges of rectangles as non-colliding', () => {
    const a = { x: 0, y: 0, width: 10, height: 10 }
    expect(overlaps(a, { ...a, x: 10 })).toBe(false)
    expect(overlaps(a, { ...a, x: 9 })).toBe(true)
  })
})
