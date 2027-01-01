import { addSection, createSite } from "../mutations";
import type { SiteDocument } from "../types";

/**
 * Portfolio starter template — Nadia Okafor (Architectural & Exhibition
 * Lighting Designer, Bristol & London).
 *
 * Adapted from `docs/templates/code.html` into Folio's `SiteDocument` format
 * using semantic theme tokens and app-hosted images in `/templates/portfolio/`.
 */
export function createPortfolioTemplate(): SiteDocument {
  let site = createSite({
    page: {
      title: "Nadia Okafor — Architectural & Exhibition Lighting Design",
      description:
        "Independent architectural and exhibition lighting designer in Bristol and London. Fourteen years designing glare-free spaces calibrated to the exact Kelvin.",
      lang: "en",
      ogImage: "/templates/portfolio/hero-cloister.jpg",
      showBadge: true,
    },
    theme: {
      bg: "#111110",
      surface: "#1A1917",
      fg: "#F2EFE9",
      muted: "#9C968B",
      line: "#2C2A26",
      accent: "#E8A317",
      displayFont: "Cormorant Garamond",
      bodyFont: "Plus Jakarta Sans",
      corners: "sharp",
    },
  });

  site = addSection(site, {
    id: "header",
    name: "Header",
    html: `
      <header class="sticky top-0 z-50 border-b border-line bg-bg/95 backdrop-blur-sm">
        <div class="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-5 md:px-10">
          <a
            href="#header"
            class="shrink-0 font-mono text-[11px] font-medium uppercase tracking-[0.22em] text-fg transition-colors hover:text-accent sm:text-xs"
          >
            NADIA OKAFOR
          </a>

          <nav aria-label="Primary" class="flex items-center gap-4 sm:gap-7 md:gap-9">
            <a href="#work" class="text-[12px] text-muted transition-colors hover:text-fg sm:text-[13px]">Work</a>
            <a href="#practice" class="text-[12px] text-muted transition-colors hover:text-fg sm:text-[13px]">Practice</a>
            <a href="#recognition" class="text-[12px] text-muted transition-colors hover:text-fg sm:text-[13px]">Recognition</a>
            <a href="#contact" class="text-[12px] text-muted transition-colors hover:text-fg sm:text-[13px]">Contact</a>
          </nav>

          <div class="hidden shrink-0 items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.08em] text-muted lg:flex">
            <span class="inline-block h-1.5 w-1.5 bg-accent" aria-hidden="true"></span>
            <span>Booking Q3 2027</span>
          </div>
        </div>
        <div class="flex items-center justify-between border-t border-line bg-bg px-5 py-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-muted lg:hidden">
          <span class="flex items-center gap-2">
            <span class="inline-block h-1.5 w-1.5 bg-accent" aria-hidden="true"></span>
            Booking Q3 2027
          </span>
          <span>Bristol &middot; London</span>
        </div>
      </header>
    `,
  });

  site = addSection(site, {
    id: "hero",
    name: "Hero",
    html: `
      <div class="mx-auto max-w-[1440px] px-5 pb-16 pt-10 md:px-10 md:pb-24 md:pt-16 lg:pb-28 lg:pt-20">
        <div class="grid grid-cols-1 items-end gap-10 lg:grid-cols-12 lg:gap-12">
          <div class="flex flex-col justify-between lg:col-span-7 lg:pb-6">
            <div>
              <p class="mb-6 font-mono text-[11px] uppercase tracking-[0.18em] text-accent md:mb-8">
                Architectural &amp; Exhibition Lighting &middot; Bristol / London
              </p>
              <h1 class="max-w-3xl font-display text-[40px] font-normal leading-[1.05] tracking-[-0.015em] text-fg sm:text-[52px] lg:text-[68px] xl:text-[76px]">
                Light shapes what <em class="font-normal italic text-fg">concrete</em> leaves unfinished.
              </h1>
              <p class="mt-6 max-w-xl text-[15px] leading-[1.65] text-muted md:mt-8 md:text-[17px]">
                Independent lighting direction for galleries, chapels, restaurants, and private architecture. Fourteen years designing glare-free spaces calibrated to the exact Kelvin.
              </p>
            </div>

            <div class="mt-9 flex flex-wrap items-center gap-3 sm:gap-4 md:mt-12">
              <a
                href="#work"
                class="inline-flex items-center justify-center rounded-xs bg-accent px-6 py-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-on-accent transition-opacity hover:opacity-90 sm:text-[12px]"
              >
                Selected Works &darr;
              </a>
              <a
                href="#contact"
                class="inline-flex items-center justify-center rounded-xs border border-line px-6 py-3.5 font-mono text-[11px] uppercase tracking-[0.1em] text-fg transition-colors hover:border-accent hover:text-accent sm:text-[12px]"
              >
                Commission Inquiry
              </a>
            </div>
          </div>

          <div class="lg:col-span-5">
            <figure class="border border-line bg-surface">
              <div class="aspect-[4/5] w-full overflow-hidden bg-surface">
                <img
                  src="/templates/portfolio/hero-cloister.jpg"
                  alt="Architectural interior carved by warm directional light and shadow across pale stone and concrete walls"
                  class="h-full w-full object-cover object-center brightness-[0.88] contrast-[1.08]"
                >
              </div>
              <figcaption class="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 font-mono text-[10px] uppercase tracking-[0.12em] text-muted sm:text-[11px]">
                <span>Plate 00 &middot; St. Jude&rsquo;s Cloister, Bristol</span>
                <span class="text-accent">2400K &middot; 18 LUX</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "metrics",
    name: "Practice figures",
    html: `
      <div class="border-y border-line bg-surface/40">
        <div class="mx-auto max-w-[1440px] px-0 md:px-10">
          <div class="grid grid-cols-2 divide-x divide-y divide-line border-x-0 border-line md:border-x lg:grid-cols-4 lg:divide-y-0">
            <div class="px-5 py-7 sm:px-8 sm:py-9">
              <p class="font-display text-[36px] leading-none text-fg sm:text-[46px] lg:text-[52px]">14</p>
              <p class="mt-3 font-mono text-[10px] uppercase tracking-[0.08em] text-muted sm:text-[11px]">
                Years in independent practice
              </p>
            </div>
            <div class="px-5 py-7 sm:px-8 sm:py-9">
              <p class="font-display text-[36px] leading-none text-fg sm:text-[46px] lg:text-[52px]">38</p>
              <p class="mt-3 font-mono text-[10px] uppercase tracking-[0.08em] text-muted sm:text-[11px]">
                Built spaces across 6 countries
              </p>
            </div>
            <div class="px-5 py-7 sm:px-8 sm:py-9">
              <p class="font-display text-[28px] leading-[1.15] text-accent sm:text-[38px] lg:text-[42px]">2200K–4000K</p>
              <p class="mt-3 font-mono text-[10px] uppercase tracking-[0.08em] text-muted sm:text-[11px]">
                Custom spectral calibration
              </p>
            </div>
            <div class="px-5 py-7 sm:px-8 sm:py-9">
              <p class="font-display text-[36px] leading-none text-fg sm:text-[46px] lg:text-[52px]">3&times;</p>
              <p class="mt-3 font-mono text-[10px] uppercase tracking-[0.08em] text-muted sm:text-[11px]">
                RIBA Regional commendations
              </p>
            </div>
          </div>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "work",
    name: "Selected works",
    html: `
      <div class="mx-auto max-w-[1440px] scroll-mt-16 px-5 py-20 md:px-10 md:py-28 lg:py-36">
        <div class="mb-12 flex flex-col justify-between gap-4 border-b border-line pb-8 md:mb-16 md:flex-row md:items-end">
          <div>
            <p class="mb-3 font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              01 / Selected Works (2024–2026)
            </p>
            <h2 class="font-display text-[34px] font-normal leading-[1.08] text-fg sm:text-[44px] lg:text-[54px]">
              Four spaces, four temperatures.
            </h2>
          </div>
          <p class="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">
            Index 01–04 &middot; Architectural Monograph
          </p>
        </div>

        <div class="space-y-16 md:space-y-24">
          <article class="border border-line bg-bg">
            <div class="grid grid-cols-1 lg:grid-cols-12">
              <div class="overflow-hidden border-b border-line bg-surface lg:col-span-7 lg:border-b-0 lg:border-r">
                <div class="aspect-[16/10] w-full">
                  <img
                    src="/templates/portfolio/work-foundry.jpg"
                    alt="Warmly lit architectural reading room library with vaulted timber shelves and intimate task lighting"
                    class="h-full w-full object-cover brightness-[0.86] contrast-[1.06]"
                  >
                </div>
              </div>
              <div class="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5 lg:p-10">
                <div>
                  <div class="mb-6 flex items-start justify-between gap-4">
                    <span class="font-display text-[48px] leading-none text-line sm:text-[56px]">01</span>
                    <span class="border border-line bg-accent/15 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-accent">
                      2700K
                    </span>
                  </div>
                  <h3 class="font-display text-[28px] leading-[1.12] text-fg sm:text-[34px]">
                    The Foundry Reading Room
                  </h3>
                  <p class="mt-4 text-[15px] leading-[1.68] text-muted">
                    A former Victorian ironworks converted into a 90-seat architecture library. Concealed linear grazers wash the limewashed brick while custom spun-brass table lamps hold task surfaces at a steady 320 lux without spilling into the vaulted ceiling.
                  </p>
                </div>

                <dl class="mt-8 grid grid-cols-2 gap-4 border-t border-line pt-6 font-mono text-[11px] tabular-nums sm:grid-cols-4">
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Location</dt>
                    <dd class="mt-1 text-fg">Shoreditch, London</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Area</dt>
                    <dd class="mt-1 text-fg">420 m&sup2;</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Color Temp</dt>
                    <dd class="mt-1 text-accent">2700K</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Year</dt>
                    <dd class="mt-1 text-fg">2026</dd>
                  </div>
                </dl>
              </div>
            </div>
          </article>

          <article class="border border-line bg-bg">
            <div class="grid grid-cols-1 lg:grid-cols-12">
              <div class="overflow-hidden border-b border-line bg-surface lg:order-2 lg:col-span-7 lg:border-b-0 lg:border-l">
                <div class="aspect-[16/10] w-full">
                  <img
                    src="/templates/portfolio/work-kanso.jpg"
                    alt="Warm architectural courtyard at dusk featuring timber textures, low-level recessed lighting, and calm water reflection"
                    class="h-full w-full object-cover brightness-[0.82] contrast-[1.1]"
                  >
                </div>
              </div>
              <div class="flex flex-col justify-between p-6 sm:p-8 lg:order-1 lg:col-span-5 lg:p-10">
                <div>
                  <div class="mb-6 flex items-start justify-between gap-4">
                    <span class="font-display text-[48px] leading-none text-line sm:text-[56px]">02</span>
                    <span class="border border-line bg-accent/15 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-accent">
                      2200K
                    </span>
                  </div>
                  <h3 class="font-display text-[28px] leading-[1.12] text-fg sm:text-[34px]">
                    Kanso Bathhouse &amp; Cedar Courtyard
                  </h3>
                  <p class="mt-4 text-[15px] leading-[1.68] text-muted">
                    Low-glare underwater fiber optics and recessed floor slits guide guests through steam rooms lined in charred larch. Every fixture is IP68-rated and dimmed to 2200K after dusk to mirror candlelight on wet stone.
                  </p>
                </div>

                <dl class="mt-8 grid grid-cols-2 gap-4 border-t border-line pt-6 font-mono text-[11px] tabular-nums sm:grid-cols-4">
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Location</dt>
                    <dd class="mt-1 text-fg">Clifton, Bristol</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Area</dt>
                    <dd class="mt-1 text-fg">680 m&sup2;</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Color Temp</dt>
                    <dd class="mt-1 text-accent">2200K</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Year</dt>
                    <dd class="mt-1 text-fg">2025</dd>
                  </div>
                </dl>
              </div>
            </div>
          </article>

          <article class="border border-line bg-bg">
            <div class="grid grid-cols-1 lg:grid-cols-12">
              <div class="overflow-hidden border-b border-line bg-surface lg:col-span-7 lg:border-b-0 lg:border-r">
                <div class="aspect-[16/10] w-full">
                  <img
                    src="/templates/portfolio/work-pavilhao.jpg"
                    alt="High-ceiling contemporary art gallery with precise museum track lighting illuminating limestone walls and exhibits"
                    class="h-full w-full object-cover brightness-[0.86] contrast-[1.06]"
                  >
                </div>
              </div>
              <div class="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5 lg:p-10">
                <div>
                  <div class="mb-6 flex items-start justify-between gap-4">
                    <span class="font-display text-[48px] leading-none text-line sm:text-[56px]">03</span>
                    <span class="border border-line bg-accent/15 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-accent">
                      3000K
                    </span>
                  </div>
                  <h3 class="font-display text-[28px] leading-[1.12] text-fg sm:text-[34px]">
                    Pavilh&atilde;o de Arte Contempor&acirc;nea
                  </h3>
                  <p class="mt-4 text-[15px] leading-[1.68] text-muted">
                    Museum-grade track choreography across nine interconnected galleries with 6.4-meter ceilings. High-CRI (98+) optics render oil pigments and raw limestone accurately while keeping UV exposure below conservation limits.
                  </p>
                </div>

                <dl class="mt-8 grid grid-cols-2 gap-4 border-t border-line pt-6 font-mono text-[11px] tabular-nums sm:grid-cols-4">
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Location</dt>
                    <dd class="mt-1 text-fg">Chiado, Lisbon</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Area</dt>
                    <dd class="mt-1 text-fg">1,150 m&sup2;</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Color Temp</dt>
                    <dd class="mt-1 text-accent">3000K</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Year</dt>
                    <dd class="mt-1 text-fg">2025</dd>
                  </div>
                </dl>
              </div>
            </div>
          </article>

          <article class="border border-line bg-bg">
            <div class="grid grid-cols-1 lg:grid-cols-12">
              <div class="overflow-hidden border-b border-line bg-surface lg:order-2 lg:col-span-7 lg:border-b-0 lg:border-l">
                <div class="aspect-[16/10] w-full">
                  <img
                    src="/templates/portfolio/work-osteria.jpg"
                    alt="Moody intimate restaurant dining room bathed in narrow warm pin-spot halos over linen tables against dark stone"
                    class="h-full w-full object-cover brightness-[0.82] contrast-[1.1]"
                  >
                </div>
              </div>
              <div class="flex flex-col justify-between p-6 sm:p-8 lg:order-1 lg:col-span-5 lg:p-10">
                <div>
                  <div class="mb-6 flex items-start justify-between gap-4">
                    <span class="font-display text-[48px] leading-none text-line sm:text-[56px]">04</span>
                    <span class="border border-line bg-accent/15 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-accent">
                      2400K
                    </span>
                  </div>
                  <h3 class="font-display text-[28px] leading-[1.12] text-fg sm:text-[34px]">
                    Osteria Sorella
                  </h3>
                  <p class="mt-4 text-[15px] leading-[1.68] text-muted">
                    An intimate 36-cover dining room carved into a Georgian cellar. Narrow 12-degree pin spots isolate each linen table in a warm halo, leaving the arched stone perimeter in deliberate, hushed shadow.
                  </p>
                </div>

                <dl class="mt-8 grid grid-cols-2 gap-4 border-t border-line pt-6 font-mono text-[11px] tabular-nums sm:grid-cols-4">
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Location</dt>
                    <dd class="mt-1 text-fg">Stockbridge, Edinburgh</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Area</dt>
                    <dd class="mt-1 text-fg">190 m&sup2;</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Color Temp</dt>
                    <dd class="mt-1 text-accent">2400K</dd>
                  </div>
                  <div>
                    <dt class="text-[10px] uppercase tracking-[0.08em] text-muted">Year</dt>
                    <dd class="mt-1 text-fg">2024</dd>
                  </div>
                </dl>
              </div>
            </div>
          </article>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "practice",
    name: "Practice",
    html: `
      <div class="border-t border-line bg-bg">
        <div class="mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-28 lg:py-36">
          <p class="mb-10 font-mono text-[11px] uppercase tracking-[0.18em] text-accent md:mb-14">
            02 / Practice
          </p>

          <div class="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-16">
            <div class="lg:col-span-5">
              <figure class="border border-line bg-surface">
                <div class="aspect-[4/5] w-full overflow-hidden">
                  <img
                    src="/templates/portfolio/portrait-nadia.jpg"
                    alt="Editorial studio portrait of Nadia Okafor, independent architectural lighting designer"
                    class="h-full w-full object-cover object-top brightness-[0.88] contrast-[1.06]"
                  >
                </div>
                <div class="border-t border-line bg-surface p-6 sm:p-7">
                  <h3 class="font-display text-[24px] text-fg">Studio Okafor</h3>
                  <p class="mt-2 font-mono text-[12px] leading-[1.6] text-muted">
                    Unit 4, Stokes Croft Yard, Bristol BS1 3PY, United Kingdom
                  </p>
                  <p class="mt-4 border-t border-line pt-4 text-[14px] leading-[1.6] text-muted">
                    Collaborating with architects from RIBA Stage 2 through final nighttime aiming.
                  </p>
                </div>
              </figure>
            </div>

            <div class="flex flex-col justify-between lg:col-span-7">
              <blockquote class="mb-12 font-display text-[32px] font-normal leading-[1.15] text-fg sm:text-[42px] md:mb-16 lg:text-[48px]">
                &ldquo;We never start by choosing fixtures. We start by measuring where the <em class="italic text-accent">shadows</em> should fall.&rdquo;
              </blockquote>

              <div class="divide-y divide-line border-t border-line">
                <div class="grid grid-cols-1 items-baseline gap-3 py-8 sm:grid-cols-12 sm:gap-6">
                  <p class="font-mono text-[12px] tracking-[0.06em] text-accent sm:col-span-5">
                    01 &middot; Daylight &amp; Shadow Modeling
                  </p>
                  <p class="text-[15px] leading-[1.68] text-muted sm:col-span-7">
                    Full photometric studies in DIALux evo across winter solstice and summer equinox before a single cable is drawn.
                  </p>
                </div>

                <div class="grid grid-cols-1 items-baseline gap-3 py-8 sm:grid-cols-12 sm:gap-6">
                  <p class="font-mono text-[12px] tracking-[0.06em] text-accent sm:col-span-5">
                    02 &middot; Bespoke Luminaire Fabrication
                  </p>
                  <p class="text-[15px] leading-[1.68] text-muted sm:col-span-7">
                    Working with Midlands metal spinners and glassblowers to produce one-off housings in patinated brass, blackened steel, and fluted borosilicate.
                  </p>
                </div>

                <div class="grid grid-cols-1 items-baseline gap-3 py-8 sm:grid-cols-12 sm:gap-6">
                  <p class="font-mono text-[12px] tracking-[0.06em] text-accent sm:col-span-5">
                    03 &middot; Nighttime Commissioning
                  </p>
                  <p class="text-[15px] leading-[1.68] text-muted sm:col-span-7">
                    On-site focusing, louver adjustment, and DALI-2 scene programming after dark until every surface reads evenly.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "recognition",
    name: "Recognition & press",
    html: `
      <div class="border-t border-line bg-surface/30">
        <div class="mx-auto max-w-[1440px] px-5 py-20 md:px-10 md:py-28 lg:py-32">
          <div class="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end md:mb-12">
            <p class="font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
              03 / Recognition &amp; Press
            </p>
            <p class="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
              Selected Citations 2024–2026
            </p>
          </div>

          <div class="divide-y divide-line border-y border-line">
            <div class="grid grid-cols-1 items-baseline gap-2 py-6 transition-colors hover:bg-accent/10 md:grid-cols-12 md:gap-6 md:px-3">
              <div class="font-mono text-[12px] tabular-nums text-accent md:col-span-1">2026</div>
              <div class="font-display text-[22px] leading-[1.2] text-fg sm:text-[25px] md:col-span-6">
                Darc Awards &mdash; Best Architectural Scheme (Low Budget), Shortlist
              </div>
              <div class="text-[14px] text-muted md:col-span-3">The Foundry Reading Room</div>
              <div class="font-mono text-[11px] uppercase tracking-[0.08em] text-muted md:col-span-2 md:text-right">London</div>
            </div>

            <div class="grid grid-cols-1 items-baseline gap-2 py-6 transition-colors hover:bg-accent/10 md:grid-cols-12 md:gap-6 md:px-3">
              <div class="font-mono text-[12px] tabular-nums text-accent md:col-span-1">2025</div>
              <div class="font-display text-[22px] leading-[1.2] text-fg sm:text-[25px] md:col-span-6">
                Wallpaper* Magazine &mdash; &ldquo;Ten Studios Shaping European Interiors&rdquo;
              </div>
              <div class="text-[14px] text-muted md:col-span-3">Studio Profile</div>
              <div class="font-mono text-[11px] uppercase tracking-[0.08em] text-muted md:col-span-2 md:text-right">International</div>
            </div>

            <div class="grid grid-cols-1 items-baseline gap-2 py-6 transition-colors hover:bg-accent/10 md:grid-cols-12 md:gap-6 md:px-3">
              <div class="font-mono text-[12px] tabular-nums text-accent md:col-span-1">2025</div>
              <div class="font-display text-[22px] leading-[1.2] text-fg sm:text-[25px] md:col-span-6">
                RIBA South West &mdash; Regional Lighting Commendation
              </div>
              <div class="text-[14px] text-muted md:col-span-3">Kanso Bathhouse</div>
              <div class="font-mono text-[11px] uppercase tracking-[0.08em] text-muted md:col-span-2 md:text-right">Bristol</div>
            </div>

            <div class="grid grid-cols-1 items-baseline gap-2 py-6 transition-colors hover:bg-accent/10 md:grid-cols-12 md:gap-6 md:px-3">
              <div class="font-mono text-[12px] tabular-nums text-accent md:col-span-1">2024</div>
              <div class="font-display text-[22px] leading-[1.2] text-fg sm:text-[25px] md:col-span-6">
                Frame Magazine &mdash; Issue #158, &ldquo;After Dark Hospitality&rdquo;
              </div>
              <div class="text-[14px] text-muted md:col-span-3">Osteria Sorella</div>
              <div class="font-mono text-[11px] uppercase tracking-[0.08em] text-muted md:col-span-2 md:text-right">Edinburgh</div>
            </div>
          </div>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "contact",
    name: "Contact & footer",
    html: `
      <div class="mx-auto max-w-[1440px] px-5 pb-12 pt-20 md:px-10 md:pb-14 md:pt-28 lg:pt-36">
        <div class="border border-line bg-surface p-7 sm:p-12 lg:p-16">
          <p class="mb-6 font-mono text-[11px] uppercase tracking-[0.18em] text-accent">
            04 / Commissions &middot; Q3–Q4 2027
          </p>

          <h2 class="max-w-3xl font-display text-[36px] font-normal leading-[1.06] text-fg sm:text-[48px] lg:text-[62px]">
            Planning a space? Send the floor plans.
          </h2>

          <p class="mt-6 max-w-2xl text-[15px] leading-[1.6] text-muted md:text-[16px]">
            Single-room lighting consultations from &pound;2,800 &middot; Full architectural packages from &pound;14,000.
          </p>

          <div class="mt-10 flex flex-col justify-between gap-6 border-t border-line pt-10 lg:flex-row lg:items-baseline">
            <a
              href="mailto:studio@nadiaokafor.co.uk"
              class="break-all font-display text-[26px] leading-tight text-fg transition-colors hover:text-accent sm:break-normal sm:text-[38px] lg:text-[44px]"
            >
              studio@nadiaokafor.co.uk
            </a>
            <a
              href="tel:+441174960821"
              class="font-mono text-[14px] tracking-[0.06em] text-muted transition-colors hover:text-fg sm:text-[15px]"
            >
              +44 (0)117 496 0821
            </a>
          </div>
        </div>

        <footer class="mt-12 border-t border-line pt-6">
          <div class="flex flex-col items-start justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.08em] text-muted sm:flex-row sm:items-center">
            <p>&copy; 2027 Nadia Okafor Studio</p>

            <div class="flex flex-wrap items-center gap-6">
              <a href="https://instagram.com" target="_blank" class="transition-colors hover:text-fg">Instagram</a>
              <a href="https://linkedin.com" target="_blank" class="transition-colors hover:text-fg">LinkedIn</a>
              <a href="https://are.na" target="_blank" class="transition-colors hover:text-fg">Are.na</a>
            </div>

            <a href="#header" class="text-accent transition-colors hover:text-fg">Back to top &uarr;</a>
          </div>
        </footer>
      </div>
    `,
  });

  return site;
}
