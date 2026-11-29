// The Worldfight cockpit radar must show every enemy while their missiles fly. A missile leaves
// from the enemy that fired it and, on a small screen, lands on enemy pixels. Found by a review:
// with two enemies side by side, a spark moved off one enemy landed on the other.

import { test, expect } from 'bun:test'
import { createGame } from '../examples/worldfight/src/game.js'
import { RADAR_FOE } from '../examples/worldfight/src/hud.js'

const RED = [RADAR_FOE & 255, (RADAR_FOE >> 8) & 255, (RADAR_FOE >> 16) & 255]

function redPixels(frame) {
  let count = 0
  for (let i = 0; i < frame.bytes.length; i += 4) {
    if (frame.bytes[i] === RED[0] && frame.bytes[i + 1] === RED[1] && frame.bytes[i + 2] === RED[2]) count++
  }
  return count
}

test('no enemy missile hides an enemy on the cockpit radar', () => {
  // seed 8 at 160 × 90, turning right then left every 131 frames, puts two enemies side by side
  // with a missile on one of them, which is the case the review found
  for (const seed of [7, 8]) {
    const game = createGame({ seed, level: 2, view: 'cockpit' })
    game.resize(160, 90)
    let looked = 0
    for (let frame = 0; frame < 1200; frame++) {
      game.setKeys(Math.floor(frame / 131) % 2 === 0 ? 1 : -1, 0, 0)
      game.update(1 / 60)
      const flying = game.fight?.inbound?.filter((missile) => missile.on) ?? []
      if (!flying.length) continue
      const withMissiles = redPixels(game.render())
      for (const missile of flying) missile.on = false
      const without = redPixels(game.render())
      for (const missile of flying) missile.on = true
      expect(withMissiles, `seed ${seed}, frame ${frame}: a missile hides ${without - withMissiles} enemy pixels`).toBe(without)
      looked++
    }
    expect(looked, `seed ${seed}: no enemy missile flew, so nothing was checked`).toBeGreaterThan(0)
  }
})
