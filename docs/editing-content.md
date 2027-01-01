# Portfolio editing guide

[Introduction](#1-introduction) · [Room](#2-room) · [Projects](#3-projects) · [Experiences](#4-experiences) · [Leadership](#5-leadership) · [Contact](#6-contact-and-résumé)

**Folders** are relative to the repository root. For files in `public/`, enter the path starting with `assets/` in the code. Keep original images and provenance. Only the four experience folders pick up a new filename automatically.

**Line links** match the 25 December 2026 working tree. In VS Code, press Ctrl+P and enter `src/content.ts:184` to jump to a line. If edits shift the numbers, search for the item name and field. Change quoted values and keep IDs stable. Run `npm.cmd run dev` to preview changes.

**Visible text** includes titles, captions and stories. **Alt text** describes what’s in an image for screen readers. Fill both when available. You can revise the standalone copy without adding photos.

## 1. Introduction

**Image folder** · [`public/assets/`](../public/assets) · Use `gerard-440.jpg` and `gerard-800.jpg` for the two portrait sizes. Keep `gerard.jpg` in sync for the kopi dialog and temporary Junior Developer print.

| What to change | File and lines |
| --- | --- |
| Portrait filenames and alt text | [App.tsx 149–151](../src/App.tsx#L149-L151) |
| Screen-reader greeting | [App.tsx 156](../src/App.tsx#L156) |
| Main heading and invitation to scroll | [App.tsx 141](../src/App.tsx#L141) and [App.tsx 144](../src/App.tsx#L144) |
| Shared role and two halves of the opening sentence | [content.ts 3](../src/content.ts#L3) and [content.ts 5–6](../src/content.ts#L5-L6) |
| Bubble labels, titles and subtitles | Greeting [content.ts 226–228](../src/content.ts#L226-L228) · Drink [content.ts 234–236](../src/content.ts#L234-L236) · Quote [content.ts 242–244](../src/content.ts#L242-L244) |
| Browser description and page title | [index.html 17–18](../index.html#L17-L18) |

## 2. Room

**Travel images** · Open the destination folder, add a photo and edit the matching `photos` list. Each entry has a filename and alt text. Albums have no visible per-photo caption field.

| Image folder | File and line for `src` and `alt` |
| --- | --- |
| [`public/assets/travel/greece/`](../public/assets/travel/greece) | [roomAlbums.ts 5](../src/roomAlbums.ts#L5) |
| [`public/assets/travel/taiwan/`](../public/assets/travel/taiwan) | [roomAlbums.ts 6](../src/roomAlbums.ts#L6) |
| [`public/assets/travel/bali/`](../public/assets/travel/bali) | [roomAlbums.ts 7](../src/roomAlbums.ts#L7) |
| [`public/assets/travel/japan/`](../public/assets/travel/japan) | [roomAlbums.ts 8](../src/roomAlbums.ts#L8) |

For example, in the Greece row replace `photos: []` with the following, using your own filename and description. Leave other albums empty until ready.

```ts
photos: [{ src: 'assets/travel/greece/filename.jpg', alt: 'Describe the photograph here' }]
```

| Other room content | File and lines |
| --- | --- |
| Journal cover and byline | [RoomScene.tsx 271–272](../src/RoomScene.tsx#L271-L272) |
| Journal pages · `title` and `note` on the left, `heading` and `text` on the right | About [content.ts 209](../src/content.ts#L209) · Work [content.ts 210](../src/content.ts#L210) · Softball [content.ts 211](../src/content.ts#L211). Keep essential facts on the right for phones. |
| About dialog heading, biography and skills | [App.tsx 199](../src/App.tsx#L199) and [Experiences.tsx 391](../src/Experiences.tsx#L391) |
| Softball sign and dialog headings, shared story | [RoomScene.tsx 227](../src/RoomScene.tsx#L227) and [App.tsx 200](../src/App.tsx#L200) · Story [Experiences.tsx 395](../src/Experiences.tsx#L395) |
| Kopi story and note | [fun-facts.json 5–6](../fun-facts.json#L5-L6) · Intro bubble [content.ts 234–236](../src/content.ts#L234-L236) |
| Kopi dialog image and accessible label | [`public/assets/`](../public/assets) · `desk-kopi.png` and `gerard.jpg` at [App.tsx 201](../src/App.tsx#L201). The room cup is a 3D model. |
| Album nameplate and empty message | [RoomScene.tsx 346](../src/RoomScene.tsx#L346) and [RoomScene.tsx 353](../src/RoomScene.tsx#L353) |

The monitor uses [Projects](#3-projects), the board uses the first three [Leadership](#5-leadership) entries with images, and the desk card and PDF use [Contact](#6-contact-and-résumé). Check those room views after edits.

## 3. Projects

**Image folder** · [`public/assets/projects/`](../public/assets/projects). Use a new filename for replacement media. The last column lists `image`, `imageAlt` and `imageFocus` in order. A screenshot does not play as a demo or appear in the standalone overview.

**All project rows below are in [src/content.ts](../src/content.ts).** The three lines in the second column are name, category and date. The next three are `summary`, `shortSummary` and skills. The reader and monitor use `summary` under the title. The separate `#desk/projects` dialog uses `description`. Use `<angle brackets>` for emphasis only in the two summaries.

| Project | Name to date | Card copy and skills | Description | Contribution, role and link | Workflow | Image fields |
| --- | --- | --- | --- | --- | --- | --- |
| Project Onion | [80–82](../src/content.ts#L80-L82) | [83–85](../src/content.ts#L83-L85) | [86](../src/content.ts#L86) | [87–89](../src/content.ts#L87-L89) | [90](../src/content.ts#L90) | [91–93](../src/content.ts#L91-L93) |
| Project Veasna | [97–99](../src/content.ts#L97-L99) | [100–102](../src/content.ts#L100-L102) | [103](../src/content.ts#L103) | [104–106](../src/content.ts#L104-L106) | [107](../src/content.ts#L107) | None yet. Add after [107](../src/content.ts#L107) |
| Multimodal RAG | [111–113](../src/content.ts#L111-L113) | [114–116](../src/content.ts#L114-L116) | [117](../src/content.ts#L117) | [118–120](../src/content.ts#L118-L120) | [121](../src/content.ts#L121) | [122–124](../src/content.ts#L122-L124) |
| GeekedIn | [128–130](../src/content.ts#L128-L130) | [131–133](../src/content.ts#L131-L133) | [134](../src/content.ts#L134) | [135–137](../src/content.ts#L135-L137) | [138](../src/content.ts#L138) | [139–141](../src/content.ts#L139-L141) |
| High-Lie-ter | [145–147](../src/content.ts#L145-L147) | [148–150](../src/content.ts#L148-L150) | [151](../src/content.ts#L151) | [152–154](../src/content.ts#L152-L154) | [155](../src/content.ts#L155) | [156–158](../src/content.ts#L156-L158) |
| SAME | [162–164](../src/content.ts#L162-L164) | [165–167](../src/content.ts#L165-L167) | [168](../src/content.ts#L168) | [169–171](../src/content.ts#L169-L171) | [172](../src/content.ts#L172) | [173–175](../src/content.ts#L173-L175) |

- **Section heading and subtitle** · [App.tsx 166–167](../src/App.tsx#L166-L167). Short workflow labels are in [ProjectsDeck.tsx 143–148](../src/ProjectsDeck.tsx#L143-L148) in the same project order.
- **Videos** · Use [full](../src/assets/project-videos/full/) and optional [preview](../src/assets/project-videos/preview/) MP4 files with [these filenames](../README.md#adding-a-project-demo). No content edits are needed.
- **Other visuals** · The fallback dialog uses custom Onion and Veasna artwork at [Experiences.tsx 11–12](../src/Experiences.tsx#L11-L12). Onion’s interactive diagram labels live in [ArchitectureGraph.tsx 23–29](../src/ArchitectureGraph.tsx#L23-L29). The [project evidence](project-showcase-notes.txt) documents the source material.
- **Local demo text** · [src/ProjectSandboxes.tsx](../src/ProjectSandboxes.tsx) · Onion [ProjectSandboxes.tsx 6–35](../src/ProjectSandboxes.tsx#L6-L35), Veasna [ProjectSandboxes.tsx 36–55](../src/ProjectSandboxes.tsx#L36-L55), RAG [ProjectSandboxes.tsx 56–63](../src/ProjectSandboxes.tsx#L56-L63), GeekedIn [ProjectSandboxes.tsx 64–69](../src/ProjectSandboxes.tsx#L64-L69), High-Lie-ter [ProjectSandboxes.tsx 70–73](../src/ProjectSandboxes.tsx#L70-L73) and SAME [ProjectSandboxes.tsx 74–78](../src/ProjectSandboxes.tsx#L74-L78). Keep sample data identifiable.
- **Agent P** · This draft has no image or description slot. Name and type at [FloatingProjectCards.tsx 73](../src/FloatingProjectCards.tsx#L73) and [FloatingProjectCards.tsx 117](../src/FloatingProjectCards.tsx#L117), visible label at [FloatingProjectCards.tsx 1592](../src/FloatingProjectCards.tsx#L1592), accessible wording at [FloatingProjectCards.tsx 1511](../src/FloatingProjectCards.tsx#L1511) and [FloatingProjectCards.tsx 1562](../src/FloatingProjectCards.tsx#L1562).

## 4. Experiences

**Image folders** · Each row below is inside [`src/assets/experiences/`](../src/assets/experiences). Put **one** JPG, JPEG, PNG, WebP or AVIF beside the existing `print.json`. Replace the old photo when changing it. The placeholder label disappears automatically.

**Photo text** · In each `print.json`, line 1 contains both `caption` (on the print) and `alt` (image description). The handwritten memory **beside** the print is a separate `note` in [src/content.ts](../src/content.ts). Split it into short phrases. The last three columns below link to that file.

| Role | Image folder | Caption and alt | Title, place, dates and optional tag | Duties | Memory |
| --- | --- | --- | --- | --- | --- |
| Junior Developer | [`01-scvu-junior/`](../src/assets/experiences/01-scvu-junior) | [print.json 1](../src/assets/experiences/01-scvu-junior/print.json#L1) | [183](../src/content.ts#L183) | [184](../src/content.ts#L184) | [185](../src/content.ts#L185) |
| Senior Developer | [`02-scvu-senior/`](../src/assets/experiences/02-scvu-senior) | [print.json 1](../src/assets/experiences/02-scvu-senior/print.json#L1) | [187](../src/content.ts#L187) | [188](../src/content.ts#L188) | [189](../src/content.ts#L189) |
| DSO | [`03-dso/`](../src/assets/experiences/03-dso) | [print.json 1](../src/assets/experiences/03-dso/print.json#L1) | [191](../src/content.ts#L191) | [192](../src/content.ts#L192) | [193](../src/content.ts#L193) |
| Accenture | [`04-accenture/`](../src/assets/experiences/04-accenture) | [print.json 1](../src/assets/experiences/04-accenture/print.json#L1) | [195](../src/content.ts#L195) | [196](../src/content.ts#L196) | [197](../src/content.ts#L197) |

**Standalone text** · Heading [Experiences.tsx 352](../src/Experiences.tsx#L352), introduction [content.ts 8](../src/content.ts#L8), skills and percentages [content.ts 202–205](../src/content.ts#L202-L205). Keep each group at 100%. The About dialog has its own skills summary at [Experiences.tsx 391](../src/Experiences.tsx#L391). Keep roles oldest first and confirm Junior Developer duties and the Junior/Senior dates before revising them.

## 5. Leadership

**Image folder** · [`public/assets/images/leadership/display/`](../public/assets/images/leadership/display). Keep the supplied originals and provenance in the [source folder](../source-assets/images/leadership). Use `image: 'assets/images/leadership/display/filename.jpg'` and set `aspectRatio` to width divided by height.

**Each line in [src/leadershipGlobeContent.ts](../src/leadershipGlobeContent.ts)** holds one print. Edit `title` for the handwritten caption, `description` for the story and `alt` for the photograph. Add missing fields on the same entry. Only set `takenOn` for a confirmed date in `YYYY-MM-DD` format. Omitting it displays the visitor’s local date.

| Photo or empty slot | File and line |
| --- | --- |
| `649715404.jpg` · A shared moment | [leadershipGlobeContent.ts 24](../src/leadershipGlobeContent.ts#L24) |
| `IMG_1240.jpg` · Together on the field | [leadershipGlobeContent.ts 25](../src/leadershipGlobeContent.ts#L25) |
| `studio session dnd-294.jpg` · Behind the scenes | [leadershipGlobeContent.ts 26](../src/leadershipGlobeContent.ts#L26) |
| National Service | [leadershipGlobeContent.ts 27](../src/leadershipGlobeContent.ts#L27) |
| Temasek Hall · team, practice, off the field | [leadershipGlobeContent.ts 28–30](../src/leadershipGlobeContent.ts#L28-L30) |
| Eunoia JC · team, practice, memory | [leadershipGlobeContent.ts 31–33](../src/leadershipGlobeContent.ts#L31-L33) |
| Catholic High · story, portrait | [leadershipGlobeContent.ts 34–35](../src/leadershipGlobeContent.ts#L34-L35) |

Keep the supplied three photos in `to-sort` until their events are confirmed. Then set `groupId` from [leadershipGlobeContent.ts 15–18](../src/leadershipGlobeContent.ts#L15-L18) and remove provisional `placementId`. The first three entries with images also appear on the room board. See [globe notes](leadership-globe.md).

**Standalone text** · Section heading [LeadershipGlobe.tsx 155](../src/LeadershipGlobe.tsx#L155), tagline [LeadershipGlobe.tsx 159–161](../src/LeadershipGlobe.tsx#L159-L161) and group names [leadershipGlobeContent.ts 15–18](../src/leadershipGlobeContent.ts#L15-L18).

**Separate `#desk/leadership` dialog** · Heading and subtitle [Experiences.tsx 77](../src/Experiences.tsx#L77). Use the same display folder and set `image`, `alt`, `title`, `date`, `place` and `text` for each milestone. School leadership [Experiences.tsx 44](../src/Experiences.tsx#L44), service [Experiences.tsx 45](../src/Experiences.tsx#L45), volunteering [Experiences.tsx 46](../src/Experiences.tsx#L46) and Temasek Hall [Experiences.tsx 47](../src/Experiences.tsx#L47).

## 6. Contact and résumé

**Image folder** · [`public/assets/`](../public/assets) · The card shares `gerard-440.jpg` with the introduction. The same front appears on the desk.

| What to change | File and lines |
| --- | --- |
| Card name, portrait file and alt text | [ContactBusinessCard.tsx 138](../src/ContactBusinessCard.tsx#L138) · Dialog name [Experiences.tsx 101](../src/Experiences.tsx#L101) |
| Shared role | [content.ts 3](../src/content.ts#L3) |
| Heading and two-part invitation | [App.tsx 183](../src/App.tsx#L183) and [content.ts 10–11](../src/content.ts#L10-L11) |
| Card reverse and dialog signoff | [content.ts 13](../src/content.ts#L13) |
| Email, LinkedIn and GitHub, including header links | [content.ts 27–29](../src/content.ts#L27-L29) |
| Footer link wording | [App.tsx 189](../src/App.tsx#L189) |
| Résumé text and images | Replace [`public/resume.pdf`](../public/resume.pdf). Edit the source document for changes inside the PDF. The accessible transcript is extracted automatically at [ResumePaper.tsx 50](../src/ResumePaper.tsx#L50). |

Check the header, card links, PDF in a new tab, download and room transcript. Rebuild before publishing.
