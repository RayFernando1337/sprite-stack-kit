// The Worldfight cockpit radar must show every enemy while their missiles fly. A missile leaves
// from the enemy that fired it and, on a small screen, lands on enemy pixels. Found by a review:
// with two enemies side by side, a spark moved off one enemy landed on the other.

import { test, expect } from 'bun:test'
import { createGame } from '../examples/worldfight/src/game.js'
import { RADAR_FOE } from '../examples/worldfight/src/hud.js'

const RED = [RADAR_FOE & 255, (RADAR_FOE >> 8) & 255, (RADAR_FOE >> 16) & 255]
const WHITE = [244, 248, 255] // the radar's missile spark, WHITE in cockpit.js

function count(frame, [r, g, b]) {
  let n = 0
  for (let i = 0; i < frame.bytes.length; i += 4) {
    if (frame.bytes[i] === r && frame.bytes[i + 1] === g && frame.bytes[i + 2] === b) n++
  }
  return n
}

test('enemy missiles show on the cockpit radar, and never hide an enemy', () => {
  // seed 8 at 160 × 90, turning right then left every 131 frames, puts two enemies side by side
  // with a missile on one of them, which is the case the review found
  for (const seed of [7, 8]) {
    const game = createGame({ seed, level: 2, view: 'cockpit' })
    game.resize(160, 90)
    let looked = 0
    let lit = 0
    for (let frame = 0; frame < 1200; frame++) {
      game.setKeys(Math.floor(frame / 131) % 2 === 0 ? 1 : -1, 0, 0)
      game.update(1 / 60)
      const flying = game.fight?.inbound?.filter((missile) => missile.on) ?? []
      if (!flying.length) continue
      const shown = game.render()
      const redWith = count(shown, RED)
      const whiteWith = count(shown, WHITE)
      for (const missile of flying) missile.on = false
      const hidden = game.render()
      const redWithout = count(hidden, RED)
      const whiteWithout = count(hidden, WHITE)
      for (const missile of flying) missile.on = true
      expect(redWith, `seed ${seed}, frame ${frame}: a missile hides ${redWithout - redWith} enemy pixels`).toBe(redWithout)
      // the spark blinks: lit for a tenth of a second, then dark for one
      if ((Math.floor(game.time * 10) & 1) === 0) {
        expect(whiteWith, `seed ${seed}, frame ${frame}: the spark is lit and no missile shows on the radar`).toBeGreaterThan(whiteWithout)
        lit++
      }
      looked++
    }
    expect(looked, `seed ${seed}: no enemy missile flew, so nothing was checked`).toBeGreaterThan(0)
    expect(lit, `seed ${seed}: the spark was never lit, so its showing was not checked`).toBeGreaterThan(0)
  }
})
