# Staged rollout and results: design (build order step 5)

The developer asked for this step to be built and published, and will review it later. The choices are the builder's.

## Goal
Publish to 10% of phones, compare how people respond, then widen to everyone or stop.

## Approaches
| Approach | Trade-off | Decision |
|---|---|---|
| The phone hashes its random id with the version | No server state about people; phones can read both layouts | **Chosen** |
| The server picks per request | Hides the other layout; needs a server function and the phone's id on every fetch | Rejected |
| Random on every start | Simplest; people flip between versions | Rejected |

## Rules
- A release is one version for a percentage of phones and one fallback for the rest. A database check keeps the two in step.
- Publishing during a rollout replaces the version on trial. The fallback stays the last version that was on every phone.
- Rolling back, or Stop, puts one version on every phone.
- The first version goes to everyone, because there is nothing to fall back to.
- While a rollout runs, results for its two versions count only from its start, so the older one gets no head start. Outside a rollout, a version shows everything it ever collected.
- A phone whose app can't read the version on trial gets the fallback.
- Publish, widen and roll back take the same lock, so none can overwrite another unseen.
- An event belongs to the version on screen, including a cached one. Built-in layouts aren't counted.

## Known limits
- Events are accepted only for a version phones are getting now, and taps only for a block in it. So a version's results close when it is replaced.
- Someone with the app's public key can still invent device ids and so inflate results or fill the table. Real use would need app attestation or rate limits.
- Phones that can't read the version on trial count towards the fallback, so a trial that needs a newer app compares newer apps with a mix.
- Widening moves phones across, so those can count on both sides.
- Events made offline are lost.
- Results are plain percentages, with no significance test.
