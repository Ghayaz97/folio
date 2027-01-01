# Folio Template Prompts

Three self-contained prompts ready to paste directly into Google Gemini on the web to design Folio's three starter templates:

1. **Portfolio** — Nadia Okafor, Architectural Lighting Designer (Bristol & London)
2. **Small Product Landing Page** — Vespera 01 Solid Brass Mechanical Timer by Alder & Gear (Portland, OR)
3. **Link-in-Bio Page** — Forno da Rua, Weekend Sourdough Micro-Bakery (Alfama, Lisbon)

Each prompt is self-contained and includes its own technical constraints, visual direction, copy, and real-world details.

---

## 1. Portfolio — Nadia Okafor (Architectural Lighting Designer)

```text
Design and write a complete, single-file HTML portfolio website for Nadia Okafor, an independent architectural and exhibition lighting designer based in Bristol, UK, working across London, Edinburgh, and Lisbon.

WHO IT'S FOR
Prospective architectural studios, museum curators, hospitality founders, and residential architects looking to commission a lighting designer for physical spaces. The site should read like an architectural monograph that proves technical command (color temperature, illuminance, custom fabrication) alongside atmospheric sensitivity.

VISUAL STYLE
- Colors (use exact hex values via Tailwind arbitrary classes):
  - Page background: #111110 (deep soot)
  - Elevated surface: #1A1917 (warm charcoal)
  - Hairline borders and dividers: #2C2A26 (dark bronze-gray)
  - Primary text: #F2EFE9 (warm chalk)
  - Secondary / muted text: #9C968B (weathered stone)
  - Primary accent: #E5A94C (2700K tungsten amber)
  - Subtle accent tint / highlight surface: #262016 (dim halogen glow)
- Google Fonts:
  - Display headings & project titles: "Cormorant Garamond" (weights 400, 500, 600, plus 400 & 500 italic)
  - Body copy & UI labels: "Plus Jakarta Sans" (weights 400, 500, 600)
  - Technical metadata, indices, Kelvin ratings, and years: "JetBrains Mono" (weights 400, 500)
- Mood:
  - An exhibition catalog for a museum lighting retrospective: dark gallery walls carved by warm pools of 2400K–2700K light, crisp 1px architectural hairlines, zero drop shadows, zero rounded pill cards, sharp square or 2px corners, generous vertical breathing room (96px–144px between major sections on desktop), and tabular monospace spec rows.
- Standout Layout Idea:
  - An editorial architectural index: each project in the Selected Works section is laid out as an asymmetrical two-part plate bounded by 1px #2C2A26 hairlines, pairing an oversized 16:10 photograph with a structured technical spec rail showing a large numbered index (01–04), Kelvin color temperature badge (e.g., 2700K), floor area in m², city, and year. On desktop, alternate the image between left and right columns so the page flows like a printed architectural monograph.

TECHNICAL REQUIREMENTS
- Output a single standalone HTML file (<!DOCTYPE html>) with everything included.
- Load Tailwind CSS from the CDN (<script src="https://cdn.tailwindcss.com"></script>) and load the three Google Fonts via <link> tags in <head>.
- Zero custom JavaScript: no inline <script> blocks, no onclick handlers, no JS libraries, no <form> elements. Use a small <style> block only for font-family helper classes and html { scroll-behavior: smooth; }.
- Every navigation link must jump to a section on the same page using anchor hrefs (#work, #practice, #recognition, #contact, #top).
- Use real, working Unsplash photographs via direct https://images.unsplash.com/photo-... URLs with ?auto=format&fit=crop&w=1400&q=80 parameters and descriptive alt attributes. Choose moody architectural interiors, dramatic warm-lit spaces, concrete/wood galleries, and an editorial studio portrait.
- Phone-ready layout: must render at 375px wide with zero horizontal overflow, 20px horizontal padding, single-column stacked grids, readable body text (at least 15px), and a compact top navigation bar whose anchor links fit comfortably on a phone screen without needing a JavaScript hamburger menu.

SECTIONS IN ORDER

1. Sticky Top Navigation Bar
   - Background #111110/95 with a bottom 1px #2C2A26 hairline.
   - Left: uppercase tracked wordmark "NADIA OKAFOR" linking to #top.
   - Center/Right: four anchor links — "Work" (#work), "Practice" (#practice), "Recognition" (#recognition), "Contact" (#contact).
   - Far right (hidden on smallest phones or tucked neatly below): monospace status indicator with a tiny #E5A94C dot: "Booking Q3 2027".

2. Hero Section (#top)
   - Full-bleed architectural split composition on desktop (7 columns text on left, 5 columns tall portrait-cropped architectural photo on right; stacked on mobile).
   - Monospace eyebrow in #E5A94C: "ARCHITECTURAL & EXHIBITION LIGHTING · BRISTOL / LONDON".
   - Large Cormorant Garamond H1 (56px–76px on desktop, 40px on mobile, tight 1.05 line-height): "Light shapes what *concrete* leaves unfinished." (with "concrete" in italic).
   - Short 2-sentence intro paragraph in #9C968B: "Independent lighting direction for galleries, chapels, restaurants, and private architecture. Fourteen years designing glare-free spaces calibrated to the exact Kelvin."
   - Two anchor actions side by side: solid #E5A94C button with #111110 text "Selected Works ↓" (#work), and 1px #2C2A26 bordered button "Commission Inquiry" (#contact).
   - Beneath the right-hand hero photo, a crisp monospace caption bar: "PLATE 00 · ST. JUDE'S CLOISTER, BRISTOL · 2400K · 18 LUX".

3. Practice Figures Strip
   - Full-width 4-column grid (2x2 on phone) bordered top and bottom by 1px #2C2A26 hairlines with vertical dividers between cells.
   - Four real metrics in large Cormorant Garamond numerals with JetBrains Mono labels:
     - "14" — "Years in independent practice"
     - "38" — "Built spaces across 6 countries"
     - "2200K–4000K" — "Custom spectral calibration"
     - "3×" — "RIBA Regional commendations"

4. Selected Works (#work)
   - Section header with monospace label "01 / SELECTED WORKS (2024–2026)" and Cormorant Garamond H2 "Four spaces, four temperatures."
   - Four full-width editorial project plates separated by 1px #2C2A26 dividers, each containing a real Unsplash architectural/interior lighting photograph, index number, title, 2–3 sentence design narrative, and a 4-column monospace spec strip (Location | Area | Color Temp | Year):
     - 01 · The Foundry Reading Room
       - Narrative: "A former Victorian ironworks converted into a 90-seat architecture library. Concealed linear grazers wash the limewashed brick while custom spun-brass table lamps hold task surfaces at a steady 320 lux without spilling into the vaulted ceiling."
       - Specs: Shoreditch, London | 420 m² | 2700K | 2026
     - 02 · Kanso Bathhouse & Cedar Courtyard
       - Narrative: "Low-glare underwater fiber optics and recessed floor slits guide guests through steam rooms lined in charred larch. Every fixture is IP68-rated and dimmed to 2200K after dusk to mirror candlelight on wet stone."
       - Specs: Clifton, Bristol | 680 m² | 2200K | 2025
     - 03 · Pavilhão de Arte Contemporânea
       - Narrative: "Museum-grade track choreography across nine interconnected galleries with 6.4-meter ceilings. High-CRI (98+) optics render oil pigments and raw limestone accurately while keeping UV exposure below conservation limits."
       - Specs: Chiado, Lisbon | 1,150 m² | 3000K | 2025
     - 04 · Osteria Sorella
       - Narrative: "An intimate 36-cover dining room carved into a Georgian cellar. Narrow 12-degree pin spots isolate each linen table in a warm halo, leaving the arched stone perimeter in deliberate, hushed shadow."
       - Specs: Stockbridge, Edinburgh | 190 m² | 2400K | 2024

5. Practice & Approach (#practice)
   - Monospace label "02 / PRACTICE". Two-column layout on desktop (stacked on phone).
   - Left column: editorial portrait photo of Nadia Okafor in a studio setting (real Unsplash portrait), followed by a #1A1917 address block:
     - "Studio Okafor"
     - "Unit 4, Stokes Croft Yard, Bristol BS1 3PY, United Kingdom"
     - "Collaborating with architects from RIBA Stage 2 through final nighttime aiming."
   - Right column: Cormorant Garamond intro quote ("We never start by choosing fixtures. We start by measuring where the shadows should fall."), followed by three numbered methodology rows separated by 1px hairlines:
     - "01 · Daylight & Shadow Modeling" — "Full photometric studies in DIALux evo across winter solstice and summer equinox before a single cable is drawn."
     - "02 · Bespoke Luminaire Fabrication" — "Working with Midlands metal spinners and glassblowers to produce one-off housings in patinated brass, blackened steel, and fluted borosilicate."
     - "03 · Nighttime Commissioning" — "On-site focusing, louver adjustment, and DALI-2 scene programming after dark until every surface reads evenly."

6. Recognition & Press (#recognition)
   - Monospace label "03 / RECOGNITION & PRESS".
   - Architectural ledger table (stacks neatly on mobile) with 1px #2C2A26 row dividers and monospace years:
     - 2026 | Darc Awards — Best Architectural Scheme (Low Budget), Shortlist | The Foundry Reading Room | London
     - 2025 | Wallpaper* Magazine — "Ten Studios Shaping European Interiors" | Studio Profile | International
     - 2025 | RIBA South West — Regional Lighting Commendation | Kanso Bathhouse | Bristol
     - 2024 | Frame Magazine — Issue #158, "After Dark Hospitality" | Osteria Sorella | Edinburgh

7. Contact & Commissions (#contact)
   - Elevated #1A1917 section framed in a 1px #2C2A26 border with generous padding.
   - Monospace eyebrow in #E5A94C: "04 / COMMISSIONS · Q3–Q4 2027".
   - Large Cormorant Garamond heading: "Planning a space? Send the floor plans."
   - Concrete fee transparency line in #9C968B: "Single-room lighting consultations from £2,800 · Full architectural packages from £14,000."
   - Direct clickable email in large Cormorant Garamond: "studio@nadiaokafor.co.uk" (mailto link), alongside studio phone "+44 (0)117 496 0821".
   - Footer bar below with copyright "© 2027 Nadia Okafor Studio", three external text links ("Instagram", "LinkedIn", "Are.na"), and a right-aligned "Back to top ↑" anchor linking to #top.
```

---

## 2. Small Product Landing Page — Vespera 01 by Alder & Gear

```text
Design and write a complete, single-file HTML product landing page for "Vespera 01", a solid brass 60-minute mechanical focus timer machined and hand-assembled by Alder & Gear, a three-person workshop in Portland, Oregon.

WHO IT'S FOR
Writers, software engineers, architects, students, and studio craftspeople who want a tactile desk timer that replaces phone timers and notification apps. The page must feel trustworthy, hardware-obsessed, and grounded in physical engineering details rather than hype.

VISUAL STYLE
- Colors (use exact hex values via Tailwind arbitrary classes):
  - Primary page background: #F6F2EA (warm bone linen)
  - Card & elevated surface: #FFFDF9 (warm alabaster)
  - Primary text: #1E1B18 (deep espresso ink)
  - Secondary text: #655D54 (warm umber)
  - Hairline borders: #DED6C8 (unbleached stone)
  - Primary brand accent & dark band background: #264635 (oxidized pine green)
  - Secondary metallic accent: #B58438 (burnished brass)
  - Soft brass tint for subtle callouts: #EFE6D5 (aged parchment)
- Google Fonts:
  - Display headlines, prices & large stats: "Fraunces" (weights 400, 600, 700, plus 400 italic)
  - Body copy & buttons: "Inter" (weights 400, 500, 600)
  - Batch numbers, tolerances, dimensions & spec labels: "IBM Plex Mono" (weights 400, 500)
- Mood:
  - A 1970s German industrial hardware catalog paired with a Japanese stationery booklet: sunlit warm paper, crisp 1px borders, macro product photography, exact weights and tolerances in monospace, and calm authority with zero neon gradients or floating 3D blobs.
- Standout Layout Idea:
  - A full-width dark oxidized-pine (#264635) "Inside the Mechanism" blueprint section in the middle of the page that breaks the warm paper rhythm: it pairs a close-up mechanical/brass craft photo on the left with a 2x3 burnished-brass-ruled specification matrix on the right (412 g mass, ±1.5 s accuracy, 0 batteries, C36000 brass, 48 dB tick, 10-year guarantee) and a "What's in the box" packing manifest underneath. Plus a pure-HTML <details>/<summary> FAQ accordion that opens and closes with zero JavaScript.

TECHNICAL REQUIREMENTS
- Output a single standalone HTML file (<!DOCTYPE html>) with everything included.
- Load Tailwind CSS from the CDN (<script src="https://cdn.tailwindcss.com"></script>) and load the three Google Fonts via <link> tags in <head>.
- Zero custom JavaScript: no inline <script> blocks, no onclick handlers, no JS libraries, no <form> elements. Use a small <style> block only for font-family helper classes and html { scroll-behavior: smooth; }. Use native HTML <details> and <summary> elements for the FAQ accordion.
- Every navigation link must jump to a section on the same page using anchor hrefs (#story, #specs, #editions, #reviews, #faq, #top).
- Use real, working Unsplash photographs via direct https://images.unsplash.com/photo-... URLs with ?auto=format&fit=crop&w=1400&q=80 parameters and descriptive alt attributes (brass/mechanical watchmaking or uncluttered wooden desk workspace, woodworking/metalworking workshop, warm sunlit desk setups).
- Phone-ready layout: must render at 375px wide with zero horizontal overflow, 16px–20px horizontal padding, single-column stacked cards and pricing tiers, readable 16px body text, and a single-row or evenly wrapped anchor navigation bar that works on a phone without a JavaScript hamburger menu.

SECTIONS IN ORDER

1. Batch Announcement Bar & Sticky Header
   - Top thin bar in #264635 with #F6F2EA IBM Plex Mono text (12px): "BATCH 014 SHIPS MAY 18 FROM PORTLAND, OR · 34 OF 120 UNITS REMAINING".
   - Sticky header in #F6F2EA/95 with bottom 1px #DED6C8 border:
     - Left: bold tracked wordmark "ALDER & GEAR" linking to #top.
     - Middle: anchor links — "Story" (#story), "Specs" (#specs), "Editions" (#editions), "Reviews" (#reviews), "FAQ" (#faq).
     - Right: solid #264635 pill/rectangle button with #FFFDF9 text: "Order — $148" linking to #editions.

2. Hero Section (#top)
   - 12-column desktop split (5 columns copy on left, 7 columns framed product/desk photograph on right; stacked with photo below headline on mobile).
   - Monospace eyebrow in #B58438: "VESPERA 01 · SOLID BRASS MECHANICAL TIMER".
   - Fraunces H1 (52px–64px desktop, 38px mobile, tight leading): "Sixty minutes of silence, machined from solid brass."
   - Subheadline in #655D54: "Wind the knurled bezel, set your phone in the other room, and work until the single bronze chime rings. No Wi-Fi, no charging cable, no subscription."
   - Primary CTA button in #264635: "Reserve Batch 014 — $148" (jumps to #editions) + secondary text link "Inspect the specs ↓" (jumps to #specs).
   - Compact 3-item monospace trust row beneath the buttons: "412 g solid brass · Free US shipping · 10-year guarantee".
   - Right-side photo framed in a crisp 1px #DED6C8 border with a small bottom-left alabaster caption tag: "74 mm × 42 mm · Machined in Portland, OR".

3. Why Mechanical? / The Story (#story)
   - Eyebrow "01 / DESIGNED FOR DEEP WORK", Fraunces H2: "Built for your desk, not a landfill."
   - Three equal-height cards on #FFFDF9 with 1px #DED6C8 borders:
     - "01 · Leave the phone outside" — "Every time you unlock a phone to set a 45-minute timer, three notifications hijack the session. Vespera 01 does one job and has no screen."
     - "02 · Heavy, knurled, unmistakable" — "Turned from a single 74 mm bar of C36000 brass. At 412 grams, it stays planted on your desk when you twist the bezel with one hand."
     - "03 · Patinas over a decade" — "Left uncoated on our Raw Brass edition so the surface deepens into a warm, lived-in bronze over 18 months of daily handling."
   - Below the three cards, a wide horizontal workshop strip combining an Unsplash workshop photograph with a short paragraph about Alder & Gear's 3-person machine shop at 1420 SE Water Ave in Portland's Central Eastside.

4. Inside the Mechanism (#specs) — Standout Dark Blueprint Section
   - Full-width #264635 background with #F6F2EA text and 1px #B58438/40 brass rules.
   - Monospace label in #B58438: "02 / TECHNICAL SPECIFICATION · REV 4.2".
   - Fraunces H2: "Zero batteries. One hundred forty-two parts."
   - Two-column split:
     - Left: close-up macro photograph (brass/clockwork/precision craft) with a monospace caption "Swiss-pattern spring escapement · ±1.5 sec over 60 min".
     - Right: 2x3 grid of bordered specification cells:
       - "412 g" / "Total mass (unfilled solid brass)"
       - "74 × 42 mm" / "Diameter × height, 15° angled face"
       - "C36000" / "Free-machining architectural brass"
       - "48 dB" / "Acoustic-damped soft tick at 30 cm"
       - "1 chime" / "Single phosphor-bronze bell strike"
       - "10 years" / "Full mechanical repair or replacement"
   - Bottom "In the Box" horizontal packing list in monospace: "01 Vespera 01 Timer · 02 3 mm German Wool Felt Pad · 03 Signed Calibration Card · 04 Waxed Cotton Pouch".

5. Choose Your Edition (#editions)
   - Centered header: monospace eyebrow "03 / BATCH 014 PRE-ORDER", Fraunces H2 "Three finishes. Same weighted precision.", subcopy "Every timer is serialized on the baseplate. Ships May 18 via insured UPS Ground."
   - 3-column pricing grid (stacks to 1 column on phone):
     - Card 1: **Raw Machined Brass** — **$148**
       - Monospace stock badge: "19 OF 60 LEFT"
       - Description: "Uncoated satin lathe finish that darkens naturally with the oils of your hands."
       - Bullet list: C36000 raw brass body, ivory dial with engraved indices, charcoal wool felt pad, serialized baseplate.
       - Button: "Reserve Raw Brass — $148" (mailto:orders@alderandgear.com?subject=Reserve%20Vespera%2001%20Raw%20Brass)
     - Card 2 (highlighted with 2px #264635 border and top #264635 banner "MOST POPULAR"): **Smoked Patina Bronze** — **$164**
       - Monospace stock badge: "11 OF 45 LEFT"
       - Description: "Hand-darkened in small chemical baths and sealed with microcrystalline Renaissance wax."
       - Bullet list: Deep espresso-bronze finish, warm cream dial, moss-green wool felt pad, serialized baseplate.
       - Button in #264635: "Reserve Smoked Bronze — $164" (mailto:orders@alderandgear.com?subject=Reserve%20Vespera%2001%20Smoked%20Bronze)
     - Card 3: **The Studio Pair** — **$275** (with muted strikethrough "$312" and #B58438 tag "SAVE $37")
       - Monospace stock badge: "4 OF 15 LEFT"
       - Description: "One Raw Brass + one Smoked Bronze timer, paired with a milled American walnut desk tray."
       - Bullet list: Both Batch 014 editions, solid walnut catch-all tray, two wool pads, priority insured shipping.
       - Button: "Reserve Studio Pair — $275" (mailto:orders@alderandgear.com?subject=Reserve%20Vespera%2001%20Studio%20Pair)
   - Centered guarantee note below cards: "30-day desk trial. Free US shipping · $22 flat-rate international DHL Express."

6. From Desks Around the World (#reviews)
   - Monospace label "04 / OWNER NOTES", Fraunces H2 "Used daily by people who guard their hours."
   - 3 editorial testimonial cards on #FFFDF9 with 1px #DED6C8 borders:
     - Quote 1: "I keep my phone in the hallway now. Two 50-minute winds in the morning get me through structural drawings faster than four hours of tab-switching." — **Hannah Lindqvist**, Principal Architect, Minneapolis · Batch 009
     - Quote 2: "The tick is quieter than a wall clock—more like a faint heartbeat—and the single bell at the end never startles me out of a sentence." — **Devon Morales**, Novelist, Toronto · Batch 011
     - Quote 3: "Mine has darkened to the color of an old trumpet after fourteen months on the studio bench. Easily the heaviest, best-made thing I bought all year." — **Keiko Sato**, Industrial Designer, Austin · Batch 006

7. Frequently Asked Questions (#faq)
   - Monospace label "05 / QUESTIONS", Fraunces H2 "Common questions."
   - Five expandable items built strictly with semantic HTML <details> and <summary> elements (no JavaScript), separated by 1px #DED6C8 borders:
     1. "How loud is the ticking?" — "Measured at 48 dB from 30 cm away, roughly the volume of a quiet library whisper. The inner brass housing is lined with a 1.5 mm cork acoustic collar."
     2. "Does it need batteries or winding maintenance?" — "No batteries ever. Twisting the bezel to set your minutes winds the mainspring automatically. The escapement is factory-lubricated for at least 10 years of daily use."
     3. "How accurate is a mechanical 60-minute timer?" — "Each movement is bench-regulated in our Portland shop to within ±1.5 seconds across a full 60-minute run."
     4. "Do you ship outside the United States?" — "Yes. We ship to Canada, the UK, the EU, Japan, and Australia via DHL Express for a flat $22 rate. Duties are shown transparently before dispatch."
     5. "What does the 10-year guarantee cover?" — "If the escapement drifts, the bell loses resonance, or any internal spring fails within 10 years of purchase, mail it back to Portland and we repair or replace it free of charge."

8. Final CTA Band & Footer
   - Warm #EFE6D5 closing card with 1px #DED6C8 border: Fraunces heading "Wind it once. Get an hour back.", subline "Batch 014 closes when the last 34 units are claimed.", and a #264635 button "Choose Your Edition ↑" (#editions).
   - Compact footer with workshop address ("Alder & Gear Co. · 1420 SE Water Ave, Suite 2B, Portland, OR 97214"), email ("hello@alderandgear.com"), copyright ("© 2027 Alder & Gear Co."), and anchor link "Back to top ↑" (#top).
```

---

## 3. Link-in-Bio Page — Forno da Rua (Weekend Sourdough Micro-Bakery)

```text
Design and write a complete, single-file HTML link-in-bio page for "Forno da Rua", a weekend wood-fired sourdough micro-bakery and pastry window run by baker Soraia Mendes in Alfama, Lisbon.

WHO IT'S FOR
Instagram followers, Lisbon locals, neighborhood cafés, and travelers tapping the link in @fornodarua.lisboa's bio to pre-order Saturday bake boxes, check this week's pastry window menu, book a sourdough workshop, subscribe to the weekly recipe letter, or get walking directions to the window.

VISUAL STYLE
- Colors (use exact hex values via Tailwind arbitrary classes):
  - Outer page background: #FBF4EC (sun-warmed terracotta cream)
  - Card & secondary surface: #FFF9F2 (flour ivory)
  - Warm accent surface: #F3E6D8 (toasted almond)
  - Primary ink, borders & featured card fill: #1B3B6F (Portuguese azulejo cobalt)
  - Secondary accent & stamps: #D94E28 (ripe persimmon vermilion)
  - Body text: #231F1D (espresso roast)
  - Muted metadata text: #6E5F54 (warm cinnamon gray)
- Google Fonts:
  - Brand title, prices & section headers: "Syne" (weights 700, 800)
  - Link titles, menu items & body copy: "DM Sans" (weights 400, 500, 700)
  - Playful handwritten margin notes & badges: "Caveat" (weights 600, 700)
- Mood:
  - A sunlit Lisbon bakery chalkboard combined with a two-color risograph neighborhood flyer: warm cream paper, bold cobalt ink, crisp 2px #1B3B6F borders with hard offset shadows (shadow-[4px_4px_0_#1B3B6F]), vermilion stamp badges, and handwritten margin notes — tactile, appetizing, and effortless to tap with a thumb.
- Standout Layout Idea:
  - A centered "Pocket-Zine Bento" column (max-w-[520px] mx-auto on desktop, full width with 16px side padding on phones) that goes beyond a monotonous list of identical link buttons: it combines a bold cobalt featured bake-box drop card, a 2-column visual photo Bento row with stamped euro prices, tactile stacked link cards, a dotted-leader Saturday bakery receipt menu, and workshop date tickets—all inside one cohesive single-column rhythm.

TECHNICAL REQUIREMENTS
- Output a single standalone HTML file (<!DOCTYPE html>) with everything included.
- Load Tailwind CSS from the CDN (<script src="https://cdn.tailwindcss.com"></script>) and load the three Google Fonts via <link> tags in <head>.
- Zero custom JavaScript: no inline <script> blocks, no onclick handlers, no JS libraries, no <form> elements. Use a small <style> block only for font-family helper classes and html { scroll-behavior: smooth; }.
- Top jump-bar links must jump to sections on the same page using anchor hrefs (#links, #saturday-menu, #workshops, #find-us, #top).
- Use real, working Unsplash photographs via direct https://images.unsplash.com/photo-... URLs with ?auto=format&fit=crop&w=900&q=80 parameters and descriptive alt attributes (a warm baker portrait, rustic crusty sourdough loaves, and specialty coffee/pastries).
- Phone-ready layout: built phone-first for 375px screens with zero horizontal overflow, generous thumb-friendly tap targets (at least 48px tall), crisp legibility, and a compact 4-pill top jump bar that fits in a single row on a phone without any hamburger menu.

SECTIONS IN ORDER

1. Compact Top Jump Bar (#top)
   - Centered inside the 520px container, sticky at the top with #FBF4EC/95 background and subtle bottom border.
   - Four small pill anchor links in one tight row: "Links" (#links), "Menu" (#saturday-menu), "Workshops" (#workshops), "Find Us" (#find-us).

2. Profile Header
   - Centered avatar (96px × 96px circular real Unsplash portrait of a baker) with a 2px #1B3B6F ring and a slightly tilted (-3deg) #D94E28 status sticker overlapping the bottom edge: "OPEN SAT 08:30–13:00".
   - Syne 800 title: "Forno da Rua" (32px, #1B3B6F).
   - Handle line in DM Sans medium (#6E5F54): "@fornodarua.lisboa · Baked by Soraia Mendes".
   - Two-line bio: "Wood-fired sourdough, brown-butter cardamom knots & filter coffee served from a 14 m² window in Alfama, Lisbon."
   - Handwritten Caveat note in #D94E28: "psst — Saturday loaves usually sell out by 11:30!"
   - Row of 4 compact bordered social pills ("Instagram", "Substack", "Spotify", "Email" linking to mailto:ola@fornodarua.pt).

3. Featured Saturday Drop Card (#links)
   - Full-width highlighted link card filled with deep cobalt #1B3B6F, #FFF9F2 text, 2px #1B3B6F border, and a vermilion #D94E28 offset shadow (shadow-[4px_4px_0_#D94E28]).
   - Top row: #D94E28 pill badge "THIS SATURDAY · 40 BOXES" and right-aligned price "€24".
   - Title (Syne 700): "Pre-order the May 16 Bake Box →"
   - Subtitle: "2 country sourdough loaves, 2 cardamom knots & 1 jar of Algarve fig jam. Window pickup 09:00–12:30."
   - Links to mailto:ola@fornodarua.pt?subject=May%2016%20Bake%20Box%20Pre-Order.

4. Visual 2-Column Bento Row
   - Two side-by-side square/4:5 photo cards (2 columns even on phones with 12px gap), each on #FFF9F2 with 2px #1B3B6F border and shadow-[4px_4px_0_#1B3B6F]:
     - Left card: real Unsplash sourdough bread photo, top-right #1B3B6F price stamp "€6", title "Sourdough Starter Zine", subtitle "28-page PDF guide".
     - Right card: real Unsplash espresso/pastry photo, top-right #D94E28 stamp "PLAYLIST", title "04:00 AM Bakehouse Vol. 9", subtitle "42 tracks · 2h 48m on Spotify".

5. Primary Link Stack
   - Four full-width tactile link cards on #FFF9F2 with 2px #1B3B6F border, shadow-[4px_4px_0_#1B3B6F], hover translate shift (hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none transition), left cobalt monogram/number tag, title, concrete subtitle, and right arrow "→":
     - "01" | **Weekly Crumb Dispatch (Substack)** | "Free Sunday fermentation notes & recipes · 4,820 readers"
     - "02" | **Wholesale for Lisbon Cafés** | "Minimum 15 loaves · Tue, Thu & Sat morning bicycle delivery"
     - "03" | **Heavyweight Linen Bread Bag — €18** | "Woven in Guimarães from raw Portuguese flax · Fits a 1 kg boule"
     - "04" | **Private Sunday Pastry Table — from €260** | "Seated morning spread for 8–14 guests in our Alfama courtyard"

6. This Saturday's Window Menu (#saturday-menu)
   - Styled like a tactile bakery receipt card on #F3E6D8 with a 2px #1B3B6F border and dashed inner divider.
   - Header: Syne 700 "Saturday Window Menu" + small badge "MAY 16".
   - Five menu items with item name, dotted leader line, and bold right-aligned euro price:
     - "Country Sourdough Boule (850 g)" ........... "€6.50"
     - "Toasted Sesame & Rye Batard" ............... "€7.00"
     - "Brown-Butter Cardamom Knot" ................ "€3.80"
     - "Burnt Basque Cheesecake Slice" ............. "€5.20"
     - "Batch Brew Filter Coffee (Comoba Roast)" ... "€3.00"
   - Small footer note inside the receipt: "Card & MB Way accepted · Bring your own tote for €0.50 off."

7. Upcoming Baking Workshops (#workshops)
   - Section title in Syne 700 (#1B3B6F): "Hands-On Workshops".
   - Two compact ticket-style rows on #FFF9F2 with 2px #1B3B6F borders and a left date stub in #F3E6D8:
     - Stub: "MAY 24 / SAT 14:30" | Main: **Beginner Sourdough & Shaping** · "3 hours · Take home dough & starter" | Right: "€65" + vermilion label "3 seats left"
     - Stub: "JUN 08 / SUN 10:00" | Main: **Laminated Viennoiserie Morning** · "4 hours · Croissants & cardamom knots" | Right: "€85" + cobalt label "6 seats left"

8. Find the Window & Footer (#find-us)
   - Compact #FFF9F2 card with 2px #1B3B6F border:
     - Syne 700 heading: "Find the Window"
     - Street address: "Beco do Espírito Santo 14, Alfama, 1100-222 Lisboa"
     - Transit note: "Tram 28 → Largo das Portas do Sol (3-minute walk downhill)"
     - Hours: "Saturdays 08:30–13:00 (or until the racks are empty)"
     - Two side-by-side action links: "Open in Google Maps ↗" and "ola@fornodarua.pt".
   - Centered mini footer beneath: "© 2027 Forno da Rua · Alfama, Lisboa" and a small anchor link "↑ Back to top" (#top).
```
