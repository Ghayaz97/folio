Design and write a complete, single-file HTML link-in-bio page for Mei-Ling Zhou, a ceramicist and founder of "Kiln No. 7", a one-person small-batch stoneware studio operating out of a converted 1940s boat shed in Fairhaven, Bellingham, Washington.

WHO THIS IS FOR
LinkedIn connections, Instagram followers, YouTube viewers, local café owners, and pottery collectors tapping Mei-Ling's bio link to claim pieces from her monthly kiln drops, buy her stoneware glaze recipe booklet, book a Saturday wheel-throwing class, inquire about wholesale café mugs, or check her posting schedule and studio pickup hours.

VISUAL STYLE
- Colors (use exact hex values via Tailwind arbitrary classes):
  - Outer page background: #EFECE6 (raw stoneware clay)
  - Card & primary surface: #FAF8F4 (unbleached cotton rag)
  - Secondary recessed surface: #E4DED3 (dry ash glaze)
  - Primary text & 1.5px borders: #1D2421 (iron-oxide charcoal)
  - Secondary / metadata text: #636965 (weathered slate)
  - Primary accent: #A84A28 (kiln-fired terracotta rust)
  - Secondary badge accent: #31493C (celadon pine)
- Google Fonts:
  - Name, prices & section headings: "Newsreader" (weights 400, 500, 600, plus 400 italic)
  - Link titles, descriptions & navigation: "Instrument Sans" (weights 400, 500, 600, 700)
  - Kiln temperatures, batch numbers, posting times & specs: "JetBrains Mono" (weights 400, 500)
- Mood:
  - A Japanese craft gallery exhibition card paired with a potter's firing log: matte stoneware paper tones, crisp 1.5px iron-oxide borders, zero drop shadows, zero glossy gradients, square or 2px corners on cards (with rounded-full reserved strictly for the avatar and compact jump pills), and generous thumb-friendly padding.
- Standout Layout Detail:
  - Directly beneath the profile bio, place a 3-cell monospace "Kiln Firing Ledger" strip bounded by 1.5px #1D2421 rules:
    - Cell 1: "FIRING" / "Cone 10 · 2,345°F"
    - Cell 2: "NEXT DROP" / "May 22 · 10 AM PT"
    - Cell 3: "BATCH 028" / "42 numbered pieces"
  - Pair that ledger with a centered 540px single-column card stack that mixes a full-width terracotta-rust featured drop banner, a 2-column stoneware photography Bento row with monospace corner stamps, and numbered link rows (01–04) that show exact prices and posting times.

TECHNICAL REQUIREMENTS
- Output a single standalone HTML file (<!DOCTYPE html>) with everything included.
- Load Tailwind CSS via CDN (<script src="https://cdn.tailwindcss.com"></script>) and load the three Google Fonts via <link> tags in <head>.
- Zero custom JavaScript: no inline <script> blocks, no onclick handlers, no JS libraries, no <form> elements. Use a small <style> block only for font-family helper classes and html { scroll-behavior: smooth; }.
- Top jump-bar links must jump to sections on the same page using anchor hrefs (#links, #schedule, #studio, #top).
- Use real, working Unsplash photographs via direct https://images.unsplash.com/photo-... URLs with ?auto=format&fit=crop&w=900&q=80 parameters and descriptive alt attributes (a warm ceramicist portrait in a workshop, handmade stoneware pottery/bowls, and pottery wheel/clay craft).
- Phone-first layout: built for 375px screens with zero horizontal overflow, 16px horizontal padding, at least 48px tap targets on every link, readable 15px body text, and a single-row 3-pill sticky jump bar that fits comfortably on a phone with no hamburger menu.

SECTIONS & LINKS IN ORDER

1. Sticky Top Jump Bar (#top)
   - Centered inside a max-w-[540px] container on #EFECE6/95 with a bottom 1.5px #1D2421/20 rule.
   - Left: monospace stamp "KILN NO. 7".
   - Right: three compact bordered anchor pills — "Links" (#links), "Schedule" (#schedule), "Studio" (#studio).

2. Profile Header & Kiln Firing Ledger
   - Centered 96px × 96px circular Unsplash portrait of Mei-Ling Zhou in her pottery studio, framed with a 1.5px #1D2421 border and a small #31493C pill tag overlapping the bottom edge: "BELLINGHAM, WA".
   - Newsreader H1 (34px, #1D2421): "Mei-Ling Zhou" with italic subtitle "Kiln No. 7 Stoneware".
   - Two-line bio in Instrument Sans (#636965): "Wheel-thrown Cone 10 matcha bowls, pour-over drippers, and café mugs fired in a 1940s boat shed in Fairhaven, Bellingham."
   - Four inline bordered social links in a single centered row: "LinkedIn", "YouTube", "Instagram", "Substack" (all opening in a new tab with rel="noopener noreferrer").
   - Directly below the social links: the 3-cell monospace "Kiln Firing Ledger" strip on #FAF8F4 with 1.5px #1D2421 borders:
     - "FIRING" → "Cone 10 · 2,345°F"
     - "NEXT DROP" → "May 22 · 10 AM PT"
     - "BATCH 028" → "42 numbered pieces"

3. Featured Drop Card (#links)
   - Full-width highlighted link card filled with #A84A28 (kiln-fired terracotta rust), #FAF8F4 text, and a 1.5px #1D2421 border.
   - Top row: monospace badge on #1D2421 ("OPENING FRIDAY · MAY 22 · 10:00 AM PT") and right-aligned price range ("$38–$110").
   - Newsreader H2 (24px): "Preview Kiln 028 — 42 Numbered Pieces →"
   - Concrete subtitle: "Chawan matcha bowls ($68), ribbed pour-over drippers ($54), espresso tumblers ($38), and ash-glazed pitchers ($110). Ships nationwide from Washington."
   - Links to mailto:mei@kilnno7.com?subject=Kiln%20028%20Early%20Preview%20List.

4. Visual 2-Column Photo Bento Row
   - Two side-by-side cards (2 columns even on 375px phones, 12px gap) on #FAF8F4 with 1.5px #1D2421 borders:
     - Left card (links to mailto:mei@kilnno7.com?subject=Glaze%20Notebook%20Vol%203):
       - 4:5 Unsplash stoneware pottery photo with top-right #1D2421 monospace stamp "$14 PDF".
       - Title: "Glaze Notebook Vol. 3"
       - Subtitle: "24 pages · 18 Cone 10 stoneware recipes"
     - Right card (links to https://youtube.com, target="_blank"):
       - 4:5 Unsplash ceramic wheel/studio photo with top-right #31493C monospace stamp "NEW VIDEO".
       - Title: "Kiln Unloading #27"
       - Subtitle: "18 min · New film every Thu 9:00 AM PT"

5. Ordered Primary Link Stack (01–04)
   - Four full-width link cards on #FAF8F4 with 1.5px #1D2421 borders, hover background shift to #E4DED3, minimum height 72px, left monospace index block ("01"–"04"), title, concrete 1-line subtitle, and right-aligned arrow "→":
     - 01 | **The Kiln Log Newsletter (Substack)** | "Sent 1st Sunday of every month at 8:00 AM PT · 6,400 readers · 1-hour early drop access" (links to https://substack.com)
     - 02 | **Saturday Wheel-Throwing Class — $75** | "2.5 hrs in Fairhaven, Bellingham · 6 wheels max · Includes 2 glazed & fired pieces" (links to mailto:mei@kilnno7.com?subject=Saturday%20Wheel%20Class)
     - 03 | **Custom Café Mug Runs (Wholesale)** | "8 oz flat white & 12 oz latte cups · Minimum 24 pieces · 6-week turnaround across WA & OR" (links to mailto:mei@kilnno7.com?subject=Wholesale%20Cafe%20Mugs)
     - 04 | **Commission a 16-Piece Dinnerware Set — from $420** | "4 plates, 4 bowls, 4 side plates, 4 mugs in ash celadon or iron rust · 2 July spots left" (links to mailto:mei@kilnno7.com?subject=Dinnerware%20Commission)

6. Posting & Studio Schedule (#schedule)
   - Card on #E4DED3 with 1.5px #1D2421 border and padding 20px.
   - Header row: Newsreader H2 "When I Post & Open the Shed" + monospace tag "PACIFIC TIME".
   - Four horizontal rows separated by 1px #1D2421/25 dividers:
     - "TUE & FRI · 8:30 AM" | "LinkedIn & Instagram" | "Wheel-throwing clips & glaze test tiles"
     - "THU · 9:00 AM" | "YouTube" | "Full kiln unloadings & studio vlogs"
     - "1ST SUN · 8:00 AM" | "Substack" | "Monthly firing notes & early shop link"
     - "SAT · 11 AM–3 PM" | "Fairhaven Boat Shed" | "Local order pickup & seconds shelf"

7. Studio Address & Footer (#studio)
   - Card on #FAF8F4 with 1.5px #1D2421 border and padding 20px:
     - Newsreader H2: "Visit the Boat Shed"
     - Address: "1108 Harris Ave, Boat Shed B, Fairhaven, Bellingham, WA 98225"
     - Directions note: "Two blocks west of Village Books · Free street parking on 11th St"
     - Two side-by-side 48px-tall action buttons: solid #1D2421 "Open in Google Maps ↗" (https://maps.google.com/?q=1108+Harris+Ave+Bellingham+WA+98225) and bordered #FAF8F4 "mei@kilnno7.com" (mailto:mei@kilnno7.com).
   - Compact centered footer below: "© 2027 Mei-Ling Zhou · Kiln No. 7, Bellingham, WA" and an anchor link "↑ Back to top" (#top).
