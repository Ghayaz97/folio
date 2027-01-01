import { addSection, createSite } from "../mutations";
import type { SiteDocument } from "../types";

/**
 * Small Product Landing Page starter template — Vespera 01 Solid Brass
 * Mechanical Focus Timer by Alder & Gear (Portland, Oregon).
 *
 * Adapted from `docs/templates/code (1).html` into Folio's `SiteDocument`
 * format using semantic theme tokens and app-hosted images in
 * `/templates/product/`.
 */
export function createProductTemplate(): SiteDocument {
  let site = createSite({
    page: {
      title: "Vespera 01 — Solid Brass Mechanical Focus Timer by Alder & Gear",
      description:
        "Sixty minutes of silence, machined from solid brass in Portland, Oregon. No Wi-Fi, no charging cable, no subscription.",
      lang: "en",
      ogImage: "/templates/product/hero-timer.jpg",
      showBadge: true,
    },
    theme: {
      bg: "#F6F2EA",
      surface: "#FFFDF9",
      fg: "#1E1B18",
      muted: "#655D54",
      line: "#DED6C8",
      accent: "#264635",
      displayFont: "Fraunces",
      bodyFont: "Inter",
      corners: "sharp",
    },
  });

  site = addSection(site, {
    id: "header",
    name: "Header",
    html: `
      <div>
        <div class="border-b border-on-accent/15 bg-accent text-on-accent">
          <div class="mx-auto max-w-[1320px] px-4 py-2 text-center font-mono text-[11px] tracking-[0.06em] sm:px-6 sm:text-[12px]">
            BATCH 014 SHIPS MAY 18 FROM PORTLAND, OR &middot; 34 OF 120 UNITS REMAINING
          </div>
        </div>

        <header class="sticky top-0 z-50 border-b border-line bg-bg/95 backdrop-blur-sm">
          <div class="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <a
              href="#header"
              class="shrink-0 font-mono text-[12px] font-medium uppercase tracking-[0.18em] text-fg transition-colors hover:text-accent sm:text-[13px]"
            >
              ALDER &amp; GEAR
            </a>

            <nav
              aria-label="Primary"
              class="order-3 flex w-full items-center justify-between gap-3 border-t border-line pt-2 sm:gap-6 md:order-2 md:w-auto md:justify-center md:border-t-0 md:pt-0"
            >
              <a href="#story" class="text-[13px] text-muted transition-colors hover:text-fg">Story</a>
              <a href="#specs" class="text-[13px] text-muted transition-colors hover:text-fg">Specs</a>
              <a href="#editions" class="text-[13px] text-muted transition-colors hover:text-fg">Editions</a>
              <a href="#reviews" class="text-[13px] text-muted transition-colors hover:text-fg">Reviews</a>
              <a href="#faq" class="text-[13px] text-muted transition-colors hover:text-fg">FAQ</a>
            </nav>

            <a
              href="#editions"
              class="order-2 inline-flex shrink-0 items-center justify-center rounded-xs bg-accent px-4 py-2 text-[12px] font-medium text-on-accent transition-opacity hover:opacity-90 sm:text-[13px] md:order-3"
            >
              Order &mdash; $148
            </a>
          </div>
        </header>
      </div>
    `,
  });

  site = addSection(site, {
    id: "hero",
    name: "Hero",
    html: `
      <div class="mx-auto max-w-[1320px] px-4 pb-16 pt-10 sm:px-6 md:pb-24 md:pt-16 lg:pt-20">
        <div class="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div class="lg:col-span-5">
            <p class="mb-5 font-mono text-[11px] uppercase tracking-[0.14em] text-accent sm:text-[12px]">
              Vespera 01 &middot; Solid Brass Mechanical Timer
            </p>
            <h1 class="font-display text-[38px] font-semibold leading-[1.06] tracking-[-0.02em] text-fg sm:text-[48px] lg:text-[58px]">
              Sixty minutes of silence, machined from solid brass.
            </h1>
            <p class="mt-6 text-[16px] leading-[1.65] text-muted">
              Wind the knurled bezel, set your phone in the other room, and work until the single bronze chime rings. No Wi-Fi, no charging cable, no subscription.
            </p>

            <div class="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#editions"
                class="inline-flex items-center justify-center rounded-xs bg-accent px-6 py-3.5 text-[14px] font-medium text-on-accent transition-opacity hover:opacity-90"
              >
                Reserve Batch 014 &mdash; $148
              </a>
              <a
                href="#specs"
                class="inline-flex items-center border-b border-accent pb-0.5 text-[14px] font-medium text-fg transition-colors hover:text-accent"
              >
                Inspect the specs &darr;
              </a>
            </div>

            <p class="mt-7 border-t border-line pt-5 font-mono text-[11px] tracking-[0.02em] text-muted sm:text-[12px]">
              412 g solid brass &middot; Free US shipping &middot; 10-year guarantee
            </p>
          </div>

          <div class="lg:col-span-7">
            <div class="relative border border-line bg-surface p-2 sm:p-3">
              <div class="aspect-[16/11] w-full overflow-hidden bg-line/40">
                <img
                  src="/templates/product/hero-timer.jpg"
                  alt="Precision mechanical brass timepiece resting on a warm uncluttered surface in sunlit studio light"
                  class="h-full w-full object-cover object-center contrast-[1.03]"
                >
              </div>
              <div class="mt-2 border border-line bg-surface/95 px-3.5 py-2 font-mono text-[11px] tracking-[0.05em] text-fg sm:absolute sm:bottom-6 sm:left-6 sm:mt-0">
                74 mm &times; 42 mm &middot; Machined in Portland, OR
              </div>
            </div>
          </div>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "story",
    name: "Story",
    html: `
      <div class="border-t border-line py-16 md:py-24">
        <div class="mx-auto max-w-[1320px] px-4 sm:px-6">
          <div class="mb-12 max-w-2xl">
            <p class="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-accent sm:text-[12px]">
              01 / Designed for Deep Work
            </p>
            <h2 class="font-display text-[32px] font-semibold leading-[1.12] text-fg sm:text-[42px]">
              Built for your desk, not a landfill.
            </h2>
          </div>

          <div class="grid grid-cols-1 gap-6 md:grid-cols-3">
            <article class="flex flex-col border border-line bg-surface p-7">
              <p class="mb-4 font-mono text-[11px] uppercase tracking-[0.1em] text-accent">
                01 &middot; Leave the phone outside
              </p>
              <p class="text-[16px] leading-[1.65] text-muted">
                Every time you unlock a phone to set a 45-minute timer, three notifications hijack the session. Vespera 01 does one job and has no screen.
              </p>
            </article>

            <article class="flex flex-col border border-line bg-surface p-7">
              <p class="mb-4 font-mono text-[11px] uppercase tracking-[0.1em] text-accent">
                02 &middot; Heavy, knurled, unmistakable
              </p>
              <p class="text-[16px] leading-[1.65] text-muted">
                Turned from a single 74 mm bar of C36000 brass. At 412 grams, it stays planted on your desk when you twist the bezel with one hand.
              </p>
            </article>

            <article class="flex flex-col border border-line bg-surface p-7">
              <p class="mb-4 font-mono text-[11px] uppercase tracking-[0.1em] text-accent">
                03 &middot; Patinas over a decade
              </p>
              <p class="text-[16px] leading-[1.65] text-muted">
                Left uncoated on our Raw Brass edition so the surface deepens into a warm, lived-in bronze over 18 months of daily handling.
              </p>
            </article>
          </div>

          <div class="mt-10 grid grid-cols-1 overflow-hidden border border-line bg-surface lg:grid-cols-12">
            <div class="aspect-[16/10] overflow-hidden bg-line/40 lg:col-span-5 lg:aspect-auto">
              <img
                src="/templates/product/workshop.jpg"
                alt="Small precision metalworking workshop bench with machined parts and hand tools"
                class="h-full w-full object-cover"
              >
            </div>
            <div class="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7">
              <p class="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
                Central Eastside Workshop &middot; Portland, Oregon
              </p>
              <p class="font-display text-[24px] leading-[1.28] text-fg sm:text-[28px]">
                Three machinists, two Swiss-style lathes, and one hundred twenty timers per batch.
              </p>
              <p class="mt-4 text-[16px] leading-[1.65] text-muted">
                Alder &amp; Gear operates out of a 1,400-square-foot shop at 1420 SE Water Ave. Every Vespera 01 housing is CNC-turned, hand-deburred, acoustically damped with Portuguese cork, and bench-regulated over a 72-hour run before its serial number is stamped on the baseplate.
              </p>
            </div>
          </div>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "specs",
    name: "Technical specs",
    html: `
      <div class="bg-accent py-16 text-on-accent md:py-24">
        <div class="mx-auto max-w-[1320px] px-4 sm:px-6">
          <div class="mb-12 border-b border-on-accent/25 pb-6">
            <p class="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-on-accent/75 sm:text-[12px]">
              02 / Technical Specification &middot; Rev 4.2
            </p>
            <h2 class="font-display text-[32px] font-semibold leading-[1.1] text-on-accent sm:text-[44px]">
              Zero batteries. One hundred forty-two parts.
            </h2>
          </div>

          <div class="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <div class="flex flex-col border border-on-accent/25 bg-fg/15 lg:col-span-5">
              <div class="aspect-[4/3] overflow-hidden lg:aspect-auto lg:flex-1">
                <img
                  src="/templates/product/mechanism.jpg"
                  alt="Close-up macro photograph of precision mechanical gears, springs, and brass watchmaking escapement"
                  class="h-full w-full object-cover brightness-[0.9] contrast-[1.08]"
                >
              </div>
              <div class="border-t border-on-accent/25 px-4 py-3 font-mono text-[11px] tracking-[0.04em] text-on-accent/85">
                Swiss-pattern spring escapement &middot; &plusmn;1.5 sec over 60 min
              </div>
            </div>

            <div class="grid grid-cols-1 border-l border-t border-on-accent/25 sm:grid-cols-2 lg:col-span-7">
              <div class="flex flex-col justify-between border-b border-r border-on-accent/25 p-6 sm:p-8">
                <p class="font-display text-[34px] font-semibold leading-none text-on-accent sm:text-[40px]">412 g</p>
                <p class="mt-4 font-mono text-[12px] text-on-accent/75">Total mass (unfilled solid brass)</p>
              </div>
              <div class="flex flex-col justify-between border-b border-r border-on-accent/25 p-6 sm:p-8">
                <p class="font-display text-[34px] font-semibold leading-none text-on-accent sm:text-[40px]">74 &times; 42 mm</p>
                <p class="mt-4 font-mono text-[12px] text-on-accent/75">Diameter &times; height, 15&deg; angled face</p>
              </div>
              <div class="flex flex-col justify-between border-b border-r border-on-accent/25 p-6 sm:p-8">
                <p class="font-display text-[34px] font-semibold leading-none text-on-accent sm:text-[40px]">C36000</p>
                <p class="mt-4 font-mono text-[12px] text-on-accent/75">Free-machining architectural brass</p>
              </div>
              <div class="flex flex-col justify-between border-b border-r border-on-accent/25 p-6 sm:p-8">
                <p class="font-display text-[34px] font-semibold leading-none text-on-accent sm:text-[40px]">48 dB</p>
                <p class="mt-4 font-mono text-[12px] text-on-accent/75">Acoustic-damped soft tick at 30 cm</p>
              </div>
              <div class="flex flex-col justify-between border-b border-r border-on-accent/25 p-6 sm:p-8">
                <p class="font-display text-[34px] font-semibold leading-none text-on-accent sm:text-[40px]">1 chime</p>
                <p class="mt-4 font-mono text-[12px] text-on-accent/75">Single phosphor-bronze bell strike</p>
              </div>
              <div class="flex flex-col justify-between border-b border-r border-on-accent/25 p-6 sm:p-8">
                <p class="font-display text-[34px] font-semibold leading-none text-on-accent sm:text-[40px]">10 years</p>
                <p class="mt-4 font-mono text-[12px] text-on-accent/75">Full mechanical repair or replacement</p>
              </div>
            </div>
          </div>

          <div class="mt-10 flex flex-col justify-between gap-3 border border-on-accent/25 bg-fg/15 px-5 py-4 md:flex-row md:items-center">
            <span class="shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-on-accent/75">
              In the Box
            </span>
            <p class="font-mono text-[12px] leading-[1.7] text-on-accent">
              01 Vespera 01 Timer &middot; 02 3 mm German Wool Felt Pad &middot; 03 Signed Calibration Card &middot; 04 Waxed Cotton Pouch
            </p>
          </div>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "editions",
    name: "Editions",
    html: `
      <div class="border-b border-line py-16 md:py-24">
        <div class="mx-auto max-w-[1320px] px-4 sm:px-6">
          <div class="mx-auto mb-14 max-w-2xl text-center">
            <p class="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-accent sm:text-[12px]">
              03 / Batch 014 Pre-Order
            </p>
            <h2 class="font-display text-[32px] font-semibold leading-[1.1] text-fg sm:text-[44px]">
              Three finishes. Same weighted precision.
            </h2>
            <p class="mt-4 text-[16px] leading-[1.6] text-muted">
              Every timer is serialized on the baseplate. Ships May 18 via insured UPS Ground.
            </p>
          </div>

          <div class="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
            <div class="flex flex-col justify-between border border-line bg-surface p-7 sm:p-8">
              <div>
                <div class="mb-5 flex items-center justify-between gap-2">
                  <span class="bg-bg px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-fg">
                    19 of 60 left
                  </span>
                </div>
                <h3 class="font-display text-[26px] font-semibold text-fg">Raw Machined Brass</h3>
                <p class="mt-2 font-display text-[40px] font-semibold leading-none text-fg">$148</p>
                <p class="mt-4 text-[15px] leading-[1.6] text-muted">
                  Uncoated satin lathe finish that darkens naturally with the oils of your hands.
                </p>

                <ul class="mt-6 space-y-3 border-t border-line pt-6 text-[15px] text-fg">
                  <li class="flex items-start gap-2.5"><span class="font-mono text-accent">&bull;</span>C36000 raw brass body</li>
                  <li class="flex items-start gap-2.5"><span class="font-mono text-accent">&bull;</span>Ivory dial with engraved indices</li>
                  <li class="flex items-start gap-2.5"><span class="font-mono text-accent">&bull;</span>Charcoal wool felt pad</li>
                  <li class="flex items-start gap-2.5"><span class="font-mono text-accent">&bull;</span>Serialized baseplate</li>
                </ul>
              </div>

              <a
                href="mailto:orders@alderandgear.com?subject=Reserve%20Vespera%2001%20Raw%20Brass"
                class="mt-8 inline-flex w-full items-center justify-center rounded-xs border border-fg px-5 py-3.5 text-[14px] font-medium text-fg transition-colors hover:bg-bg"
              >
                Reserve Raw Brass &mdash; $148
              </a>
            </div>

            <div class="flex flex-col justify-between border-2 border-accent bg-surface">
              <div>
                <div class="bg-accent py-2 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-on-accent">
                  Most Popular
                </div>
                <div class="p-7 sm:p-8">
                  <div class="mb-5 flex items-center justify-between gap-2">
                    <span class="bg-bg px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-accent">
                      11 of 45 left
                    </span>
                  </div>
                  <h3 class="font-display text-[26px] font-semibold text-fg">Smoked Patina Bronze</h3>
                  <p class="mt-2 font-display text-[40px] font-semibold leading-none text-fg">$164</p>
                  <p class="mt-4 text-[15px] leading-[1.6] text-muted">
                    Hand-darkened in small chemical baths and sealed with microcrystalline Renaissance wax.
                  </p>

                  <ul class="mt-6 space-y-3 border-t border-line pt-6 text-[15px] text-fg">
                    <li class="flex items-start gap-2.5"><span class="font-mono text-accent">&bull;</span>Deep espresso-bronze finish</li>
                    <li class="flex items-start gap-2.5"><span class="font-mono text-accent">&bull;</span>Warm cream dial</li>
                    <li class="flex items-start gap-2.5"><span class="font-mono text-accent">&bull;</span>Moss-green wool felt pad</li>
                    <li class="flex items-start gap-2.5"><span class="font-mono text-accent">&bull;</span>Serialized baseplate</li>
                  </ul>
                </div>
              </div>

              <div class="px-7 pb-7 sm:px-8 sm:pb-8">
                <a
                  href="mailto:orders@alderandgear.com?subject=Reserve%20Vespera%2001%20Smoked%20Bronze"
                  class="inline-flex w-full items-center justify-center rounded-xs bg-accent px-5 py-3.5 text-[14px] font-medium text-on-accent transition-opacity hover:opacity-90"
                >
                  Reserve Smoked Bronze &mdash; $164
                </a>
              </div>
            </div>

            <div class="flex flex-col justify-between border border-line bg-surface p-7 sm:p-8">
              <div>
                <div class="mb-5 flex items-center justify-between gap-2">
                  <span class="bg-bg px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-fg">
                    4 of 15 left
                  </span>
                  <span class="font-mono text-[11px] font-medium uppercase tracking-[0.06em] text-accent">
                    Save $37
                  </span>
                </div>
                <h3 class="font-display text-[26px] font-semibold text-fg">The Studio Pair</h3>
                <div class="mt-2 flex items-baseline gap-3">
                  <p class="font-display text-[40px] font-semibold leading-none text-fg">$275</p>
                  <span class="font-display text-[22px] text-muted line-through">$312</span>
                </div>
                <p class="mt-4 text-[15px] leading-[1.6] text-muted">
                  One Raw Brass + one Smoked Bronze timer, paired with a milled American walnut desk tray.
                </p>

                <ul class="mt-6 space-y-3 border-t border-line pt-6 text-[15px] text-fg">
                  <li class="flex items-start gap-2.5"><span class="font-mono text-accent">&bull;</span>Both Batch 014 editions</li>
                  <li class="flex items-start gap-2.5"><span class="font-mono text-accent">&bull;</span>Solid walnut catch-all tray</li>
                  <li class="flex items-start gap-2.5"><span class="font-mono text-accent">&bull;</span>Two wool pads</li>
                  <li class="flex items-start gap-2.5"><span class="font-mono text-accent">&bull;</span>Priority insured shipping</li>
                </ul>
              </div>

              <a
                href="mailto:orders@alderandgear.com?subject=Reserve%20Vespera%2001%20Studio%20Pair"
                class="mt-8 inline-flex w-full items-center justify-center rounded-xs border border-fg px-5 py-3.5 text-[14px] font-medium text-fg transition-colors hover:bg-bg"
              >
                Reserve Studio Pair &mdash; $275
              </a>
            </div>
          </div>

          <p class="mt-8 text-center font-mono text-[12px] text-muted">
            30-day desk trial. Free US shipping &middot; $22 flat-rate international DHL Express.
          </p>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "reviews",
    name: "Owner notes",
    html: `
      <div class="border-b border-line py-16 md:py-24">
        <div class="mx-auto max-w-[1320px] px-4 sm:px-6">
          <div class="mb-12 max-w-2xl">
            <p class="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-accent sm:text-[12px]">
              04 / Owner Notes
            </p>
            <h2 class="font-display text-[32px] font-semibold leading-[1.12] text-fg sm:text-[42px]">
              Used daily by people who guard their hours.
            </h2>
          </div>

          <div class="grid grid-cols-1 gap-6 md:grid-cols-3">
            <blockquote class="flex flex-col justify-between border border-line bg-surface p-7">
              <p class="font-display text-[19px] italic leading-[1.5] text-fg sm:text-[20px]">
                &ldquo;I keep my phone in the hallway now. Two 50-minute winds in the morning get me through structural drawings faster than four hours of tab-switching.&rdquo;
              </p>
              <footer class="mt-6 border-t border-line pt-5">
                <p class="text-[14px] font-medium text-fg">Hannah Lindqvist</p>
                <p class="mt-1 font-mono text-[11px] text-muted">Principal Architect, Minneapolis &middot; Batch 009</p>
              </footer>
            </blockquote>

            <blockquote class="flex flex-col justify-between border border-line bg-surface p-7">
              <p class="font-display text-[19px] italic leading-[1.5] text-fg sm:text-[20px]">
                &ldquo;The tick is quieter than a wall clock&mdash;more like a faint heartbeat&mdash;and the single bell at the end never startles me out of a sentence.&rdquo;
              </p>
              <footer class="mt-6 border-t border-line pt-5">
                <p class="text-[14px] font-medium text-fg">Devon Morales</p>
                <p class="mt-1 font-mono text-[11px] text-muted">Novelist, Toronto &middot; Batch 011</p>
              </footer>
            </blockquote>

            <blockquote class="flex flex-col justify-between border border-line bg-surface p-7">
              <p class="font-display text-[19px] italic leading-[1.5] text-fg sm:text-[20px]">
                &ldquo;Mine has darkened to the color of an old trumpet after fourteen months on the studio bench. Easily the heaviest, best-made thing I bought all year.&rdquo;
              </p>
              <footer class="mt-6 border-t border-line pt-5">
                <p class="text-[14px] font-medium text-fg">Keiko Sato</p>
                <p class="mt-1 font-mono text-[11px] text-muted">Industrial Designer, Austin &middot; Batch 006</p>
              </footer>
            </blockquote>
          </div>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "faq",
    name: "FAQ",
    html: `
      <div class="py-16 md:py-24">
        <div class="mx-auto max-w-[900px] px-4 sm:px-6">
          <div class="mb-10">
            <p class="mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-accent sm:text-[12px]">
              05 / Questions
            </p>
            <h2 class="font-display text-[32px] font-semibold leading-[1.12] text-fg sm:text-[42px]">
              Common questions.
            </h2>
          </div>

          <div class="divide-y divide-line border-y border-line">
            <details class="group py-5">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[20px] font-semibold text-fg transition-colors hover:text-accent sm:text-[22px] [&::-webkit-details-marker]:hidden">
                <span>How loud is the ticking?</span>
                <span class="shrink-0 font-mono text-[22px] leading-none text-accent transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p class="mt-3 pr-8 text-[16px] leading-[1.65] text-muted">
                Measured at 48 dB from 30 cm away, roughly the volume of a quiet library whisper. The inner brass housing is lined with a 1.5 mm cork acoustic collar.
              </p>
            </details>

            <details class="group py-5">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[20px] font-semibold text-fg transition-colors hover:text-accent sm:text-[22px] [&::-webkit-details-marker]:hidden">
                <span>Does it need batteries or winding maintenance?</span>
                <span class="shrink-0 font-mono text-[22px] leading-none text-accent transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p class="mt-3 pr-8 text-[16px] leading-[1.65] text-muted">
                No batteries ever. Twisting the bezel to set your minutes winds the mainspring automatically. The escapement is factory-lubricated for at least 10 years of daily use.
              </p>
            </details>

            <details class="group py-5">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[20px] font-semibold text-fg transition-colors hover:text-accent sm:text-[22px] [&::-webkit-details-marker]:hidden">
                <span>How accurate is a mechanical 60-minute timer?</span>
                <span class="shrink-0 font-mono text-[22px] leading-none text-accent transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p class="mt-3 pr-8 text-[16px] leading-[1.65] text-muted">
                Each movement is bench-regulated in our Portland shop to within &plusmn;1.5 seconds across a full 60-minute run.
              </p>
            </details>

            <details class="group py-5">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[20px] font-semibold text-fg transition-colors hover:text-accent sm:text-[22px] [&::-webkit-details-marker]:hidden">
                <span>Do you ship outside the United States?</span>
                <span class="shrink-0 font-mono text-[22px] leading-none text-accent transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p class="mt-3 pr-8 text-[16px] leading-[1.65] text-muted">
                Yes. We ship to Canada, the UK, the EU, Japan, and Australia via DHL Express for a flat $22 rate. Duties are shown transparently before dispatch.
              </p>
            </details>

            <details class="group py-5">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-[20px] font-semibold text-fg transition-colors hover:text-accent sm:text-[22px] [&::-webkit-details-marker]:hidden">
                <span>What does the 10-year guarantee cover?</span>
                <span class="shrink-0 font-mono text-[22px] leading-none text-accent transition-transform duration-200 group-open:rotate-45">+</span>
              </summary>
              <p class="mt-3 pr-8 text-[16px] leading-[1.65] text-muted">
                If the escapement drifts, the bell loses resonance, or any internal spring fails within 10 years of purchase, mail it back to Portland and we repair or replace it free of charge.
              </p>
            </details>
          </div>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "cta",
    name: "Final CTA & footer",
    html: `
      <div>
        <div class="mx-auto max-w-[1320px] px-4 pb-16 sm:px-6">
          <div class="flex flex-col justify-between gap-8 border border-line bg-surface px-6 py-12 sm:p-14 md:flex-row md:items-center">
            <div>
              <h2 class="font-display text-[30px] font-semibold leading-[1.1] text-fg sm:text-[42px]">
                Wind it once. Get an hour back.
              </h2>
              <p class="mt-3 text-[16px] text-muted">
                Batch 014 closes when the last 34 units are claimed.
              </p>
            </div>
            <a
              href="#editions"
              class="inline-flex shrink-0 items-center justify-center rounded-xs bg-accent px-7 py-4 text-[14px] font-medium text-on-accent transition-opacity hover:opacity-90"
            >
              Choose Your Edition &uarr;
            </a>
          </div>
        </div>

        <footer class="border-t border-line bg-bg">
          <div class="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-4 px-4 py-8 font-mono text-[11px] text-muted sm:px-6 sm:text-[12px] md:flex-row md:items-center">
            <div class="space-y-1">
              <p>Alder &amp; Gear Co. &middot; 1420 SE Water Ave, Suite 2B, Portland, OR 97214</p>
              <p>&copy; 2027 Alder &amp; Gear Co.</p>
            </div>
            <div class="flex flex-wrap items-center gap-6">
              <a href="mailto:hello@alderandgear.com" class="transition-colors hover:text-fg">hello@alderandgear.com</a>
              <a href="#header" class="font-medium text-accent transition-colors hover:text-fg">Back to top &uarr;</a>
            </div>
          </div>
        </footer>
      </div>
    `,
  });

  return site;
}
