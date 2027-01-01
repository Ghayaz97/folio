import { addSection, createSite } from "../mutations";
import type { SiteDocument } from "../types";

/**
 * Link-in-Bio starter template — Forno da Rua (Weekend Sourdough Micro-Bakery,
 * Alfama, Lisbon).
 *
 * Adapted from `docs/templates/code (2).html` into Folio's `SiteDocument`
 * format using semantic theme tokens and app-hosted images in
 * `/templates/link-in-bio/`.
 */
export function createLinkInBioTemplate(): SiteDocument {
  let site = createSite({
    page: {
      title: "Forno da Rua — Weekend Sourdough Micro-Bakery · Alfama, Lisbon",
      description:
        "Wood-fired sourdough, brown-butter cardamom knots & filter coffee served from a 14 m² window in Alfama, Lisbon.",
      lang: "en",
      ogImage: "/templates/link-in-bio/bento-sourdough.jpg",
      showBadge: true,
    },
    theme: {
      bg: "#FBF4EC",
      surface: "#FFF9F2",
      fg: "#1B3B6F",
      muted: "#6E5F54",
      line: "#1B3B6F",
      accent: "#D94E28",
      displayFont: "Syne",
      bodyFont: "DM Sans",
      corners: "sharp",
    },
  });

  site = addSection(site, {
    id: "header",
    name: "Jump bar",
    html: `
      <header class="sticky top-0 z-50 border-b-2 border-line/15 bg-bg/95 backdrop-blur-sm">
        <nav aria-label="Jump to section" class="mx-auto flex max-w-[520px] items-center justify-between gap-2 px-4 py-2.5">
          <a
            href="#links"
            class="flex-1 rounded-full border-2 border-line bg-surface px-2.5 py-2 text-center text-[12px] font-bold text-fg transition-colors hover:bg-fg hover:text-surface"
          >
            Links
          </a>
          <a
            href="#saturday-menu"
            class="flex-1 rounded-full border-2 border-line bg-surface px-2.5 py-2 text-center text-[12px] font-bold text-fg transition-colors hover:bg-fg hover:text-surface"
          >
            Menu
          </a>
          <a
            href="#workshops"
            class="flex-1 rounded-full border-2 border-line bg-surface px-2.5 py-2 text-center text-[12px] font-bold text-fg transition-colors hover:bg-fg hover:text-surface"
          >
            Workshops
          </a>
          <a
            href="#find-us"
            class="flex-1 rounded-full border-2 border-line bg-surface px-2.5 py-2 text-center text-[12px] font-bold text-fg transition-colors hover:bg-fg hover:text-surface"
          >
            Find Us
          </a>
        </nav>
      </header>
    `,
  });

  site = addSection(site, {
    id: "profile",
    name: "Profile",
    html: `
      <div class="mx-auto max-w-[520px] px-4 pb-1 pt-9 text-center">
        <div class="relative mb-5 inline-block">
          <div class="mx-auto h-24 w-24 overflow-hidden rounded-full border-2 border-line bg-surface shadow-[4px_4px_0_var(--line)]">
            <img
              src="/templates/link-in-bio/avatar-soraia.jpg"
              alt="Baker Soraia Mendes smiling warmly in her flour-dusted Alfama micro-bakery"
              class="h-full w-full object-cover object-center"
            >
          </div>
          <span class="absolute -bottom-2.5 left-1/2 -translate-x-1/2 -rotate-3 whitespace-nowrap border-2 border-line bg-accent px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-on-accent shadow-[2px_2px_0_var(--line)]">
            OPEN SAT 08:30–13:00
          </span>
        </div>

        <h1 class="font-display text-[32px] font-extrabold leading-[1.05] tracking-[-0.02em] text-fg">
          Forno da Rua
        </h1>
        <p class="mt-1.5 text-[13px] font-medium text-muted">
          @fornodarua.lisboa &middot; Baked by Soraia Mendes
        </p>
        <p class="mx-auto mt-3 max-w-[420px] text-[15px] leading-[1.5] text-fg/90">
          Wood-fired sourdough, brown-butter cardamom knots &amp; filter coffee served from a 14 m&sup2; window in Alfama, Lisbon.
        </p>
        <p class="mt-2 text-[15px] font-semibold italic leading-tight text-accent">
          psst &mdash; Saturday loaves usually sell out by 11:30!
        </p>

        <div class="mt-4 flex flex-wrap items-center justify-center gap-2">
          <a
            href="https://instagram.com"
            target="_blank"
            class="inline-flex min-h-[36px] items-center rounded-full border-2 border-line bg-surface px-3.5 py-2 text-[12px] font-bold text-fg shadow-[2px_2px_0_var(--line)] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
          >
            Instagram
          </a>
          <a
            href="https://substack.com"
            target="_blank"
            class="inline-flex min-h-[36px] items-center rounded-full border-2 border-line bg-surface px-3.5 py-2 text-[12px] font-bold text-fg shadow-[2px_2px_0_var(--line)] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
          >
            Substack
          </a>
          <a
            href="https://open.spotify.com"
            target="_blank"
            class="inline-flex min-h-[36px] items-center rounded-full border-2 border-line bg-surface px-3.5 py-2 text-[12px] font-bold text-fg shadow-[2px_2px_0_var(--line)] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
          >
            Spotify
          </a>
          <a
            href="mailto:ola@fornodarua.pt"
            class="inline-flex min-h-[36px] items-center rounded-full border-2 border-line bg-surface px-3.5 py-2 text-[12px] font-bold text-fg shadow-[2px_2px_0_var(--line)] transition-all hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
          >
            Email
          </a>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "links",
    name: "Featured & links",
    html: `
      <div class="mx-auto max-w-[520px] space-y-6 px-4 pt-6">
        <a
          href="mailto:ola@fornodarua.pt?subject=May%2016%20Bake%20Box%20Pre-Order"
          class="block border-2 border-line bg-fg p-5 text-surface shadow-[4px_4px_0_var(--accent)] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_var(--accent)]"
        >
          <div class="mb-3 flex items-center justify-between gap-2">
            <span class="bg-accent px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-on-accent">
              THIS SATURDAY &middot; 40 BOXES
            </span>
            <span class="font-display text-[22px] font-bold leading-none text-surface">
              &euro;24
            </span>
          </div>
          <h2 class="font-display text-[22px] font-bold leading-[1.15] text-surface">
            Pre-order the May 16 Bake Box &rarr;
          </h2>
          <p class="mt-2 text-[14px] leading-[1.48] text-surface/85">
            2 country sourdough loaves, 2 cardamom knots &amp; 1 jar of Algarve fig jam. Window pickup 09:00–12:30.
          </p>
        </a>

        <div class="grid grid-cols-2 gap-3">
          <a
            href="mailto:ola@fornodarua.pt?subject=Sourdough%20Starter%20Zine%20Order"
            class="group flex flex-col overflow-hidden border-2 border-line bg-surface shadow-[4px_4px_0_var(--line)] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
          >
            <div class="relative aspect-[4/5] w-full overflow-hidden border-b-2 border-line bg-bg">
              <img
                src="/templates/link-in-bio/bento-sourdough.jpg"
                alt="Crusty wood-fired country sourdough loaves dusted with flour on a wooden peel"
                class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              >
              <span class="absolute right-2 top-2 border border-surface/30 bg-fg px-2 py-0.5 font-display text-[12px] font-bold text-surface">
                &euro;6
              </span>
            </div>
            <div class="p-3">
              <h3 class="text-[14px] font-bold leading-[1.25] text-fg">Sourdough Starter Zine</h3>
              <p class="mt-0.5 text-[12px] text-muted">28-page PDF guide</p>
            </div>
          </a>

          <a
            href="https://open.spotify.com"
            target="_blank"
            class="group flex flex-col overflow-hidden border-2 border-line bg-surface shadow-[4px_4px_0_var(--line)] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
          >
            <div class="relative aspect-[4/5] w-full overflow-hidden border-b-2 border-line bg-bg">
              <img
                src="/templates/link-in-bio/bento-pastries.jpg"
                alt="Freshly baked golden pastries and rustic loaves beside warm morning bakery coffee"
                class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              >
              <span class="absolute right-2 top-2 border border-line bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-on-accent">
                PLAYLIST
              </span>
            </div>
            <div class="p-3">
              <h3 class="text-[14px] font-bold leading-[1.25] text-fg">04:00 AM Bakehouse Vol. 9</h3>
              <p class="mt-0.5 text-[12px] text-muted">42 tracks &middot; 2h 48m on Spotify</p>
            </div>
          </a>
        </div>

        <div class="space-y-3">
          <a
            href="https://substack.com"
            target="_blank"
            class="flex min-h-[68px] items-center gap-3.5 border-2 border-line bg-surface p-3.5 shadow-[4px_4px_0_var(--line)] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center bg-fg font-display text-[14px] font-bold text-surface">
              01
            </span>
            <div class="min-w-0 flex-1">
              <h3 class="text-[15px] font-bold leading-[1.25] text-fg">Weekly Crumb Dispatch (Substack)</h3>
              <p class="mt-0.5 text-[12.5px] leading-[1.35] text-muted">
                Free Sunday fermentation notes &amp; recipes &middot; 4,820 readers
              </p>
            </div>
            <span class="shrink-0 text-[18px] font-bold text-accent" aria-hidden="true">&rarr;</span>
          </a>

          <a
            href="mailto:ola@fornodarua.pt?subject=Wholesale%20Inquiry%20for%20Lisbon%20Cafe"
            class="flex min-h-[68px] items-center gap-3.5 border-2 border-line bg-surface p-3.5 shadow-[4px_4px_0_var(--line)] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center bg-fg font-display text-[14px] font-bold text-surface">
              02
            </span>
            <div class="min-w-0 flex-1">
              <h3 class="text-[15px] font-bold leading-[1.25] text-fg">Wholesale for Lisbon Caf&eacute;s</h3>
              <p class="mt-0.5 text-[12.5px] leading-[1.35] text-muted">
                Minimum 15 loaves &middot; Tue, Thu &amp; Sat morning bicycle delivery
              </p>
            </div>
            <span class="shrink-0 text-[18px] font-bold text-accent" aria-hidden="true">&rarr;</span>
          </a>

          <a
            href="mailto:ola@fornodarua.pt?subject=Linen%20Bread%20Bag%20Order"
            class="flex min-h-[68px] items-center gap-3.5 border-2 border-line bg-surface p-3.5 shadow-[4px_4px_0_var(--line)] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center bg-fg font-display text-[14px] font-bold text-surface">
              03
            </span>
            <div class="min-w-0 flex-1">
              <h3 class="text-[15px] font-bold leading-[1.25] text-fg">Heavyweight Linen Bread Bag &mdash; &euro;18</h3>
              <p class="mt-0.5 text-[12.5px] leading-[1.35] text-muted">
                Woven in Guimar&atilde;es from raw Portuguese flax &middot; Fits a 1 kg boule
              </p>
            </div>
            <span class="shrink-0 text-[18px] font-bold text-accent" aria-hidden="true">&rarr;</span>
          </a>

          <a
            href="mailto:ola@fornodarua.pt?subject=Private%20Sunday%20Pastry%20Table"
            class="flex min-h-[68px] items-center gap-3.5 border-2 border-line bg-surface p-3.5 shadow-[4px_4px_0_var(--line)] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
          >
            <span class="flex h-10 w-10 shrink-0 items-center justify-center bg-fg font-display text-[14px] font-bold text-surface">
              04
            </span>
            <div class="min-w-0 flex-1">
              <h3 class="text-[15px] font-bold leading-[1.25] text-fg">Private Sunday Pastry Table &mdash; from &euro;260</h3>
              <p class="mt-0.5 text-[12.5px] leading-[1.35] text-muted">
                Seated morning spread for 8–14 guests in our Alfama courtyard
              </p>
            </div>
            <span class="shrink-0 text-[18px] font-bold text-accent" aria-hidden="true">&rarr;</span>
          </a>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "saturday-menu",
    name: "Saturday menu",
    html: `
      <div class="mx-auto max-w-[520px] px-4 pt-6">
        <div class="border-2 border-line bg-surface p-5 shadow-[4px_4px_0_var(--line)]">
          <div class="flex items-center justify-between gap-3 border-b-2 border-dashed border-line/50 pb-3.5">
            <h2 class="font-display text-[20px] font-bold leading-none text-fg">
              Saturday Window Menu
            </h2>
            <span class="shrink-0 bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-on-accent">
              MAY 16
            </span>
          </div>

          <ul class="space-y-3 py-4 text-[14px] text-fg">
            <li class="flex items-baseline gap-2">
              <span class="shrink-0 font-medium">Country Sourdough Boule (850 g)</span>
              <span class="flex-1 border-b border-dotted border-line/50"></span>
              <span class="shrink-0 font-bold text-fg">&euro;6.50</span>
            </li>
            <li class="flex items-baseline gap-2">
              <span class="shrink-0 font-medium">Toasted Sesame &amp; Rye Batard</span>
              <span class="flex-1 border-b border-dotted border-line/50"></span>
              <span class="shrink-0 font-bold text-fg">&euro;7.00</span>
            </li>
            <li class="flex items-baseline gap-2">
              <span class="shrink-0 font-medium">Brown-Butter Cardamom Knot</span>
              <span class="flex-1 border-b border-dotted border-line/50"></span>
              <span class="shrink-0 font-bold text-fg">&euro;3.80</span>
            </li>
            <li class="flex items-baseline gap-2">
              <span class="shrink-0 font-medium">Burnt Basque Cheesecake Slice</span>
              <span class="flex-1 border-b border-dotted border-line/50"></span>
              <span class="shrink-0 font-bold text-fg">&euro;5.20</span>
            </li>
            <li class="flex items-baseline gap-2">
              <span class="shrink-0 font-medium">Batch Brew Filter Coffee (Comoba Roast)</span>
              <span class="flex-1 border-b border-dotted border-line/50"></span>
              <span class="shrink-0 font-bold text-fg">&euro;3.00</span>
            </li>
          </ul>

          <p class="border-t-2 border-dashed border-line/50 pt-3 text-center text-[12px] text-muted">
            Card &amp; MB Way accepted &middot; Bring your own tote for &euro;0.50 off.
          </p>
        </div>
      </div>
    `,
  });

  site = addSection(site, {
    id: "workshops",
    name: "Workshops",
    html: `
      <div class="mx-auto max-w-[520px] space-y-3 px-4 pt-6">
        <div class="flex items-baseline justify-between gap-2 px-0.5">
          <h2 class="font-display text-[22px] font-bold text-fg">
            Hands-On Workshops
          </h2>
          <span class="text-[15px] font-semibold italic text-accent">small groups!</span>
        </div>

        <a
          href="mailto:ola@fornodarua.pt?subject=May%2024%20Beginner%20Sourdough%20Workshop"
          class="flex items-stretch overflow-hidden border-2 border-line bg-surface shadow-[4px_4px_0_var(--line)] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
        >
          <div class="flex w-[92px] shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-line bg-bg px-2 py-3 text-center">
            <span class="font-display text-[14px] font-bold leading-tight text-fg">MAY 24</span>
            <span class="mt-1 text-[10px] font-bold tracking-[0.04em] text-muted">SAT 14:30</span>
          </div>
          <div class="flex min-w-0 flex-1 items-center justify-between gap-2 p-3">
            <div class="min-w-0">
              <h3 class="text-[14px] font-bold leading-[1.25] text-fg">Beginner Sourdough &amp; Shaping</h3>
              <p class="mt-0.5 text-[12px] text-muted">3 hours &middot; Take home dough &amp; starter</p>
            </div>
            <div class="shrink-0 text-right">
              <p class="font-display text-[18px] font-bold leading-none text-fg">&euro;65</p>
              <p class="mt-1 whitespace-nowrap text-[10px] font-bold text-accent">3 seats left</p>
            </div>
          </div>
        </a>

        <a
          href="mailto:ola@fornodarua.pt?subject=Jun%2008%20Laminated%20Viennoiserie%20Workshop"
          class="flex items-stretch overflow-hidden border-2 border-line bg-surface shadow-[4px_4px_0_var(--line)] transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-none"
        >
          <div class="flex w-[92px] shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-line bg-bg px-2 py-3 text-center">
            <span class="font-display text-[14px] font-bold leading-tight text-fg">JUN 08</span>
            <span class="mt-1 text-[10px] font-bold tracking-[0.04em] text-muted">SUN 10:00</span>
          </div>
          <div class="flex min-w-0 flex-1 items-center justify-between gap-2 p-3">
            <div class="min-w-0">
              <h3 class="text-[14px] font-bold leading-[1.25] text-fg">Laminated Viennoiserie Morning</h3>
              <p class="mt-0.5 text-[12px] text-muted">4 hours &middot; Croissants &amp; cardamom knots</p>
            </div>
            <div class="shrink-0 text-right">
              <p class="font-display text-[18px] font-bold leading-none text-fg">&euro;85</p>
              <p class="mt-1 whitespace-nowrap text-[10px] font-bold text-fg">6 seats left</p>
            </div>
          </div>
        </a>
      </div>
    `,
  });

  site = addSection(site, {
    id: "find-us",
    name: "Find us & footer",
    html: `
      <div class="mx-auto max-w-[520px] space-y-6 px-4 pb-12 pt-6">
        <div class="border-2 border-line bg-surface p-5 shadow-[4px_4px_0_var(--line)]">
          <h2 class="font-display text-[22px] font-bold text-fg">
            Find the Window
          </h2>
          <div class="mt-3 space-y-2 text-[14px] leading-[1.5] text-fg">
            <p class="font-medium">Beco do Esp&iacute;rito Santo 14, Alfama, 1100-222 Lisboa</p>
            <p class="text-muted">Tram 28 &rarr; Largo das Portas do Sol (3-minute walk downhill)</p>
            <p class="text-muted">Saturdays 08:30–13:00 (or until the racks are empty)</p>
          </div>

          <div class="mt-4 grid grid-cols-1 gap-2.5 border-t-2 border-line/15 pt-4 sm:grid-cols-2">
            <a
              href="https://maps.google.com/?q=Beco+do+Espirito+Santo+14+Lisboa"
              target="_blank"
              class="inline-flex min-h-[48px] items-center justify-center border-2 border-line bg-fg px-4 py-2.5 text-[13px] font-bold text-surface transition-opacity hover:opacity-90"
            >
              Open in Google Maps &nearr;
            </a>
            <a
              href="mailto:ola@fornodarua.pt"
              class="inline-flex min-h-[48px] items-center justify-center border-2 border-line bg-bg px-4 py-2.5 text-[13px] font-bold text-fg transition-colors hover:bg-fg hover:text-surface"
            >
              ola@fornodarua.pt
            </a>
          </div>
        </div>

        <footer class="space-y-2 pb-4 pt-2 text-center">
          <p class="text-[12px] text-muted">
            &copy; 2027 Forno da Rua &middot; Alfama, Lisboa
          </p>
          <a href="#header" class="inline-block text-[12px] font-bold text-fg transition-colors hover:text-accent">
            &uarr; Back to top
          </a>
        </footer>
      </div>
    `,
  });

  return site;
}
