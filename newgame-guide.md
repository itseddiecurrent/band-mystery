# Band After-party Mystery · Story and developer handoff

**Full spoilers.** This branch follows the [main story](docs/current-storyline.md) and implements the [awake Lili branch planned on main](docs/lili-awake-route-plan.md). There is one campaign with two soda choices and five endings. The [walkthrough](docs/walkthrough.md) stays outside the game. The previous experiment is preserved at [c8c69d3](https://github.com/itseddiecurrent/band-mystery/tree/c8c69d3996bdb835dab87062df770053ab8c4609). Its conversations, alternate suspects and ending archive are separate from this version.

## First run

Use Node 24 and Python 3. From a fresh directory run

```sh
git clone --branch alternate-game https://github.com/itseddiecurrent/band-mystery.git band-story
cd band-story
node --test
python3 -m http.server 8124 --bind 127.0.0.1
```

Open the [local game](http://127.0.0.1:8124/) in Chrome, use the development invitation code in [the browser test](scripts/verify-awake.mjs) and choose 开始游戏. Use 继续游戏 to resume an existing session. Starting over asks before replacing progress. A client-side invitation is a convenience for playtests.

## Story order

1. **Before dawn on September 16.** Locke, the sound engineer, wakes on a sofa upstairs in the house Tony rented for the celebration. He feels dizzy and tries to remember the previous evening.
2. **September 15, backstage.** Willy and Arthur argue about the performance. Miko intervenes. Lili teases Adam about the time the three men spend together. The tension predates the party.
3. **The party.** Lili offers Locke the lychee soda Adam gave her. This is the first player choice. Only taking her can leads to the unloading memory and a choice of whom to speak to.
4. **Later that night.** Miko offers to bring Locke water. His memory fades. The scene returns to the dark upstairs room. Inspect the phone and use the flashlight. No one is standing on the stairs offering a conversation from the future.
5. **Investigation.** A broken glass, a fall and a death are three distinct events. A tie clip establishes contact at the fall. It does not identify the killer. Examine the evidence before accepting anyone’s account.

Locke remains the only viewpoint. Keep the same rented house throughout. The medical history, relationships and the three men’s extortion scheme explain their actions. Preserve each witness’s degree of certainty. In particular, the figure Lili thinks she saw at the window is never identified.

## The five endings

Locke wakes disoriented. The backstage and party memories establish how he got there. At the sofa, the soda decision sets the path. Both paths require inspecting the phone, glass, Arthur and his hand, waking Tony and observing the spare pillow in his memory. Check the tire tracks, both bedrooms and all four objects in Miko’s bag. These are frequent reasons Adam has yet to return. The [walkthrough](docs/walkthrough.md) gives the exact sequence.

### The fridge route

Leave Lili’s soda with her. She is found unconscious by the back door and recovers. Inspect the drink on the sill. Miko is in the cornfield. This route has no timed rescue. Willy’s car hits a wall and the police recover his phone. Listen to Miko at the hospital. Her account of the fall and the later reconstruction serve different purposes.

Read all four reviews covering the drinks and autopsy, Willy’s car, the extortion records and black feather fragments. Accuse Adam. Arthur survived the fall. Adam used Tony’s spare pillow and put the tie clip back in Arthur’s hand. The feather fragments under Arthur’s nails contradict Adam’s account of where he was. His change into casual clothes matters. Continue past the arrest and sunset through Kate and Miko’s private conversation.

### The awake route

Take the can from Lili. **Neither of them drinks it.** Locke later drinks water from Miko. The can is in the mixer case pocket, Lili is standing at the door and Arthur’s nails are clean. The drug analysis links the water, milk and unopened soda. Miko admits instigating the argument and breaking the glass. Her messages were an attempt to be found and taken to hospital after a miscarriage. The account comes from her bedside if she survives and an unsent voice message if she dies.

Two independent decisions determine the epilogue. Talking with Adam about the encore delays him, giving Lili time alone at Willy’s car. Helping Miko coil cables lets Adam and Lili meet there and both abandon their plans. In the former case Willy dies in a mountain crash and his phone is lost. In the latter he survives and is arrested.

| During unloading | Find the device before 240,000 ms | Find it at or after 240,000 ms |
| --- | --- | --- |
| Talk to Adam | 窗边的椅子 · `awake-onlyMiko` · Miko survives | 最后一趟器材 · `awake-bothGone` · both die |
| Help Miko | 一罐新汽水 · `awake-bothLive` · both survive | 追悼会后 · `awake-onlyWilly` · Willy survives |

**Timer boundary.** Follow the blood trail behind the house and return for help. Timing begins after the monologue when movement resumes. Searching and reading clues in the foreground count. Losing focus or hiding the tab pauses accumulation. History navigation is locked during this search. Finding the device at the fireplace freezes the result before the player switches it off. Test both sides of the strict inequality in [game.mjs](src/game.mjs).

**The verdict stays the same in all four endings.** Review the cause of death and toxicology, both microphones, the pillowcase seam and the correct car footage. The stair microphone caught Lili at 00:43 despite her claim that she stayed at the back door. The broken ring and fingerprint under the red cord connect her to the pillow. Accuse Lili. She feared Arthur had seen her, heard him cough after the fall and used the spare pillow. The window witness remains uncertain. The stolen device is a separate investigation.

## Code and saves

- [content.mjs](src/content.mjs) contains dialogue and clues. [game.mjs](src/game.mjs) owns the story. Trace an input from [main.mjs](src/main.mjs) through `dispatch`, the relevant scene transition, then `render`. [evidence_list.mjs](src/evidence_list.mjs) checks accusation prerequisites. [magnifier.mjs](src/magnifier.mjs) validates physical discoveries.
- [house.mjs](src/house.mjs) defines door thresholds in `roomAt`. [tide-map.mjs](src/tide-map.mjs) detects crossings after collision checks. [house-ui.mjs](src/house-ui.mjs) handles walking and pins. The `room-entry` action in [game.mjs](src/game.mjs) checks story progress. Walking into Tony’s room after the hand inspection sets `wakeOnEntry` so dismissing his profile starts the conversation. During the room search, `band-room-entry` and `girls-room-entry` mark the room searched only after their last line. After either conversation the map reopens inside the bedroom. The room action buttons use `roomInteractions` for observations and the existing scene hotspots for collecting evidence. The doorway and bag still need manual inspection. Both routes run `yard-report` followed by `yard-return` before the car search. The broken window first appears when Tony reports it to the group. Return to the yard to trigger the report. Out-of-sequence rooms can show short observations without advancing the case. The rescue timer keeps running on the map. Text controls remain available without WebGL.
- [storyline.mjs](src/storyline.mjs) and [storyline-view.mjs](src/storyline-view.mjs) display explored chapters. Add a corresponding node when extending a route. Update the matching illustration, clue card and thumbnail together. Keep unresolved scenes hidden.
- `sessionStorage` contains `band-mystery.web-session.v1`, associated with the URL’s `session_id`. Stay on the same origin and tab to resume. Check `parseSave`, history and legacy migration before changing IDs. The old experiment’s localStorage book is left untouched and cannot be resumed in this game.

## Editing checklist

Read [AGENTS.md](AGENTS.md), [CONTRIBUTING.md](CONTRIBUTING.md), [the translation brief](docs/translation-brief.md) and [the localization workflow](docs/i18n.md). Preserve Chinese as the source language and keep IDs stable across locales. Map 洛克 to Locke, 托尼 to Tony, 威利 to Willy, 亚瑟 to Arthur, 蛋仔 to Adam, 小柔 to Miko, 小莉 to Lili and 凯特医生 to Dr. Kate. Add English keys in [en.mjs](src/locales/en.mjs), keep the [approved script](docs/english-script.txt) synchronized and use `t()` for UI text and accessibility labels.

Check [illustrations.mjs](src/illustrations.mjs) when moving dialogue lines. Its arrays are zero-based. The first lab shot shows the pillow in the equipment case. The cord close-up belongs to the seam review. Show Miko breaking the glass only when she admits it and the Lili reconstruction only on her confession. Use the [art index](docs/branch-artwork.md) for reference. Do not overlay a standing portrait on a fully illustrated scene.

## Verification

```sh
node --test
node scripts/sync-english-script.mjs --check
git diff --check
```

With the local server running in another terminal, run the browser walkthrough from the repository root.

```sh
tools_dir="$(mktemp -d)"
npm install --prefix "$tools_dir" playwright
"$tools_dir/node_modules/.bin/playwright" install chromium
export NODE_PATH="$tools_dir/node_modules"
GAME_URL=http://127.0.0.1:8124/ node scripts/verify-awake.mjs
```

Expect five endings in Chinese desktop and five in English narrow layout. The driver uses a virtual clock for the missed rescue and checks the map during the fridge route. Set `CHROMIUM` for a custom browser executable or `GAME_INVITE` for a different test code. Manually verify the flashback labels, walking upstairs and back, touch controls, save restoration, history, speaker expressions and photo framing after changing those areas.

To continue development, reproduce the issue with its exact soda choice, conversation, rescue result and locale. Check sibling routes after every change. Keep unrelated analytics work out of commits. Update the standalone walkthrough alongside any change in required evidence or order.
