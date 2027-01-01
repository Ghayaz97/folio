import { Suspense } from "react";
import Link from "next/link";
import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/nextjs";
import { TeamSwitcher } from "./components/team-switcher";
import {
  GitHubIcon,
  InstagramFillIcon,
  InstagramIcon,
  LinkedInIcon,
  ResumeIcon,
} from "./icons";
import { PromptForm } from "./prompt-form";
import styles from "./page.module.css";

function Vortex({ id }: { id: string }) {
  const hole = `${id}-hole`;
  const soft = `${id}-soft`;
  const softer = `${id}-softer`;

  return (
    <svg
      className={styles.vortex}
      viewBox="0 0 1000 900"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={hole} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#020A05" />
          <stop offset=".55" stopColor="#03110A" stopOpacity=".9" />
          <stop offset="1" stopColor="#03110A" stopOpacity="0" />
        </radialGradient>
        <filter id={soft} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id={softer} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="18" />
        </filter>
      </defs>
      <g transform="translate(560 430) rotate(-28)" fill="none">
        <ellipse
          rx="470"
          ry="330"
          stroke="#1E7A3F"
          strokeOpacity=".55"
          strokeWidth="70"
          filter={`url(#${softer})`}
        />
        <ellipse
          rx="400"
          ry="280"
          stroke="#2FB35B"
          strokeOpacity=".5"
          strokeWidth="40"
          filter={`url(#${soft})`}
        />
        <ellipse
          rx="340"
          ry="238"
          stroke="#7BEA98"
          strokeOpacity=".45"
          strokeWidth="10"
          filter={`url(#${soft})`}
        />
        <ellipse
          rx="300"
          ry="208"
          stroke="#B9F7C6"
          strokeOpacity=".35"
          strokeWidth="2"
        />
        <ellipse
          rx="262"
          ry="182"
          stroke="#5FD982"
          strokeOpacity=".5"
          strokeWidth="22"
          filter={`url(#${soft})`}
        />
        <ellipse
          rx="215"
          ry="150"
          stroke="#C9FAD2"
          strokeOpacity=".25"
          strokeWidth="1.5"
          strokeDasharray="2 9"
        />
        <ellipse
          rx="180"
          ry="126"
          stroke="#2A9E52"
          strokeOpacity=".6"
          strokeWidth="30"
          filter={`url(#${soft})`}
        />
        <ellipse
          rx="140"
          ry="98"
          stroke="#9BF0B0"
          strokeOpacity=".3"
          strokeWidth="1.5"
        />
        <ellipse rx="170" ry="120" fill={`url(#${hole})`} />
        <path
          d="M-520 40 C -300 -260, 260 -330, 520 -60"
          stroke="#C9FAD2"
          strokeOpacity=".22"
          strokeWidth="1.5"
        />
        <path
          d="M-480 140 C -220 -120, 300 -200, 500 40"
          stroke="#C9FAD2"
          strokeOpacity=".14"
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}

type Star = {
  left: number;
  top: number;
  opacity: number;
  big: boolean;
};

function createStars(count: number): Star[] {
  let seed = count * 7;
  const rnd = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  return Array.from({ length: count }, () => {
    const left = rnd() * 100;
    const top = rnd() * 70;
    const z = rnd();

    return {
      left,
      top,
      opacity: Number((0.25 + z * 0.6).toFixed(2)),
      big: z > 0.9,
    };
  });
}

function Stars({ count }: { count: number }) {
  return (
    <div className={styles.stars}>
      {createStars(count).map((star, index) => (
        <i
          key={index}
          style={{
            left: `${star.left}%`,
            top: `${star.top}%`,
            opacity: star.opacity,
            ...(star.big ? { width: 3, height: 3 } : {}),
          }}
        />
      ))}
    </div>
  );
}

const FAQS = [
  {
    question: "Do I need to know how to code?",
    answer:
      "No. You paste your resume, pick a template, and edit by clicking or by asking. Developers can still fine-tune every detail.",
  },
  {
    question: "Can I change the design later?",
    answer:
      "Yes. Ask the AI to restyle it in a new direction, or change colors and fonts yourself. Your content stays.",
  },
  {
    question: "Will it look good on phones?",
    answer:
      "Yes. Every template is built for mobile first, and you see the mobile version next to desktop while you edit.",
  },
  {
    question: "Can I use my LinkedIn profile?",
    answer:
      "Yes. Copy the text from your LinkedIn profile and paste it in. We never log in to your account or scrape it.",
  },
  {
    question: "What does the AI actually change?",
    answer:
      "It writes and rewrites the sections of your page. Every change is checked before it's saved, and you can undo any of it.",
  },
  {
    question: "What happens when I run out of AI edits?",
    answer:
      "Your site stays live and you can keep editing by hand. AI edits reset every month, or you can upgrade to Pro.",
  },
];

export default function Home() {
  return (
    <>
      {/* ============ Hero ============ */}
      <header className={`${styles.night} ${styles.hero}`}>
        <div className={styles.sky} aria-hidden="true">
          <Vortex id="hero" />
          <Stars count={70} />
          <div className={styles.moon} />
        </div>
        <div className={styles.wrap}>
          <nav className={styles.nav} aria-label="Main">
            <a className={styles.logo} href="#">
              <i />
              Folio
            </a>
            <div className={styles.links}>
              <a href="#features">Features</a>
              <a href="#templates">Templates</a>
              <a href="#pricing">Pricing</a>
              <a href="#faq">FAQ</a>
            </div>
            <div className={styles.right}>
              <Suspense>
                <Show when="signed-out">
                  <SignInButton>
                    <button type="button" className={styles.txt}>
                      Log in
                    </button>
                  </SignInButton>
                  <SignUpButton>
                    <button
                      type="button"
                      className={`${styles.pill} ${styles.ghostD}`}
                    >
                      Create your site
                    </button>
                  </SignUpButton>
                </Show>
                <Show when="signed-in">
                  <Link
                    href="/dashboard"
                    className={`${styles.pill} ${styles.ghostD}`}
                  >
                    Dashboard
                  </Link>
                  <TeamSwitcher tone="dark" />
                  <UserButton />
                </Show>
              </Suspense>
            </div>
          </nav>
          <div className={styles.heroIn}>
            <h1>
              Describe it. Get a site <em>people remember.</em>
            </h1>
            <p className={styles.sub}>
              A portfolio, a landing page or a link page. Describe it in a few
              sentences and get a designed site in minutes. Change anything by
              asking or by editing it yourself, then share one link everywhere.
            </p>
            <PromptForm />
          </div>
          <div className={styles.shared}>
            <span className={styles.l}>One link for</span>
            <b>
              <LinkedInIcon />
              LinkedIn
            </b>
            <b>
              <GitHubIcon />
              GitHub
            </b>
            <b>
              <InstagramIcon />
              Instagram
            </b>
            <b>
              <ResumeIcon />
              Your resume
            </b>
          </div>
        </div>
        <div className={styles.mist} />
      </header>

      {/* ============ Features ============ */}
      <section className={styles.sec} id="features">
        <div className={styles.wrap}>
          <span className={styles.eyebrow}>What you get</span>
          <h2 className={styles.h2}>
            From a few sentences to a site <em>you’re proud of</em>
          </h2>
          <p className={styles.lead}>
            The AI writes the first draft. You make it yours, by asking or by
            hand. Nothing ever looks broken, on any screen.
          </p>
          <div className={styles.bento}>
            <article className={styles.cx}>
              <div className={styles.hd}>
                <span className={styles.ic}>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z" />
                    <path d="M14 3v5h5" />
                  </svg>
                </span>
                <h3>Start from a few sentences</h3>
              </div>
              <p>
                Describe yourself or your product, or paste your resume. The AI
                picks the sections your site needs.
              </p>
              <div className={`${styles.art} ${styles.imp}`}>
                <div className={styles.doc}>
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
                <span className={styles.arrow}>→</span>
                <div className={styles.fields}>
                  <span>Name</span>
                  <span>3 roles</span>
                  <span>8 skills</span>
                  <span>4 repos</span>
                  <span>Bio</span>
                </div>
              </div>
            </article>

            <article className={styles.cx}>
              <div className={styles.hd}>
                <span className={styles.ic}>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z" />
                  </svg>
                </span>
                <h3>Change it by asking</h3>
              </div>
              <p>
                “Make my name bigger.” “Center the intro.” The AI changes only
                what you asked, and you can undo it.
              </p>
              <div className={`${styles.art} ${styles.chat}`}>
                <div className={styles.bub}>Make my name bigger</div>
                <div className={styles.chg}>
                  <div>
                    <span>1 change</span>
                    <span style={{ color: "var(--green)" }}>Undo</span>
                  </div>
                  <div>Name: size 104 → 125</div>
                </div>
              </div>
            </article>

            <article className={styles.cx}>
              <div className={styles.hd}>
                <span className={styles.ic}>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 4l7 17 2.5-7.5L21 11z" />
                  </svg>
                </span>
                <h3>Or style anything by hand</h3>
              </div>
              <p>
                Click any element to change its size, font, color, spacing or
                corners. Double-click to edit text.
              </p>
              <div className={styles.art}>
                <div className={`${styles.canvasx} ${styles.land}`}>
                  <span className={styles.nm}>Maya Okafor</span>
                  <span className={styles.bd}>424 × 99</span>
                </div>
                <div className={styles.insx}>
                  <b>Typography</b>
                  <span>
                    Size <strong>104</strong>
                  </span>
                  <span>
                    Weight <strong>400</strong>
                  </span>
                </div>
              </div>
            </article>

            <article className={styles.cx} id="templates">
              <div className={styles.hd}>
                <span className={styles.ic}>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="3" width="7" height="9" rx="1.5" />
                    <rect x="14" y="3" width="7" height="5" rx="1.5" />
                    <rect x="14" y="12" width="7" height="9" rx="1.5" />
                    <rect x="3" y="16" width="7" height="5" rx="1.5" />
                  </svg>
                </span>
                <h3>Designed around you</h3>
              </div>
              <p>
                The AI designs every page for who it’s for, so a developer’s
                portfolio and a coffee app’s landing page don’t look alike.
              </p>
              <div className={`${styles.art} ${styles.tpls}`}>
                <div className={`${styles.tp} ${styles.paper}`}>
                  <b>Maya Okafor</b>
                  <i />
                  <i style={{ width: "70%" }} />
                  <div className={styles.blk} />
                </div>
                <div className={`${styles.tp} ${styles.grid}`}>
                  <b>Maya Okafor</b>
                  <i />
                  <i style={{ width: "60%" }} />
                  <div className={styles.blk} />
                </div>
                <div className={`${styles.tp} ${styles.studio}`}>
                  <b>
                    Maya
                    <br />
                    Okafor
                  </b>
                  <i />
                  <div className={styles.blk} />
                </div>
              </div>
            </article>

            <article className={styles.cx}>
              <div className={styles.hd}>
                <span className={styles.ic}>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="2" y="4" width="15" height="11" rx="2" />
                    <rect x="16" y="9" width="6" height="11" rx="1.5" />
                    <path d="M6 19h7" />
                  </svg>
                </span>
                <h3>Right on every screen</h3>
              </div>
              <p>
                Desktop and mobile side by side while you edit. Most visitors
                open your link on a phone.
              </p>
              <div className={`${styles.art} ${styles.devs}`}>
                <div className={`${styles.mon} ${styles.land}`} />
                <div className={`${styles.phone} ${styles.land}`} />
              </div>
            </article>

            <article className={styles.cx}>
              <div className={styles.hd}>
                <span className={styles.ic}>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1" />
                    <path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />
                  </svg>
                </span>
                <h3>One link, everywhere</h3>
              </div>
              <p>
                Publish in one click. Each share link is tagged, so you can see
                if views came from LinkedIn or GitHub.
              </p>
              <div className={`${styles.art} ${styles.share}`}>
                <div className={styles.urlp}>
                  folio.site/maya{" "}
                  <Link
                    className={`${styles.pill} ${styles.green}`}
                    href="/sign-up"
                prefetch={false}
                  >
                    Publish
                  </Link>
                </div>
                <div className={styles.chipsx}>
                  <span>
                    <LinkedInIcon />
                  </span>
                  <span>
                    <GitHubIcon />
                  </span>
                  <span>
                    <InstagramFillIcon />
                  </span>
                  <span>
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path
                        d="M4 12h16M12 4v16"
                        transform="rotate(45 12 12)"
                      />
                    </svg>
                  </span>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* ============ Pricing ============ */}
      <section className={styles.pricing} id="pricing">
        <div
          className={`${styles.sec} ${styles.wrap}`}
          style={{ paddingBottom: 0, position: "relative", zIndex: 2 }}
        >
          <span className={styles.eyebrow}>Pricing</span>
          <h2 className={styles.h2}>
            Free to start. <em>Pro when it counts.</em>
          </h2>
          <p className={styles.lead}>
            Build and publish for free. Upgrade when you want more AI help and
            the full picture of who visits.
          </p>
          <div className={styles.plans}>
            <div className={`${styles.plan} ${styles.free}`}>
              <span className={styles.pic}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3l8 4.5-8 4.5-8-4.5z" />
                  <path d="M4 12l8 4.5 8-4.5" />
                  <path d="M4 16.5L12 21l8-4.5" />
                </svg>
              </span>
              <h3>Free</h3>
              <p className={styles.what}>
                Everything you need to get a great site live.
              </p>
              <div className={styles.price}>
                $0<small>forever</small>
              </div>
              <ul>
                <li>Unlimited one-page sites</li>
                <li>10 AI edits a month</li>
                <li>Unlimited edits by hand</li>
                <li>Visitor stats for the last 7 days</li>
              </ul>
              <Link
                className={`${styles.pill} ${styles.light}`}
                href="/sign-up"
                prefetch={false}
              >
                Start for free
              </Link>
            </div>
            <div className={`${styles.plan} ${styles.pro}`}>
              <span className={styles.badge}>Most popular</span>
              <span className={styles.moon} />
              <span className={styles.pic}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
                </svg>
              </span>
              <h3>Pro</h3>
              <p className={styles.what}>
                For when you’re actively job hunting.
              </p>
              <div className={styles.price}>
                $9<small>a month</small>
              </div>
              <ul>
                <li>200 AI edits a month</li>
                <li>Full visitor history, by source</li>
                <li>Remove the “Made with Folio” badge</li>
              </ul>
              <Link
                className={`${styles.pill} ${styles.lime}`}
                href="/pricing"
                prefetch={false}
              >
                Go Pro <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
        <svg
          className={styles.hills}
          viewBox="0 0 1440 300"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="h1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#9FD8AC" />
              <stop offset="1" stopColor="#5DB474" />
            </linearGradient>
            <linearGradient id="h2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#4FA868" />
              <stop offset="1" stopColor="#1F6B39" />
            </linearGradient>
            <linearGradient id="h3" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2C7F47" />
              <stop offset="1" stopColor="#0E3F20" />
            </linearGradient>
            <filter id="hb">
              <feGaussianBlur stdDeviation="3" />
            </filter>
          </defs>
          <path
            d="M0 170 C 160 110, 300 150, 420 120 S 700 60, 860 120 S 1180 90, 1300 130 S 1440 110, 1440 110 V300 H0Z"
            fill="url(#h1)"
            opacity=".55"
            filter="url(#hb)"
          />
          <path
            d="M0 210 C 120 160, 260 200, 380 170 S 620 120, 760 180 S 1040 150, 1180 190 S 1380 160, 1440 180 V300 H0Z"
            fill="url(#h2)"
            opacity=".85"
          />
          <path
            d="M0 250 C 180 215, 340 245, 520 230 S 860 200, 1020 240 S 1300 225, 1440 240 V300 H0Z"
            fill="url(#h3)"
          />
        </svg>
      </section>

      {/* ============ FAQ ============ */}
      <section className={styles.sec} id="faq">
        <div className={`${styles.wrap} ${styles.faq}`}>
          <div>
            <span className={styles.eyebrow}>FAQ</span>
            <h2 className={styles.h2}>
              Questions people ask before they start
            </h2>
            <p className={styles.intro}>
              Short answers. If yours isn’t here, ask us.
            </p>
            <div className={styles.help}>
              <span className={styles.ic}>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 13v-1a8 8 0 0116 0v1" />
                  <rect x="2" y="13" width="5" height="7" rx="2" />
                  <rect x="17" y="13" width="5" height="7" rx="2" />
                </svg>
              </span>
              <h3>Still stuck?</h3>
              <p>We answer every message, usually within a day.</p>
              <a
                className={`${styles.pill} ${styles.green}`}
                href="#"
              >
                Contact support
              </a>
            </div>
          </div>
          <div className={styles.qs}>
            {FAQS.map((faq, index) => (
              <details key={faq.question} open={index === 0}>
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ============ Final CTA ============ */}
      <footer className={`${styles.night} ${styles.final}`}>
        <div className={styles.sky} aria-hidden="true">
          <Vortex id="final" />
          <Stars count={60} />
          <div className={styles.moon} />
        </div>
        <div className={styles.wrap}>
          <span className={styles.eyebrow}>Ready when you are</span>
          <h2>
            Someone’s about to <em>look you up.</em>
          </h2>
          <p className={styles.sub}>
            Give them something worth finding. It takes about five minutes.
          </p>
          <div className={styles.ctas}>
            <Link
              className={`${styles.pill} ${styles.lime}`}
              href="/sign-up"
                prefetch={false}
            >
              Build my site <span aria-hidden="true">→</span>
            </Link>
            <a
              className={`${styles.pill} ${styles.ghostD}`}
              href="#features"
            >
              See how it works
            </a>
          </div>
          <div className={styles.perks}>
            <span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M13 2L4 14h7l-1 8 9-12h-7z" />
              </svg>
              Live in minutes
            </span>
            <span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M16 18l6-6-6-6M8 6l-6 6 6 6" />
              </svg>
              No code needed
            </span>
            <span>
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <rect x="2" y="4" width="15" height="11" rx="2" />
                <rect x="16" y="9" width="6" height="11" rx="1.5" />
              </svg>
              Great on every screen
            </span>
          </div>
          <div className={styles.foot}>
            <a className={styles.logo} href="#">
              <i />
              Folio
            </a>
            <span>© 2026 Folio</span>
            <nav>
              <a href="#features">Features</a>
              <a href="#pricing">Pricing</a>
              <a href="#faq">FAQ</a>
              <a href="#">Privacy</a>
              <a href="#">Terms</a>
            </nav>
          </div>
        </div>
      </footer>
    </>
  );
}
