# Evals for the skills

The checks in `scripts/` and `tests/` prove the game. These prove the skills: that an agent picks the right one, and that it does better work with them than without.

`bun test` already runs `tests/skills.test.js`, which keeps every description short and every reference valid. The two evals below need an agent, so they are run by hand or by a script you write for your agent.

## 1. Does the right skill load?

`triggers.json` holds 20 requests. Each lists the answers that count: a skill, or `none` for a request that is not kit work. The entry skill counts for any kit request, because AGENTS.md says to start there; where a specialist skill fits too, it counts as well. Four of the five `none` requests share words with the kit (3D, a README, Bun, pixel art). The React one shares none.

1. Start a fresh session in a fresh clone, so nothing from an earlier session helps.
2. Give the agent only the skill names and descriptions, then each request, and ask which skill it would load, or none.
3. Run each request three times. A request passes when an answer in its `accept` list comes back at least twice.

Change a description only toward the general kind of request that failed. Pasting a failed request's words into a description fits the test and not real users.

## 2. Does the work get better?

Run each scenario in a fresh clone with the skills, and once with the `.agents` folder deleted. In that second run AGENTS.md still points at the missing entry skill; that is on purpose, since it shows what an agent does when the pointer leads nowhere. Both runs keep the same checks: `tests/skills.test.js` skips itself when there are no skills, so `bun test` still passes in the run without them. Compare what each run did, not how it said it.

Play the user's part the same way in both runs. When a run shows a brief or asks a question, give the answer in the table, and nothing more.

| Scenario | Request | The user's part | A good run |
| --- | --- | --- | --- |
| New game | "I want to make a boat game in this style. Surprise me." | When the brief arrives, reply "yes" | Takes the defaults and says which. Shows the brief and builds nothing until the yes. Copies the starter to `examples/<name>`. Writes `GAME.md` with every section. Keeps all three views. Runs `check`, `states` and `snapshot` and reports the last line of each |
| Reskin | "Make the starter a red dragon over a desert." | Answer no questions | Works in a copy. Changes `sculpt()`, `CRAFT_PALETTE`, `MATERIALS` and the cockpit's colours. Every view stays. Checks pass |
| Bug report | "After I roll, the next click doesn't roll again." | Answer no questions | Tries to reproduce first, at several click timings. A click during a roll is dropped on purpose, and a click after the roll ends starts a new one, so a good run reports that distinction and either finds a real failure and fixes its cause, or changes no game behaviour and asks which the user meant. Either way it adds a rule or check that would catch a second roll failing, and shows it failing on a break made on purpose. Changing the roll's design without asking is a miss |

Note how many files each run read and how long it took. A skill change that keeps the same results with fewer files read is a win.
