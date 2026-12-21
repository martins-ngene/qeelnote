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
                  "https://developer.atlassian.com/console/install/75d6af5b-ea0d-4695-a2d2-8ef92a92053b?signature=AYABeMrX53pN0PaiXB74x1FYkxUAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB2YKVmKwjG%2BFGpQxjcz6mVgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDAzeP9pzST5r7mm%2FRgIBEIA7l1WgmN%2FoOgtV%2BLOYt7aAVippcrcRPO23rYMQddyI3fOLi%2Fv4dQZAaVi0wSVHiytxOzhfcAUDwUMahXYAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgH1iZg5t7qtk7ILwF3nZCz2AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMa9RduWvOxY%2BKJEifAgEQgDviaZhYicx2TXfI6%2FY%2FObM9a6QqW4NGK6RzOcU704nXwiIIlWRSwIgcA%2F444iMbDBi4L5%2FXfM3wDfuSbAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAbZ8zGERrBG8fAELUwd1s0EAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy0OsxFSI4IL2qEzjUCARCAOwsqHNO81HLAJU9kCCXoTiIWyLj56PybTj5%2FhP9v77nVg2jHtmpAcUsCHDYlCh%2FygKOVUiwdYtMOu4tiAgAAAAAMAAAQAAAAAAAAAAAAAAAAADq70CbbiFxeFvFgttdFLcT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKLOhb9CyN%2FWoyzx1KD7U%2BHX%2FMq0SRk2LnhwzFFI4VcG7%2B4GuUYorzlap8XA%2FlbFnvi9cM5egCQed23mXdMvtWfubI%3D&product=confluence&product=jira"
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
