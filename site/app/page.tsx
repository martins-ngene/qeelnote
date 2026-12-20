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
              <a href={process.env.NEXT_PUBLIC_INSTALL_URL || "/docs/setup"}>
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
