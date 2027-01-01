---
name: "Gerard's portfolio"
description: "An editorial introduction, a personal 3D room, and an interactive project deck."
colors:
  paper: "#f4f1e8"
  ink: "#292d25"
  green: "#38523c"
  muted: "#626454"
  line: "#dcdccf"
  project-green: "rgb(104, 143, 120)"
  project-blue: "rgb(111, 145, 166)"
  project-passion: "color-mix(in srgb, #b29170 55%, var(--paper))"
  contact-glow: "#fff6df"
  contact-mid: "#e9e5db"
  contact-ground: "#d7d2c4"
typography:
  display:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontWeight: 400
  body:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "DM Sans, sans-serif"
    fontSize: "12px"
    fontWeight: 400
  skills:
    fontFamily: "Georgia, 'Times New Roman', serif"
    fontSize: "clamp(8px,4.1cqw,12px)"
    lineHeight: 1.3
rounded:
  paper: "3px"
  field: "4px"
  button: "5px"
  action: "6px"
  card: "10px"
  window: "12px"
spacing:
  inline: "8px"
  control: "12px"
  card: "16px"
  reading: "24px"
components:
  button-primary:
    backgroundColor: "{colors.green}"
    textColor: "{colors.paper}"
    rounded: "{rounded.button}"
    padding: "13px 20px"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "#243a2b"
  button-action:
    backgroundColor: "#e8ecdf"
    textColor: "{colors.green}"
    rounded: "{rounded.action}"
    padding: "10px 14px"
    typography: "{typography.label}"
  button-icon:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.green}"
    rounded: "50%"
    size: "44px"
  input-owner-key:
    backgroundColor: "white"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "12px"
  choice-chip:
    backgroundColor: "transparent"
    textColor: "{colors.green}"
    rounded: "{rounded.action}"
    padding: "9px 12px"
    typography: "{typography.label}"
  choice-chip-selected:
    backgroundColor: "{colors.green}"
    textColor: "{colors.paper}"
  project-card:
    backgroundColor: "color-mix(in srgb, rgb(104, 143, 120) 76%, #f4f1e8)"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "clamp(8px,5cqw,16px)"
  project-tab:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "7px 7px 0 0"
    padding: "8px 13px"
    typography: "{typography.label}"
  project-tab-selected:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
  header-navigation:
    textColor: "{colors.ink}"
  contact-card:
    backgroundColor: "#fff9e9"
    textColor: "{colors.ink}"
    rounded: "{rounded.paper}"
    padding: "0"
  leadership-station:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.display}"
---

# Design System: Gerard's portfolio

<!-- impeccable:design-map -->
Name: Gerard's portfolio
Colors: primary: green #38523c; secondary: project-green rgb(104, 143, 120); tertiary: project-passion color-mix(in srgb, #b29170 55%, var(--paper)); neutral: paper #f4f1e8 (+7 more in the sidecar)
Fonts: Instrument Serif (display); DM Sans (body, label); Georgia (skills)
Type sizes: body 15px, label 12px, skills clamp(8px,4.1cqw,12px)
Spacing: inline 8px, control 12px, card 16px, reading 24px
Radius: paper 3px, field 4px, button 5px, action 6px, card 10px, window 12px
North Star: "Gerard’s Desk"
Rules:
- The Shared Foundation Rule. Use src/tokens.css for shared colors and fonts; keep material colors and lighting local to their surface.
- The Reading Hierarchy Rule. Use Instrument Serif for headings, DM Sans for reading and controls, and Georgia italic for project skills.
- The Physical Depth Rule. Shadows explain a physical overlap, lifted object or paper layer; they are not a default frame around prose.
Elevation:
- Floating project at rest: 0 10px 22px #292d2515
- Project window: 0 16px 38px #292d251a, 0 2px 5px #292d2512
- Keep the contact identity band solid green through tilt. Confine the cream paper texture and front lighting to the information area.
- Contact paper: a dedicated .contact-card-shadow layer behind .contact-card-turntable, driven by the leadership sun orbiting above #contact (--contact-sun-x, always-positive overhead --contact-sun-y in 0.50–1.20) with clearer warm-umber contrast (0.42 opacity, 10px blur at ...
- Leadership sign: 8px 20px 38px #29322440
Don't:
- Don’t invent project outcomes, personal imagery, audience counts or live product behavior.
- Don’t replace the personal room with a generic workspace or its object views with generic side panels.
- Don’t add generic emoji decoration, gradient text or decorative badges.
- Don’t apply desktop fixed dimensions to phone reading surfaces.
- Don’t treat panel snippets as a replacement for React behavior, GPU scenes or their accessibility logic.
Do:
- Do preserve the introduction, room and project deck in their established order.
- Do use the existing SVG icon set and local fonts.
- Do preserve keyboard access, focus restoration, touch, reduced motion and fallback reading paths.
- Do keep project colors and physical materials scoped to their own surfaces.
- Do distinguish current implementation from intended standards and known gaps.
Components (13): Buttons, Chips, Navigation, Primary action, Sandbox action, Circular icon control, Owner-key field, Sample choice, Floating project face, Project tabs, Header navigation, Contact paper, Leadership station
Map: src/tokens.css
Map: PRODUCT.md
Map: index.md
Map: src/leadershipSpeechBubble.ts
Map: src/LeadershipGlobe.tsx
Map: src/LeadershipGlobe.css
Map: src/leadershipFlightPath.ts
Map: src/leadershipJourney.ts
Map: src/ProjectsDeck.tsx
Map: src/project-showcase.css
Map: src/FloatingProjectCards.tsx
Map: src/RiverCardContent.tsx
Map: src/ArchitectureGraph.tsx
Map: src/ProjectCardMedia.tsx
Map: src/TechIcons.tsx
Full: .impeccable/design-full.md (read a section when you need its detail)

## Header navigation (2026-12-21)

Header clicks accelerate for the first 12% of the trip, then slow smoothly to rest. Allow 1170ms plus 117ms per viewport, capped at 1885ms. Keep the section rail and automatic alignment on their existing timing. Reduced motion skips the trip and underline animation.

Reveal and retract the 1.5px green underline over 360ms, 9px above the bottom of the 44px button. Clip it horizontally so its thickness stays constant. Activating the user icon retracts the contact capsule immediately and disables the hidden actions until the pointer re-enters or focus returns.

## Mouse pointer

The green dot marks the click position. Its pale rim stays readable over photographs. Keep the trailing ring within 10px of the dot and remove lag under reduced motion. Expand the ring for actions, add short side marks for draggable surfaces and contract it on press. The project reader and room monitor use a project-colored arrow with the same hotspot. Leave text editing, form controls, native dialogs, touch and forced colors to the browser.

## Past experiences (Experience)

Keep the final date and title together. When the Accenture photo cannot sit beside the title, reserve its space above the date. Leave at least 10% of the viewport plus 12px below the description so the section magnet cannot push it past the visibility threshold.

Use normal page scrolling to walk through the roles from Junior Developer to Accenture. Keep the profile and four skill bars pinned beside the tree while the roles move. On narrow or very short screens, stack the profile above the tree. Put dates beside the corresponding dots. Branches guide the eye and carry no reporting or concurrency information. The notebook keeps its newest-first reading order.

Keep the timeline on the right whenever both columns fit. The pinned profile takes 34% of the available width after the gap. Scale its heading, bio, bars and spacing together. On short screens the skills can use two columns within the profile. Stack the timeline below the profile only when the combined width and height leave too little room for readable text and photos.

Use one straight green track. The National Service marker opens a quarter viewport below the previous first dot position, followed by Junior Developer. Place “I'm free” before DSO and “University” before Accenture. Each hollow marker carries a lightweight tag that enters with the dot, follows a short drag and springs back on release. Reduced motion keeps direct manipulation and returns immediately.

Center the final date at the end of the desktop walkthrough. Give taller entries room for ordinary scrolling. Keep the date directly above the title. Place each arrow and print together beneath the description or above the date.

Use the same hard viewport cutoffs at 10% and 90% for the track, text and Polaroids. The track draws linearly to the date midpoint. Each title, employer, description and note enters independently once its space is visible. Allow oversized text to appear on short windows. After the last handwritten stroke, a print pops in when at least half its stationary slot is visible inside the cutoffs and pops out below half. Re-entry repeats the print animation only.

Use linear sizing within readable limits for the role text, gaps and photos. The named role container controls placement, while lettering scales within the space beside the image. Keep the Junior Developer arrow pointing down. Raise the print on wide screens and place the memory above the date when the title needs the full width. Short landscape windows put memories beside the text. Keep 60% of the previous whitespace between roles, measuring rendered text and images separately from the gap. Wrap the DSO note by phrase. Reserve space beside the Accenture title or above it on narrow screens.

Easing the line independently made its tip drift from the dot. A resize observer matches spans to actual date spacing. Keep strokes in SVG coordinates to avoid repeated dashes on stretched links. On timeline reload, disable browser restoration before React mounts and return to the start of the section. Preserve other sections and desk dialogs. The restart marker uses session storage.

Wrap lettering by phrase and sequence the strokes across line breaks. The globe, room board and experience prints share slightly straighter marker lettering. Draw digits 0-9 with the same rounded strokes, varied baseline and timing as the letters. Use intrinsic photo proportions and a narrower frame for portraits. Label borrowed experience photos as placeholders. Fit landscape placeholders inside a 3:2 area so the caption fits on narrow prints without cropping the image.

Size each segment by Gerard’s percentage within its group in `skillGroups`. Show the name and percentage on hover, tap and keyboard focus. Stagger the segments and legend as each bar reaches 75% of the viewport height. Reveal any remaining rows when the profile pins. Reduced motion shows the complete bars, notes and tree immediately.

References include [Brittany Chiang’s experience entries](https://brittanychiang.com/), [Linear’s dated changelog](https://linear.app/changelog) and [VS Code’s source control graph](https://code.visualstudio.com/docs/sourcecontrol/history).

## Room exploration (Experience)

Use a square-edged stack with a green back for the contact card. Size the printed plane and physical face from the same aspect ratio. A slight viewing angle exposes the paper edges. During object focus, collapse the camera tools into the object's navigation label beside the persistent lighting switch. Restore the tools on return and skip the transition for reduced motion.

Mount the monitor, desk card, photo board and open travel book on fixed physical planes. Keep the compact monitor below the photos and the card above its stand. A low central team print anchors two angled photos with quiet, static versions of the globe lettering. Keep both books tactile with cream pages, a dark binding and a clay ribbon. Retain the shared project reader and contact details.

## Leadership photographs (2026-12-29)

Scale pinned prints with the globe, 25% larger than the original layout. Enlarge the inspection view independently by 8% to preserve room for the comment and trail. Let the pin lift and the print flatten before revealing the story. Keep the paper clear of selected labels. On narrow screens align the path, print and globe from left to right on a common center line above the comment. Write the activity title in dark, rounded marker strokes on the warm white lower margin. Keep subtle variation in the baseline and slant, with extra space after a lowercase “e”. Reverse the strokes from their current position during return. Keep the plane's exploration hint separate.

Prevent native image selection on the globe and prints while preserving keyboard focus indicators. Show only supplied photo dates, without hover tooltips. Show one matte, slightly translucent comment with Gerard's portrait, title, photo date, description and local heart count. The comment settles with a small bounce, lifts slightly on hover and responds to a tap. Keep the 320px layout at 208px wide with 12px body text. Grow the comment smoothly to 364px wide with 15.6px body text at 1440px and above, 30% larger than the former desktop maximum. Keep the count beneath the heart in a stationary target at least 44px wide. Place the comment to the right of the brighter, larger print, allowing some globe overlap. Stack it below only when space runs out. Tilt the expanded print and ink together using the project card response on mouse movement. Clicking the print closes it. Reduced motion shows the finished lettering and reaction state immediately. See [editing and verification](docs/leadership-globe.md).

## Leadership wide-window spacing (2026-12-17)

Keep the heading and globe together on spacious desktop windows. Above 1200px, the heading and tagline grow with viewport width, limited by available height rather than the former fixed 72px/30px ceilings. Resting globe framing measures the furthest right tagline word independently of its reveal animation and pulls excess horizontal space toward a 44px silhouette gap (within the requested 50px maximum). Existing trail clearance, vertical fit, inspection framing and narrow layouts remain constraints. When height limits the composition on panoramic windows, smoothly blend toward equal space between the words and globe and between the globe and right window edge (aspect ratios 2.1–2.8). Existing eased typography and globe resizing remain; reduced motion applies immediately. Implementation and scoped evidence: [leadership notes](docs/leadership-globe.md#wide-window-spacing-2026-12-17).


## Project river cards and movement (2026-12-19)

Use only matte cards, with no finish controls. Keep the top-down face flat at rest, with no side water or modeled rim. The resting footprint stays fixed in the physics simulation. The face lifts to 1.2x on hover and eases toward the pointer up to 10 degrees, showing depth on the raised edge. Keep thin, smooth contour waves, sparse falling droplets and alternating strokes behind the wings. Wake energy should spread from each foot, crossing other waves and reflecting softly from floating objects.

Use DM Sans and direct project summaries. Size cards with the river width and available row height. Set each project card height to 9/16 of the 85% preview width so the recording fills the panel without bars. Keep the compact summary on short cards. On cards 75 to 140px tall, double the inset above the category and year and shift the title and summary down by the same amount. Keep the turned title centered. A single hairline draws the demo across 85% of the face in one second. Fade supporting copy in place and stagger the title letters into a 90-degree anticlockwise turn in the 15% left rail. Let the divider retreat first on exit. Use a soft cast shadow under the raised face. Prioritize project names on small screens, followed by compact summaries. Hold keyword strokes for three seconds. Keep dropped objects above their landing surfaces until they slide clear. Reduced motion uses static underlines and immediate state changes.

The [layered zoom reference](https://tympanus.net/codrops/2025/10/29/building-a-layered-zoom-scroll-effect-with-gsap-scrollsmoother-and-scrolltrigger/) informs two relative speeds. Retract the preview, center the title and travel through the nearest middle letter in about 1.04 seconds. Reveal the loaded page through the letter stroke itself. Resume river motion immediately on close and ease the card down over 1.32 seconds. Keep the address centered between project arrows with an inset repository link. Use three macOS window controls and a project-colored cursor. Reverse the same timeline on close, including interruption. Preserve the frozen river position for splashdown to avoid collisions from a forced center drop. [Implementation and evidence](docs/river-card-redesign.md).


### Showcase content and motion

Use Sandbox for interface demonstrations. Do not repeat repository interface screenshots or captions in the standalone Overview. Use the same expanded project reader inside the monitor. Original concept maps and workflow diagrams may explain the project. Preserve classification, year and skills at phone sizes whenever the card has room. Hold the 1.2x lift through dragging. Let the shadow cross the river edge. Resist vertical pulls progressively outside the banks and spring back on release. Preserve sideways wrapping. On release the title follows the upper-left corner back into place as the summary returns. Supporting text rolls off the left edge with the preview. Keep a mouse-dragged card lifted after release until hover ends.


### River entrance and wake timing

Spread cards first. Drop ducks and buoys at randomized positions every 200 ms, keeping each above any supporting surface until it slides clear. Reduced motion goes straight to the settled arrangement. Buoy drops use outward contour rings only. Reserve foot-driven wake disturbances for swimming ducks.


### Continuous case studies (2026-12-20)

Use one standalone scroll surface. Give the name and summary the full available height below the toolbar. Place the full-screen video between the description and How it works. Slide the dividers over 500ms and use a vertical reveal on phones. Follow any architecture diagram with Built with, What I built and the full-width sandbox. Double the bottom padding of Built with on desktop. Fit the same toolbar and scrolling sections within the physical monitor. A missing recording gets an honest notice. Props enter at 20x scale after 680ms, balanced by kind across the camera center and travelling farther outward on their own side. Scale the pitch, Built with heading and technology labels continuously with reader width.


### Video and sandbox

Loop river clips silently while the card is active. Resume on return and show a still from the recording while loading. Both readers start playback at first visibility, pause offscreen and respect a deliberate pause until resumed. Reduced motion requires manual play in the reader and shows a still in the river. Click or tap the video to toggle playback. Center the 70% opaque Play glyph on a translucent circular button when paused. Reveal a rounded 2px timeline without a backing panel on hover or keyboard focus. Keep the rail free of borders and shadows. Use the classification accent for playback and a 30% tint of that accent for the remaining track. Use 50% opacity while viewing and full contrast while dragging or navigating by keyboard. Show only the progressing line, with a 480ms ease-in-out fade in both directions. Sync the fill to each display frame. Inset the rail 12px from both sides and the bottom while keeping a 44px touch target. Keep it visible on touch and preserve the project arrow while seeking.

Reserve one reader height below the toolbar for each section. Center the unlabelled 16:9 player with 6.75px corners and side gutters. Allow 1.3x the previous display size up to 2496 by 1404 within the available reader width and height. Preserve the accessible video name. Keep matte-black wood rails fixed around the sand and screen, with grain running lengthwise. Use loose sand without rake marks or rings. Drain unevenly at the bottom of the showcase, with grains slipping downhill and no liquid splash. Run the reveal alongside loading, retaining the final layer until ready. Reduced motion skips the animation. Reset on project changes and exit. Use the same bottom-triggered sandbox in the monitor.
