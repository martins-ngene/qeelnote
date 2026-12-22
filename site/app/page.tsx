"use client";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import Home from "./views/Home";
import styles from "./views/MobileMenu.module.css";

export default function Landing() {
  const [width, setWidth] = useState(1280);
  const [dark, setDark] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    function measure() {
      setWidth(document.documentElement.clientWidth);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(document.documentElement);
    const frame = requestAnimationFrame(() => {
      measure();
      setDark(
        localStorage.theme
          ? localStorage.theme === "dark"
          : matchMedia("(prefers-color-scheme: dark)").matches,
      );
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.dark = String(dark);
  }, [dark]);
  const mobile = width < 960;
  const theme = (
    <button
      aria-label="Dark mode"
      aria-pressed={dark}
      onClick={() => {
        localStorage.theme = dark ? "light" : "dark";
        setDark(!dark);
      }}
    >
      {dark ? "☀" : "☾"}
    </button>
  );
  return (
    <>
      {mobile ? (
        <header className="phone-header">
          <Link href="/" className="face-Space_Grotesk">
            Qeelnote.
          </Link>
          {theme}
          <button
            aria-label="Open navigation"
            onClick={() => menu.current?.showModal()}
          >
            ☰
          </button>
          <dialog
            ref={menu}
            className={styles.drawer}
            id="mobile-menu"
            aria-label="Navigation"
            onClick={(e) => {
              if (e.target === e.currentTarget) menu.current?.close();
            }}
          >
            <header>
              <strong>Qeelnote.</strong>
              <button
                aria-label="Close navigation"
                onClick={() => menu.current?.close()}
              >
                ×
              </button>
            </header>
            <nav onClick={() => menu.current?.close()}>
              <h2>Product</h2>
              <a href="#how">How it works</a>
              <a href="#demo">Demo</a>
              <h2>Resources</h2>
              <Link href="/docs/setup">Setup guide</Link>
              <Link href="/docs/rovo">Ask Qeelnote</Link>
              <Link href="/docs/ai">AI & trust</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/support">Support</Link>
            </nav>
            <footer>
              <a
                href={
                  process.env.NEXT_PUBLIC_INSTALL_URL ||
                  "https://developer.atlassian.com/console/install/07698ecc-3ec8-4ee4-9176-d1c8b34b39e8?signature=AYABeMoomEAi2GcYhruFknfgnvIAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB337cKxFRax3w2GJflUU3IwAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDE1QzpZzlu%2BZiawB7wIBEIA7RdzUyP5APddVj7tOv72VwWyB7c12diJPPQ6X8AuL6S7qZBeN3wR1AME40SmyD0eVbm%2FlDkDyGk3SalkAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHVNWBuT7EU2eSCKvT6OVPrAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMOCwMSHsHaBs%2BNFhxAgEQgDuk7I88jrIvCFdGSSzyE6KtEPskQ89G04BFmLqMAMwNi5CD2CnkfDTTp5KO8JqfqYVwkD053CzjHn6JkgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAVggQ%2BA9EvU6OO6MdH3sZ8QAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAw9Gb91Ma7j7eirM%2BwCARCAOwj0DN2LYmtbLjBBJuF%2F0hEOUlcmPtDQXcKu8a148TEXtZren%2F2WzKA6GtI%2FWw7YoqvCLhfrVGoNBP3lAgAAAAAMAAAQAAAAAAAAAAAAAAAAAJU5sV%2Ffnj2tyKOT%2Fb%2FtaPH%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLgr%2BmpgNemN1q64mLyQR0i7L0lp2%2FBL99kcEHTpIRAmjAqshoysTX2pdMa14gMBLydumP0vmT%2Blp8nHKihmo5PiCI%3D&product=confluence&product=jira"
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                Install Qeelnote ↗
              </a>
            </footer>
          </dialog>
        </header>
      ) : (
        <div className="tools">{theme}</div>
      )}
      <main
        className="stage"
        style={mobile ? undefined : { width: 1280, zoom: width / 1280 }}
      >
        <Home key={String(mobile)} mobile={mobile} />
      </main>
    </>
  );
}
