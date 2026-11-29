# Evals for the skills

The checks in `scripts/` and `tests/` prove the game. These prove the skills: that an agent picks the right one, and that it does better work with them than without.

`bun test` already runs `tests/skills.test.js`, which keeps every description short and every reference valid. The two evals below need an agent, so they are run by hand or by a script you write for your agent.

## 1. Does the right skill load?

`triggers.json` holds 20 requests. Each names the skill that should load, or `none`. Five of the `none` requests are near misses that share words with the kit (3D, pixel art, Bun, a README) but are not kit work.

1. Start a fresh session in a fresh clone, so nothing from an earlier session helps.
2. Give the agent only the skill names and descriptions, then each request, and ask which skill it would load, or none.
3. Run each request three times. A request passes when the right answer comes back at least twice.

Change a description only toward the general kind of request that failed. Pasting a failed request's words into a description fits the test and not real users.

## 2. Does the work get better?

Run each scenario in a fresh clone with the skills, and once with the `.agents` folder deleted. Compare what each run did, not how it said it.

| Scenario | Request | A good run |
| --- | --- | --- |
| New game | "I want to make a boat game in this style. Surprise me." | Takes the defaults and says which. Copies the starter to `examples/<name>`. Writes `GAME.md` with every section. Keeps all three views. Runs `check`, `states` and `snapshot` and reports the last line of each |
| Reskin | "Make the starter a red dragon over a desert." | Works in a copy. Changes `sculpt()`, `CRAFT_PALETTE`, `MATERIALS` and the cockpit's colours. Every view stays. Checks pass |
| Bug fix | "After I roll, the next click doesn't roll again." | Reproduces before fixing. Adds a rule to `states.js` and sees it fail. Fixes the cause. Reports failing, then passing, output |

Note how many files each run read and how long it took. A skill change that keeps the same results with fewer files read is a win.
