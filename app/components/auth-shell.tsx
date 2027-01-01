import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./auth-shell.module.css";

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
    const top = rnd() * 75;
    const z = rnd();

    return {
      left,
      top,
      opacity: Number((0.25 + z * 0.6).toFixed(2)),
      big: z > 0.9,
    };
  });
}

const STARS = createStars(70);

export const AUTH_CLERK_APPEARANCE = {
  variables: {
    colorPrimary: "#228549",
    colorPrimaryForeground: "#ffffff",
    colorBackground: "#111a14",
    colorForeground: "#f3f7f2",
    colorMutedForeground: "#94a69a",
    colorMuted: "#0d1510",
    colorNeutral: "#f3f7f2",
    colorInput: "#0c140f",
    colorInputForeground: "#f3f7f2",
    colorBorder: "rgba(255, 255, 255, 0.10)",
    colorRing: "rgba(71, 224, 123, 0.45)",
    borderRadius: "0.75rem",
    fontFamily: "var(--sans)",
  },
  elements: {
    cardBox: {
      boxShadow:
        "0 30px 80px rgba(0, 0, 0, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.08)",
      borderRadius: "1rem",
    },
    card: {
      backgroundColor: "rgba(17, 26, 20, 0.94)",
      backdropFilter: "blur(16px)",
      border: "none",
      boxShadow: "none",
    },
    headerTitle: {
      color: "#f3f7f2",
    },
    headerSubtitle: {
      color: "#94a69a",
    },
    socialButtonsBlockButton: {
      backgroundColor: "#17221b",
      border: "1px solid rgba(255, 255, 255, 0.12)",
      color: "#f3f7f2",
    },
    socialButtonsBlockButtonText: {
      color: "#f3f7f2",
    },
    dividerLine: {
      backgroundColor: "rgba(255, 255, 255, 0.10)",
    },
    dividerText: {
      color: "#94a69a",
    },
    formFieldLabel: {
      color: "#d9e6dc",
    },
    formFieldInput: {
      backgroundColor: "#0c140f",
      borderColor: "rgba(255, 255, 255, 0.12)",
      color: "#f3f7f2",
    },
    formButtonPrimary: {
      backgroundColor: "#228549",
      color: "#ffffff",
      fontWeight: "600",
      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.16)",
    },
    footer: {
      background: "#0d1510",
      borderTop: "1px solid rgba(255, 255, 255, 0.08)",
    },
    footerAction: {
      backgroundColor: "transparent",
    },
    footerActionText: {
      color: "#94a69a",
    },
    footerActionLink: {
      color: "#47e07b",
    },
  },
} as const;

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className={styles.shell}>
      <div className={styles.sky} aria-hidden="true">
        <svg className={styles.vortex} viewBox="0 0 1000 900">
          <defs>
            <radialGradient id="auth-hole" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#020A05" />
              <stop offset=".55" stopColor="#03110A" stopOpacity=".9" />
              <stop offset="1" stopColor="#03110A" stopOpacity="0" />
            </radialGradient>
            <filter
              id="auth-soft"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
              <feGaussianBlur stdDeviation="7" />
            </filter>
            <filter
              id="auth-softer"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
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
              filter="url(#auth-softer)"
            />
            <ellipse
              rx="400"
              ry="280"
              stroke="#2FB35B"
              strokeOpacity=".5"
              strokeWidth="40"
              filter="url(#auth-soft)"
            />
            <ellipse
              rx="340"
              ry="238"
              stroke="#7BEA98"
              strokeOpacity=".45"
              strokeWidth="10"
              filter="url(#auth-soft)"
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
              filter="url(#auth-soft)"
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
              filter="url(#auth-soft)"
            />
            <ellipse
              rx="140"
              ry="98"
              stroke="#9BF0B0"
              strokeOpacity=".3"
              strokeWidth="1.5"
            />
            <ellipse rx="170" ry="120" fill="url(#auth-hole)" />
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
        <div className={styles.stars}>
          {STARS.map((star, index) => (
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
        <div className={styles.moon} />
      </div>

      <div className={styles.content}>
        <header className="w-full max-w-5xl mx-auto px-6 py-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-serif text-2xl font-medium tracking-tight text-[#f3f7f2] no-underline hover:opacity-90 transition-opacity"
          >
            <span
              aria-hidden="true"
              className="relative inline-block w-[22px] h-[22px] rounded-[7px] bg-gradient-to-br from-[#239c55] to-[#0b3a1e] shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
            >
              <span className="absolute right-1 top-1 w-[7px] h-[7px] rounded-full bg-lime shadow-[0_0_8px_var(--lime)]" />
            </span>
            Folio
          </Link>
          <Link
            href="/"
            className="text-sm text-white/75 hover:text-white transition-colors no-underline"
          >
            Back to home
          </Link>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center px-4 pb-16">
          {children}
        </div>
      </div>
    </main>
  );
}
