# Band After-party Mystery · Alternate game guide and handoff

**Full spoilers for both campaigns.** This guide describes the playable [alternate-game branch](https://github.com/itseddiecurrent/band-mystery/tree/alternate-game) at game commit `25b6940`. It is for writers, developers and the next agent. Keep it and the [step-by-step Chinese walkthrough](docs/walkthrough.md) outside the game. The walkthrough gives exact choices, photo coordinates and submission order. This guide explains why those choices work.

- [Start here](#start-here)
- [The story and cast](#the-story-and-cast)
- [The 3D investigation](#the-3d-investigation)
- [The staircase case and endings 01–09](#the-staircase-case-and-endings-0109)
- [The recordings and endings 10–22](#the-recordings-and-endings-1022)
- [The original story and its five endings](#the-original-story-and-its-five-endings)
- [Code and save data](#code-and-save-data)
- [Changing the game safely](#changing-the-game-safely)
- [Verification and next steps](#verification-and-next-steps)

## Start here

There are **22 named endings in the 3D investigation** and **five finishes in the original story**. Each campaign has its own rules and save. The opening scenes overlap. If a report says “taking Lili’s soda led to the wrong killer”, first ask which title-screen button the player used.

| Title screen | What starts | How to return |
| --- | --- | --- |
| 开始游戏 | A new 3D campaign. Confirming a reset replaces that campaign’s archive. | 继续调查 reloads the existing book. At an ending use 回到散场 to keep discoveries across runs. |
| 原版故事 | The original illustrated, point-and-click story with the extended Lili branch. | Keep the same tab and session URL. Use 记录 to revisit an earlier conversation. 退出 clears this session. |

For a clean checkout, use a separate directory if an existing workspace has unrelated work. The original development checkout was on an older local branch with uncommitted dashboard changes. The remote branch is the handoff baseline.

```sh
git clone --branch alternate-game https://github.com/itseddiecurrent/band-mystery.git band-mystery-alternate
cd band-mystery-alternate
git status --short --branch
node --test
python3 -m http.server 8124 --bind 127.0.0.1
```

Use Node 24 as in CI. The game runs directly from static files. Open [the local game](http://127.0.0.1:8124/) and use the project invitation code. The browser tests use the development default in [verify-walkthrough.mjs](scripts/verify-walkthrough.mjs). The client-side invitation screen is a playtest convenience. Serve via HTTP so module imports and browser storage work consistently. Keep the same host and port to find a prior save.

**A first ten-minute check.** Choose 开始游戏 and read the opening. Upstairs, leave the folding chair at the landing. Give the car keys to the designated driver in the parking area. In Tony’s room, call the organizer with him. Get a soda from the fridge, run downstairs and confirm 结束调查 twice. Read through 第七个人, then choose 回到散场. The chart should retain the ending. For a contrasting run, follow chapter 15 of the walkthrough. Locke dies and the investigation ends immediately after his final scene.

## The story and cast

Locke mixes sound for a band. After the show, the group takes its equipment to **one house Tony rented for the celebration**. A broken glass, an argument, a fall on the stairs and a gap in Locke’s memory leave everyone with different accounts of the night. A tie clip can explain who was close to Arthur when he fell. It cannot establish who was with him later. That distinction drives the investigation.

Three conflicts cross the party. Arthur, Willy and Adam have a shared extortion history. After their identities were exposed, Arthur and Willy prepared records that put the blame on Adam. Tony has covered expenses and finds his name on payments he never received. Miko has her own reasons to fear Willy, seek help and decide whom she can trust with her medical records. The mixer lets Locke hear conversations early enough to change who gets the evidence and who is in danger.

| Character | Code | Role in the branches |
| --- | --- | --- |
| 洛克 · Locke | L | The only playable viewpoint. Can rescue Arthur, implicate himself in Willy’s death or die while holding the original drive. |
| 托尼 · Tony | T | Band leader and host. His receipts, room and spare pillow matter for different reasons. Can be framed, killed or responsible for Arthur’s death. |
| 小莉 · Lili | I | Drummer. The soda affects her availability. The original awake story, the signature dispute and the recording backup give her different roles. |
| 小柔 · Miko | M | A witness with her own account of the glass and fall. Her safety, medical records and decisions matter independently of the staircase verdict. |
| 威利 · Willy | W | Linked to the tie clip, the car, threats and the extortion records. His presence at the fall alone does not settle the verdict. |
| 亚瑟 · Arthur | R | His fall and subsequent death are separate events. In another sequence he survives and can be responsible for Adam’s death. |
| 蛋仔 · Adam | A | His black feathered performance outfit, later change of clothes and the drive connect his testimony to the missing evidence. |
| 凯特医生 · Dr. Kate | K | Has little screen time early on. The medical recording makes her a possible victim or perpetrator. In another ending she helps Miko leave safely. |

These are the speaker and suspect codes from [tide-engine.mjs](src/tide-engine.mjs). **A recording outcome letter is a separate identifier.** In particular `sendL` sends Lili, while `L` in a suspect list means Locke. Over different runs every member of the cast can die and every member can be a killer. An individual run has a predetermined causal chain once the relevant choices have been made. Guessing a different suspect changes the verdict, never the underlying culprit.

### Creative boundaries

- Keep the band, the rented house and the human motives. The current story has no supernatural rule or invented local legend. Names such as `tide`, `bay` and `echo` survive in code and saves.
- Keep the player in Locke’s perspective. His death ends that timeline. No substitute detective, later clue collection or posthumous solution screen.
- Let players discover contradictions. Keep solution coordinates, route flags, timer thresholds and future titles out of ordinary play. Use 往前 and 继续 for dialogue navigation.
- Preserve uncertainty. For example, Lili saw a curtain move. She thought Arthur might have seen her. Neither the image nor the English text should confirm the identity of the observer.

## The 3D investigation

Walk with WASD, arrow keys or touch controls. Drag to look around. The central staircase connects both floors. From spawn, move forward up the stairs and reverse to descend. The back door leads to the yard and the front leads toward the car. 俯瞰 gives access to locations on the current floor. If WebGL 2 is unavailable, use the location selection fallback. Room inspections use illustrated photographs with invisible hit areas. An off-site interview or a recollection can open from a location without adding another building to the house.

The opening gives Locke **three choices at three distinct timed locations**. Walking, climbing stairs and inspecting the extra rooms do not spend a choice. The displayed clock advances with decisions. There is no four-minute rescue timer here.

| Opening location and internal ID | Alternatives | Consequence worth testing |
| --- | --- | --- |
| 器材箱 · hall | `hold` count gear with Adam / `free` take the drive | Keeping Adam busy can put Willy on the staircase route. |
| 楼梯口 · house | `sit` leave the chair / `space` close the door | The chair allows an early response. It also changes the Willy recording case. |
| 停车场 · lot | `keys` hand over keys / `drive` hang them by the door | Protects against the Adam-route crash or brings Willy into the drive case. Skipping the lot gives neither flag. |
| 客厅调音台 · well | `feed` connect the computer / `mute` pack it | Connecting opens the mixer after choice three. |
| 玉米地 · field | `give` bring Tony the receipt / `keep` retain it | Giving it to him without calling the organizer takes priority over `hold`. |
| 后院台阶 · pier | `listen` follow the wire / `smoke` sit with Lili | Listening and connecting the computer together provide another early response. |
| 托尼的隔间 · inn | `call` phone the organizer / `deck` pack the recorder | The call prevents the Tony staircase route. The recorder can add context to testimony. |

After the third choice, a connected computer offers four tracks. Leaving the mixer through `fade` returns to the party and soda choice. Aligning a track and deciding who receives the evidence branches directly into a recording case. Otherwise the party proceeds to the soda choice.

## The staircase case and endings 01–09

Read `decide()`, `dawn()`, `comparisons()` and `finish()` together. This is their decision order.

1. Set route **T** if `give` and no `call`. Otherwise set **W** if `hold`. Otherwise set **A**.
2. Record a crash only for A without `keys`. This flag survives a later rescue.
3. Taking Lili’s can (`take`) leaves a sealed can to inspect. Getting another (`fridge`) allows an early response if Locke left the chair, or if he chose both `feed` and `listen`. The early scene is at 00:17. The late scene is at 02:08.
4. Only the early scene offers `stairs` or `yard`. Running downstairs changes the route to `safe`. Going outside leaves the original route in force. Investigation then opens at dawn.
5. Collect items, compare pairs in 手记, then submit testimony. A comparison can yield multiple entries. On a rescue route, end the investigation instead of choosing a murderer.

| # | Ending and ID | What determines it |
| --- | --- | --- |
| 01 | 第七个人 · `safe` | Arthur survives and there is no crash. The band splits up. The extra headphones belong to Locke. The full ledger conditions are incomplete. |
| 02 | 少一副耳机 · `half` | Locke reaches Arthur in time, but Willy’s car never returns. Rescuing Arthur cannot undo the earlier decision about the keys. |
| 03 | 黑羽落尽 · `adam` | A with a crash. Adam’s attempt to shift blame onto Willy unravels when the autopsy and black feathers establish contact after the fall. The story continues through the hospital scene. |
| 04 | 没开走的车 · `adam2` | A without a crash. Willy’s car stays put, changing the evidence and testimony. Adam is still responsible for Arthur’s death. |
| 05 | 卡带 · `will` | W. Willy says he stayed upstairs. His recorded demand for the backup and Arthur’s reply expose his physical contact with Arthur. |
| 06 | 收款人 · `tony` | T. Tony learns that the organizer’s payment was put in his name and Arthur expects him to bear the loss. |
| 07 | 原始账本 · `truth` | Complete 03, 05 and 06 in this book. Rescue Arthur without a crash and obtain `file`, `vow` and `echoes`. Arthur turns over the ledger. Miko has already given police the photos. |
| 08 | 纸上的凶手 · `unsolved` | The accusation does not match the staircase culprit. |
| 09 | 证据不足 · `thin` | The suspect matches, but the submitted pair or supporting investigation is incomplete. |

### Why a correct accusation can fail

The two submitted items are only part of the check. The following IDs are useful in a debugger. For click positions see [chapters 03–07](docs/walkthrough.md).

| Route | Submit | Also required in the journal |
| --- | --- | --- |
| A | `feather` + `autopsy` | `fraud`, `tony-pillow`, `carcheck`, `drink-analysis`. With a crash add `danzai-testimony` and `miko-testimony`. Without one add `denial`. |
| W | `print` + `tape` | `time` and `fraud` |
| T | `fiber` + `vow` | `time` |

Useful chains include `key + arthur-phone → fraud`, `wire + jam → echoes`, `port + wire → vow` and, for the rescue, `detail + fraud → file`. On A, compare the hand with the photograph for the feather. Compare the crashed car or intact seat with one of `key`, `fraud` or `jam` for the vehicle check. For the drink comparison use the can or window drink selected by the soda decision and the milk or cup selected by the crash state. On W combine `ring + handB`. On T combine `strip + voice`.

The archive check for 07 specifically requires `adam`. Completing 04 alone cannot satisfy it. There is a separate unlock for 18.

## The recordings and endings 10–22

At the living-room mixer choose 把电脑接到音箱上 (`feed`). Finish all three opening decisions. Choose a track, move the lower waveform against the reference, audition it and press 合轨. The slider accepts 0–56 and alignment must be exact. Each recording reveals a different conflict. Deciding who takes the evidence changes the events that follow.

| Track and offset | Decision | Ending | What happened |
| --- | --- | --- | --- |
| I 袖口 +14 | `sendL` send Lili for the backup | 10 蓝色的休止符 · `bayLEnd` | Willy threatens to release photos. Lili challenges him on the steps. Willy kills Lili. Tony leaves the drummer’s place empty. |
| I 袖口 +14 | `sendW` meet Willy yourself | 11 调音台上的指纹 · `bayWEnd` | Locke reconstructs his own voice from the loop. Willy had already handed him the phone when Locke pushed him. Omit `sit` for this solo outcome. |
| II 演出费 +28 | `sendT` give Lili the microphone | 12 代签 · `bayTEnd` | Lili forged Tony’s signature for Arthur. She kills Tony when he plans to report the receipt. |
| II 演出费 +28 | `sendR` give Arthur the microphone | 13 垫款 · `bayREnd` | Tony discovers the money was divided among three people while he covered expenses. He kills Arthur during the confusion after the fall. |
| III 欠条 +35 | `sendA` give Arthur the drive | 14 没有署名的歌 · `bayAEnd` | Arthur kills Adam during the outage. The recording preserves the request for a credit on the song. Omit `drive` for the solo outcome. |
| III 欠条 +35 | `sendX` keep the original | 15 无人调音 · `bayXEnd` | Adam refuses to take the fall for the others. He attacks Locke. The headphones drop. The final line ends the run and counts toward the archive. |
| IV 病历 +42 | `sendK` send Miko to the hospital | 16 探病时间 · `bayKEnd` | Miko pursues a letter to the old hospital building. She kills Dr. Kate on the stairs and hides the letter. |
| IV 病历 +42 | `sendM` ask Kate to collect Miko | 17 夜班表 · `bayMEnd` | Dr. Kate altered an injury report for Willy. She kills Miko at the back door. The file contains copies because Miko had already mailed herself the original. |

### Evidence, accomplices and failures

For recording cases other than 15, look up the four locations in `baySites()`. Their order assigns suffixes A, B, C and D to the case prefix. For example, in the Willy case collect `bayWA`, `bayWB`, `bayWC` and `bayWD`. Compare A with B, then C with D. Submit **both derived findings** (`bayWFirst` and `bayWSecond` in this example). Select the exact culprit set. The first comparison includes an interview. The four entries can coexist with unrelated clues at the same locations.

| # | Ending and ID | Additional condition |
| --- | --- | --- |
| 19 | 袖口下的两只手 · `jointM` | `sit` + `sendW`. Miko arranged the meeting and played the loop at the door. Accuse Locke and Miko together. |
| 20 | 联名 · `jointW` | `drive` + `sendA`. Willy stood watch while Arthur acted. His rehearsal count identifies him. Accuse Arthur and Willy together. |
| 21 | 残缺的口供 · `short` | In either two-person case accuse exactly one actual culprit. This condition is checked first. |
| 22 | 串音 · `echoFail` | Other incorrect recording submissions, including a wrong suspect set, missing derived findings or failing to establish the second voice. |

For 19 and 20, also investigate 门外的声纹 (`trace`) at the back door. Play the original audio for the witness (`askTape`) to get `hear`. Compare `trace + hear` to obtain `duet`. The journal must contain `duet`. **Still submit First and Second.** Showing the paper instead gives `paper`. Revisit the decision in the chart if necessary.

### 18 · 散场之后 · `chorus`

Complete all eight recording outcomes and return to the mixer using `feed` in the same book. Select 散场之后 before committing to another track. The archive counts unique case letters. Ending 19 can supply W in place of 11, and 20 can supply A in place of 14. Getting both versions of one case still counts once. The fatal X branch is required. Failure endings contribute no fragment.

In this timeline Locke and Lili hear the full recording while there is still time to act. The accounts expose the attempt to leave Adam’s name alone on the list. Kate offers Miko a way out, Tony arranges transport and Miko hands over Willy’s keys. The next day Miko takes the injury report to the police and Locke supplies the recording. The encore ends with the six musicians calling his name. This is a different resolution from 07, which starts with Arthur surviving the fall and depends on three staircase verdicts.

## The original story and its five endings

Choose 原版故事. Locke wakes disoriented. The backstage and party memories establish how he got there. At the sofa, the soda decision sets the path. Both paths require inspecting the phone, glass, Arthur and his hand, waking Tony and observing the spare pillow in his memory. Check the tire tracks, both bedrooms and all four objects in Miko’s bag. These are frequent reasons Adam has yet to return. The [walkthrough appendix](docs/walkthrough.md#附录原版故事) gives the exact sequence.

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

## Code and save data

| Area | Start here | What to follow |
| --- | --- | --- |
| Title and entry | [index.html](index.html), [main.mjs](src/main.mjs) | Invitation, locale, campaign buttons, classic UI and persistence. |
| 3D rules | [tide-engine.mjs](src/tide-engine.mjs) | `start → visit → decide`, optionally `tune → divergence`, then `sites → collect → compare → finish`. Check `fragments` and `chorus` for cross-run logic. |
| 3D presentation | [tide-ui.mjs](src/tide-ui.mjs), [tide.css](src/tide.css), [tide-audio.mjs](src/tide-audio.mjs) | Dialogue, photo frames, waveform, journal, filing, node tree, storage and ending completion. |
| House | [house.mjs](src/house.mjs), [tide-map.mjs](src/tide-map.mjs) | Walkable geometry, floors, landmarks, camera, touch controls and Three.js rendering. Keep the bundled library and its license together. |
| Original story | [game.mjs](src/game.mjs), [main.mjs](src/main.mjs), [magnifier.mjs](src/magnifier.mjs), [style.css](src/style.css) | Trace a UI action through `dispatch`, its scene transition and the resulting render. Check `timingRescue`, `parseSave` and progress validation. |
| Original chart | [storyline.mjs](src/storyline.mjs), [storyline-view.mjs](src/storyline-view.mjs) | Shared and awake nodes, visibility, titles and thumbnails. The 3D chart is built separately from played nodes. |
| Script | [content.mjs](src/content.mjs), [i18n.mjs](src/i18n.mjs), [en.mjs](src/locales/en.mjs) | Classic dialogues, evidence, profiles, 3D text and localized presentation. Shared lines can affect both modes. |
| Artwork | [illustrations.mjs](src/illustrations.mjs), [portrait-cache.mjs](src/portrait-cache.mjs), [art index](docs/branch-artwork.md), [spoiler preview](docs/branch-artwork-preview.jpg) | Per-line cuts, scene choices, evidence images, ending art and serious expressions. |

### What survives a reload

The 3D UI serializes a book to `localStorage` under `band-mystery.echo.1`. Each node stores its parent index and a state snapshot. The book tracks `at`, `line`, `seen`, and when applicable the inspection site, position, track and offset. `push()` reuses a child with the same parent, label, phase and ordered clue list. When adding choices that can produce the same label and clues with different flags, test that one child cannot silently replace the other.

`archive()` includes only end nodes marked completed after the final line. If a hidden ending is missing, check the saved origin, completed labels and current mixer or rescue state before changing the thresholds. Replaying an earlier node keeps sibling routes. Old saves can contain full scripts and old image references. Use `migrateLockeDeath()` as an example of preserving siblings while fixing obsolete states. Test migrations against copies of saves.

The original UI stores the session under `band-mystery.web-session.v1` in `sessionStorage` and associates it with the URL’s `session_id`. The older `band-mystery.opening.v1` key is used for migration. The original history includes past and future progress. Test reloads in the same tab and re-entry after a completed rescue. Switching language must leave the decision, line, timer outcome and collected evidence intact.

## Changing the game safely

Read [AGENTS.md](AGENTS.md), [CONTRIBUTING.md](CONTRIBUTING.md), [the translation brief](docs/translation-brief.md) and [the localization workflow](docs/i18n.md) first. Use the running game, route tests and current walkthrough to resolve conflicts with older planning documents. Some historical notes and the older README describe an earlier stopping point. The two campaigns are playable through their endings.

### Worked example · change a clue or add a fork

1. Reproduce the nearest existing case using its numbered walkthrough. Write down the locale, mode, parent choice, inventory, case ID and expected ending. Test the neighboring outcome too. For example, 11 and 19 share the same track and handoff. The extra chair decision changes the suspect set.
2. Put the consequence in the engine. For the 3D campaign review `visits`, `decide`, `sites`, `collect`, `comparisons` and `finish`. For a recording branch also review `tapes`, `outcomes`, `baySites`, `bayRules`, `bayEnding` and `fragments`. A new track affects the mixer UI, delay table and archive target. For the original campaign update transitions, save validation and the correct chart in tandem.
3. Add the in-world text and clues in both languages. Keep canonical Chinese identifiers, stable keys, filenames, storage and analytics independent of locale. Use `t(source, values)` and named placeholders, including accessible labels. Check the cast table for English names. For approved English script edits update [english-script.txt](docs/english-script.txt), run `node scripts/sync-english-script.mjs` and review the diff. New Chinese lines still require English coverage.
4. Review the actual image for the moment. Inspect [the art index](docs/branch-artwork.md) before commissioning a missing shot. Match the character, clothing, location, evidence state and what Locke knows. If the shot is missing, create a matching one. Keep an unresolved observation ambiguous. A staged flashback can imply a false certainty even if the line is carefully written.
5. For location changes check both the 3D world and photo coordinates. In `house.mjs` negative Z leads toward the garden and the staircase rises 3.2 metres. `destinations(before)` changes the meaning of some IDs after the incident. For example, `field` moves from the cornfield to the back door. In `sites()`, each rectangle is [entry ID, left %, top %, width %, height %] relative to the actual image. Check overlap, zoom and both screen sizes.
6. Extend positive and negative tests. Update [walkthrough-routes.mjs](scripts/walkthrough-routes.mjs) with independent player inputs and expected outcomes. [walkthrough-guide.mjs](scripts/walkthrough-guide.mjs) generates the numbered section. Preserve the hand-written introduction and classic appendix. Update heading boundaries and count assertions deliberately if adding an ending. Update this document too.

To refresh the existing 01–22 section after a coordinate or route change, run from the repository root and inspect the diff.

```sh
node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
import { chapters } from './scripts/walkthrough-guide.mjs';
const path = 'docs/walkthrough.md';
const old = readFileSync(path, 'utf8');
const start = old.indexOf('## 01–09');
const end = old.indexOf('## 附录');
if (start < 0 || end <= start) throw Error('Check walkthrough headings before rewriting');
writeFileSync(path, old.slice(0, start) + chapters().trimEnd() + '\n\n' + old.slice(end));
JS
git diff -- docs/walkthrough.md
```

### Art and presentation checks

The latest art pass added 60 scene and evidence JPGs at 756 × 500 and four serious WebP portraits for Tony, Locke, Lili and Miko. Check sharpness on a large display before reusing these for a tighter crop. The review sheet is a contact sheet. Load the individual files in play.

- `classicCuts` arrays use zero-based dialogue positions. Inserting a line can move every later reveal. Check explicit line metadata and exceptions in `classicArt()`. In the 3D UI `tideArt()` selects by dialogue, journal entry or script key. Check `sceneArt()` for restored states.
- Runtime background references often end in .png but resolve to JPG. Check the special phone image and the portrait WebP mapping before renaming anything. For new formats check the static deployment copy list in [deploy-pages.yml](.github/workflows/deploy-pages.yml).
- A populated illustration or close-up should carry the shot. `canShowActor()` permits centered portraits on appropriate stages. Keep the current background mounted until the next image decodes. Check repeated 继续, 往前, skipping read text and resizing while the dialogue is open.
- Visual regression sequence for Lili: standing at the door → sealed soda in the case → blood trail → hospital or voice message → pillow in the equipment case → cord detail during the seam review → reconstruction during her admission. The glass flashback belongs to Miko’s admission. Never show the cord close-up on the first lab line.
- Compare the intact fogged windshield with its three strokes against the crash and loading scenes. Check the rescue against Arthur’s death scene, Kate’s hospital stairs against Miko’s bedside, and Adam’s performance clothes against his later casual outfit. Check the clue card and chart thumbnail as well as the dialogue.

## Verification and next steps

Run the repository checks from the branch root.

```sh
node --test
node scripts/sync-english-script.mjs --check
git diff --check
```

For browser runs, leave the local server running in the first terminal. In a second terminal at the repository root, use an available Playwright installation or install it in a disposable directory as below. These scripts load Playwright through Node’s CommonJS resolver. No dependency files need to be added to the game.

```sh
tools_dir="$(mktemp -d)"
npm install --prefix "$tools_dir" playwright
"$tools_dir/node_modules/.bin/playwright" install chromium
export NODE_PATH="$tools_dir/node_modules"
export GAME_URL="http://127.0.0.1:8124/"
node scripts/verify-walkthrough.mjs
node scripts/verify-awake.mjs
```

Both scripts accept `GAME_INVITE` and `CHROMIUM` environment overrides. Set the latter only if you need a specific browser executable. The first script also accepts a single locale argument, for example `node scripts/verify-walkthrough.mjs en`. The full run should produce 44 3D completions and 10 classic completions. The classic driver advances the Playwright clock for the missed rescue. The 3D driver uses rendered controls and checks hotspot hit targets. These runs do not establish that every line has the right expression or that every possible order of exploration works.

| Symptom | First thing to check |
| --- | --- |
| Correct name, failed verdict | Confirm current campaign, route, full journal prerequisites, derived pair and any accomplice. |
| Player cannot reach a clue | Check current phase, floor, `destinations()`, the site table and the actual image’s bounding box. |
| Ending appears but unlock is missing | Read to the final title, verify the completed node, then check the specific ending IDs or unique fragments. |
| An old save shows a stale scene | Compare a fresh run with the stored node, then inspect scene selection and any migration. Preserve the original save for reproduction. |
| Translation drift | Run the sync check and [translation tests](tests/i18n.test.mjs). Compare surrounding lines in both languages. |
| Wrong image on one branch | Follow the dialogue ID and line through [illustrations.mjs](src/illustrations.mjs). Check [illustration tests](tests/illustrations.test.mjs) and the image actually loaded by the browser. |

### Handoff checkpoint

The game baseline on this branch passed 90 Node tests in isolation. The development playthrough covered 27 finishes in Chinese desktop and English narrow layouts. The local development workspace also contained unrelated dashboard work. Keep that out of game commits. No merge to main or deployment is implied by this branch.

For the next task, first record the branch and commit, check for local edits and reproduce the report on an untouched save. Start with [tide.test.mjs](tests/tide.test.mjs) for route logic, [house.test.mjs](tests/house.test.mjs) for movement, [awake-route.test.mjs](tests/awake-route.test.mjs) for the original extension and [walkthrough.test.mjs](tests/walkthrough.test.mjs) for guide parity. If no new feature is requested, useful follow-up QA includes reloading an old chart mid-dialogue, changing language mid-investigation, walking each doorway on touch controls and reviewing evidence on ultrawide displays.

Before handing off again, report the exact commit, mode, route numbers, tests run, screenshots reviewed and any outstanding uncertainty. Keep spoilers in repository documentation. Preserve unrelated work and follow the requested target branch for publication.
