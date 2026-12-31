import { addSection, createSite, updateTheme } from "./mutations";
import { THEME_PRESETS, type SiteDocument, type ThemePresetId } from "./types";

/**
 * Hand-written sample portfolio (Maya Okafor) built exclusively through the
 * shared site mutation functions and styled with Tailwind CSS + theme tokens.
 */
export function createSamplePortfolio(
  preset: ThemePresetId = "paper",
): SiteDocument {
  let site = createSite({
    page: {
      title: "Maya Okafor — Frontend Engineer",
      description:
        "Frontend engineer based in Lisbon building fast, accessible interfaces and design systems.",
      lang: "en",
      showBadge: true,
    },
    theme: THEME_PRESETS.paper,
  });

  site = addSection(site, {
    id: "header",
    name: "Header",
    html: `
      <header class="border-b border-line/80 bg-bg/90">
        <div class="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-5">
          <a href="#hero" class="font-display text-lg font-medium tracking-tight text-fg">
            Maya Okafor
          </a>
          <nav aria-label="Primary" class="hidden items-center gap-7 text-sm text-muted sm:flex">
            <a href="#work" class="transition-colors hover:text-fg">Work</a>
            <a href="#about" class="transition-colors hover:text-fg">About</a>
            <a href="#experience" class="transition-colors hover:text-fg">Experience</a>
            <a href="#contact" class="transition-colors hover:text-fg">Contact</a>
          </nav>
          <a
            href="mailto:maya@okafor.dev"
            class="inline-flex items-center rounded-full bg-fg px-4 py-2 text-xs font-semibold text-bg transition-opacity hover:opacity-85"
          >
            Get in touch
          </a>
        </div>
      </header>
    `,
  });

  site = addSection(site, {
    id: "hero",
    name: "Hero",
    html: `
      <div class="mx-auto max-w-5xl px-6 pb-16 pt-16 sm:pt-24">
        <div class="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-fg">
          <span class="inline-block h-2 w-2 rounded-full bg-accent" aria-hidden="true"></span>
          Open to frontend leadership roles · Lisbon &amp; remote
        </div>

        <h1 class="mt-7 max-w-4xl font-display text-5xl font-normal leading-[0.98] tracking-tight text-fg sm:text-7xl">
          I build fast, <em class="italic text-accent">accessible</em> interfaces for products people use every day.
        </h1>

        <p class="mt-6 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">
          Frontend engineer with five years shipping design systems and high-traffic web apps.
          Currently leading the web team at Northwind, obsessed with focus states, empty states,
          and the 200 ms that make a click feel instant.
        </p>

        <div class="mt-9 flex flex-wrap items-center gap-3">
          <a
            href="mailto:maya@okafor.dev"
            class="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent transition-opacity hover:opacity-90"
          >
            Start a conversation <span aria-hidden="true">→</span>
          </a>
          <a
            href="#work"
            class="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-6 py-3 text-sm font-semibold text-fg transition-colors hover:border-fg/30"
          >
            See selected work
          </a>
        </div>

        <dl class="mt-14 grid grid-cols-1 gap-4 border-t border-line pt-8 sm:grid-cols-3">
          <div class="rounded-2xl border border-line bg-surface p-5">
            <dt class="text-xs font-medium uppercase tracking-wider text-muted">Experience</dt>
            <dd class="mt-2 font-display text-3xl font-medium tracking-tight text-fg">5 yrs</dd>
            <p class="mt-1 text-sm text-muted">Building product UI &amp; web platforms</p>
          </div>
          <div class="rounded-2xl border border-line bg-surface p-5">
            <dt class="text-xs font-medium uppercase tracking-wider text-muted">Design systems</dt>
            <dd class="mt-2 font-display text-3xl font-medium tracking-tight text-fg">6 teams</dd>
            <p class="mt-1 text-sm text-muted">Shipping daily on my component library</p>
          </div>
          <div class="rounded-2xl border border-line bg-surface p-5">
            <dt class="text-xs font-medium uppercase tracking-wider text-muted">Open source</dt>
            <dd class="mt-2 font-display text-3xl font-medium tracking-tight text-fg">2.3k</dd>
            <p class="mt-1 text-sm text-muted">GitHub stars across side projects</p>
          </div>
        </dl>
      </div>
    `,
  });

  site = addSection(site, {
    id: "work",
    name: "Selected work",
    html: `
      <div class="mx-auto max-w-5xl border-t border-line px-6 py-16 sm:py-20">
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p class="text-xs font-semibold uppercase tracking-widest text-accent">Portfolio</p>
            <h2 class="mt-2 font-display text-3xl font-normal tracking-tight text-fg sm:text-5xl">
              Selected work
            </h2>
          </div>
          <p class="text-sm text-muted">04 shipped projects · 2023 – 2026</p>
        </div>

        <div class="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <article class="flex flex-col justify-between rounded-3xl border border-line bg-surface p-6 transition-colors hover:border-fg/25">
            <div>
              <div class="flex aspect-[16/10] flex-col justify-between rounded-2xl bg-accent p-5 text-on-accent">
                <div class="flex items-center justify-between text-xs font-medium opacity-80">
                  <span>NORTHWIND · CHECKOUT</span>
                  <span>2026</span>
                </div>
                <div>
                  <p class="font-display text-3xl leading-none">3.1 s → 1.4 s</p>
                  <p class="mt-1 text-xs opacity-85">Median checkout load time</p>
                </div>
              </div>
              <div class="mt-5 flex items-baseline justify-between gap-3">
                <h3 class="font-display text-2xl font-medium tracking-tight text-fg">Checkout rebuild</h3>
                <span class="text-xs text-muted">2026</span>
              </div>
              <p class="mt-2 text-sm leading-relaxed text-muted">
                Rewrote Northwind’s multi-currency checkout in React and cut median load time in half while improving keyboard navigation across every payment step.
              </p>
            </div>
            <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div class="flex flex-wrap gap-2">
                <span class="rounded-full bg-bg px-3 py-1 text-xs font-medium text-fg">React</span>
                <span class="rounded-full bg-bg px-3 py-1 text-xs font-medium text-fg">Performance</span>
              </div>
              <a href="https://checkout.example.com" target="_blank" class="text-xs font-semibold text-fg underline underline-offset-4 hover:text-accent">
                View live ↗
              </a>
            </div>
          </article>

          <article class="flex flex-col justify-between rounded-3xl border border-line bg-surface p-6 transition-colors hover:border-fg/25">
            <div>
              <div class="flex aspect-[16/10] flex-col justify-between rounded-2xl border border-line bg-bg p-5 text-fg">
                <div class="flex items-center justify-between text-xs font-medium text-muted">
                  <span>TIDE UI · TOKENS</span>
                  <span>2025</span>
                </div>
                <div class="flex flex-wrap gap-2">
                  <span class="rounded-full bg-fg px-3 py-1 text-xs font-semibold text-bg">Primary</span>
                  <span class="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-on-accent">Accent</span>
                  <span class="rounded-full border border-line px-3 py-1 text-xs font-medium text-fg">Outline</span>
                </div>
              </div>
              <div class="mt-5 flex items-baseline justify-between gap-3">
                <h3 class="font-display text-2xl font-medium tracking-tight text-fg">Tide design system</h3>
                <span class="text-xs text-muted">2025</span>
              </div>
              <p class="mt-2 text-sm leading-relaxed text-muted">
                Token-based component library used by six product teams, complete with WCAG AA contrast checks, full ARIA patterns, and zero-runtime CSS tokens.
              </p>
            </div>
            <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div class="flex flex-wrap gap-2">
                <span class="rounded-full bg-bg px-3 py-1 text-xs font-medium text-fg">Design systems</span>
                <span class="rounded-full bg-bg px-3 py-1 text-xs font-medium text-fg">TypeScript</span>
              </div>
              <div class="flex items-center gap-4 text-xs font-semibold text-fg">
                <a href="https://tide.example.com" target="_blank" class="underline underline-offset-4 hover:text-accent">View live ↗</a>
                <a href="https://github.com/mayaokafor/tide" target="_blank" class="underline underline-offset-4 hover:text-accent">Code ↗</a>
              </div>
            </div>
          </article>

          <article class="flex flex-col justify-between rounded-3xl border border-line bg-surface p-6 transition-colors hover:border-fg/25">
            <div>
              <div class="flex aspect-[16/10] flex-col justify-between rounded-2xl bg-fg p-5 text-bg">
                <div class="flex items-center justify-between text-xs font-medium opacity-70">
                  <span>QUIET HOURS · DESKTOP</span>
                  <span>2024</span>
                </div>
                <div>
                  <p class="font-display text-2xl leading-tight">2,300+ GitHub stars</p>
                  <p class="mt-1 text-xs opacity-75">Automatic deep-work muting for Slack</p>
                </div>
              </div>
              <div class="mt-5 flex items-baseline justify-between gap-3">
                <h3 class="font-display text-2xl font-medium tracking-tight text-fg">Quiet Hours</h3>
                <span class="text-xs text-muted">2024</span>
              </div>
              <p class="mt-2 text-sm leading-relaxed text-muted">
                A small open-source macOS menu bar app that silences Slack notifications whenever your calendar enters a focus block.
              </p>
            </div>
            <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div class="flex flex-wrap gap-2">
                <span class="rounded-full bg-bg px-3 py-1 text-xs font-medium text-fg">Open source</span>
                <span class="rounded-full bg-bg px-3 py-1 text-xs font-medium text-fg">Electron</span>
              </div>
              <a href="https://github.com/mayaokafor/quiet-hours" target="_blank" class="text-xs font-semibold text-fg underline underline-offset-4 hover:text-accent">
                Code ↗
              </a>
            </div>
          </article>

          <article class="flex flex-col justify-between rounded-3xl border border-line bg-surface p-6 transition-colors hover:border-fg/25">
            <div>
              <div class="flex aspect-[16/10] flex-col justify-between rounded-2xl border border-line bg-bg p-5 text-fg">
                <div class="flex items-center justify-between text-xs font-medium text-muted">
                  <span>LISBON TRANSIT · LIVE</span>
                  <span>2023</span>
                </div>
                <div class="space-y-1.5 text-xs">
                  <div class="flex items-center justify-between rounded-lg bg-surface px-3 py-1.5">
                    <span class="font-semibold">28E · Martim Moniz</span>
                    <span class="font-semibold text-accent">2 min</span>
                  </div>
                  <div class="flex items-center justify-between rounded-lg bg-surface px-3 py-1.5">
                    <span class="font-semibold">Verde · Cais do Sodré</span>
                    <span class="text-muted">4 min</span>
                  </div>
                </div>
              </div>
              <div class="mt-5 flex items-baseline justify-between gap-3">
                <h3 class="font-display text-2xl font-medium tracking-tight text-fg">Lisbon Transit Live</h3>
                <span class="text-xs text-muted">2023</span>
              </div>
              <p class="mt-2 text-sm leading-relaxed text-muted">
                Real-time tram and metro arrivals on a single distraction-free screen. Built over a rainy weekend in Lisbon and still used daily by commuters.
              </p>
            </div>
            <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div class="flex flex-wrap gap-2">
                <span class="rounded-full bg-bg px-3 py-1 text-xs font-medium text-fg">Next.js</span>
                <span class="rounded-full bg-bg px-3 py-1 text-xs font-medium text-fg">Maps</span>
              </div>
              <div class="flex items-center gap-4 text-xs font-semibold text-fg">
                <a href="https://transit.example.com" target="_blank" class="underline underline-offset-4 hover:text-accent">View live ↗</a>
                <a href="https://github.com/mayaokafor/transit" target="_blank" class="underline underline-offset-4 hover:text-accent">Code ↗</a>
              </div>
            </div>
          </article>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "about",
    name: "About",
    html: `
      <div class="mx-auto max-w-5xl border-t border-line px-6 py-16 sm:py-20">
        <div class="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div class="md:col-span-5">
            <p class="text-xs font-semibold uppercase tracking-widest text-accent">About</p>
            <h2 class="mt-2 font-display text-3xl font-normal tracking-tight text-fg sm:text-4xl">
              Craft in the details people feel, not just see.
            </h2>
          </div>
          <div class="space-y-5 md:col-span-7">
            <p class="text-base leading-relaxed text-fg/90 sm:text-lg">
              Five years building design systems and product UI. I lead the web team at Northwind,
              where I rebuilt the checkout and cut load time in half. I care about the details people
              feel but never notice: focus states, empty states, and the 200 ms that make a click feel instant.
            </p>
            <div>
              <h3 class="text-xs font-semibold uppercase tracking-widest text-muted">Toolkit</h3>
              <ul class="mt-3 flex flex-wrap gap-2">
                <li class="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-fg">React</li>
                <li class="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-fg">TypeScript</li>
                <li class="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-fg">Next.js</li>
                <li class="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-fg">Tailwind CSS</li>
                <li class="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-fg">Accessibility</li>
                <li class="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-fg">Design systems</li>
                <li class="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-fg">Figma</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "experience",
    name: "Experience",
    html: `
      <div class="mx-auto max-w-5xl border-t border-line px-6 py-16 sm:py-20">
        <p class="text-xs font-semibold uppercase tracking-widest text-accent">Experience</p>
        <h2 class="mt-2 font-display text-3xl font-normal tracking-tight text-fg sm:text-4xl">
          Where I’ve worked
        </h2>

        <ol class="mt-8 divide-y divide-line border-y border-line">
          <li class="flex flex-col justify-between gap-2 py-6 sm:flex-row sm:items-baseline">
            <div class="sm:w-1/3">
              <p class="font-display text-xl font-medium text-fg">Northwind</p>
            </div>
            <div class="sm:w-1/3">
              <p class="text-sm text-muted">Lead frontend engineer</p>
            </div>
            <div class="sm:w-1/3 sm:text-right">
              <p class="text-sm text-muted">2024 – now</p>
            </div>
          </li>
          <li class="flex flex-col justify-between gap-2 py-6 sm:flex-row sm:items-baseline">
            <div class="sm:w-1/3">
              <p class="font-display text-xl font-medium text-fg">Halcyon Labs</p>
            </div>
            <div class="sm:w-1/3">
              <p class="text-sm text-muted">Frontend engineer</p>
            </div>
            <div class="sm:w-1/3 sm:text-right">
              <p class="text-sm text-muted">2021 – 2024</p>
            </div>
          </li>
          <li class="flex flex-col justify-between gap-2 py-6 sm:flex-row sm:items-baseline">
            <div class="sm:w-1/3">
              <p class="font-display text-xl font-medium text-fg">Freelance</p>
            </div>
            <div class="sm:w-1/3">
              <p class="text-sm text-muted">Web developer</p>
            </div>
            <div class="sm:w-1/3 sm:text-right">
              <p class="text-sm text-muted">2019 – 2021</p>
            </div>
          </li>
        </ol>
      </div>
    `,
  });

  site = addSection(site, {
    id: "contact",
    name: "Contact",
    html: `
      <div class="mx-auto max-w-5xl px-6 pb-16 pt-4 sm:pb-24">
        <div class="rounded-3xl bg-accent p-8 text-on-accent sm:p-14">
          <p class="text-xs font-semibold uppercase tracking-widest opacity-80">Let’s work together</p>
          <h2 class="mt-3 max-w-2xl font-display text-3xl font-normal leading-tight tracking-tight sm:text-5xl">
            Have a product or design system you want to make feel effortless?
          </h2>
          <div class="mt-8 flex flex-wrap items-center justify-between gap-6 border-t border-on-accent/20 pt-6">
            <a
              href="mailto:maya@okafor.dev"
              class="font-display text-2xl underline underline-offset-4 transition-opacity hover:opacity-80 sm:text-3xl"
            >
              maya@okafor.dev
            </a>
            <ul class="flex flex-wrap items-center gap-6 text-sm font-medium">
              <li>
                <a href="https://github.com/mayaokafor" target="_blank" class="underline-offset-4 hover:underline">
                  GitHub ↗
                </a>
              </li>
              <li>
                <a href="https://linkedin.com/in/mayaokafor" target="_blank" class="underline-offset-4 hover:underline">
                  LinkedIn ↗
                </a>
              </li>
              <li>
                <a href="https://instagram.com/maya.builds" target="_blank" class="underline-offset-4 hover:underline">
                  Instagram ↗
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    `,
  });

  if (preset !== "paper") {
    site = updateTheme(site, THEME_PRESETS[preset]);
  }

  return site;
}
