"use client";

import { useState, useEffect } from "react";
import styles from "./Nav.module.css";
import { trackEvent } from "@/lib/analytics";

export default function Nav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [overHero, setOverHero] = useState(true);

  useEffect(() => {
    // The nav takes the hero's coral tint while it sits over the hero,
    // and switches back to cream once the hero has scrolled under it.
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
      const hero = document.getElementById("hero");
      setOverHero(hero ? hero.getBoundingClientRect().bottom > 64 : false);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const close = () => setMenuOpen(false);

  const trackNav = (label: string, location: "nav_desktop" | "nav_mobile") => {
    trackEvent("cta_click", { cta_label: label, cta_location: location });
  };

  return (
    <nav
      className={`${styles.nav} ${scrolled ? styles.scrolled : ""} ${overHero ? styles.overHero : ""}`}
    >
      <div className={`container ${styles.inner}`}>
        <div className={styles.brand}>
          <a
            href="#hero"
            className={styles.wordmark}
            onClick={() => {
              close();
              // The wordmark is shared; label it by which nav is showing
              // (hamburger below 1200px, matching Nav.module.css).
              trackNav(
                "wordmark",
                window.matchMedia("(max-width: 1199px)").matches
                  ? "nav_mobile"
                  : "nav_desktop",
              );
            }}
          >
            Laura Harris
          </a>
          <span className={styles.divider} aria-hidden="true" />
          <span className={styles.tagline} aria-hidden="true">
            Fractional Product Leader
          </span>
        </div>

        {/* Desktop links */}
        <ul className={styles.links} data-analytics-location="nav_desktop">
          <li>
            <a href="#fit" onClick={() => trackNav("fit", "nav_desktop")}>
              Fit
            </a>
          </li>
          <li>
            <a href="#process" onClick={() => trackNav("process", "nav_desktop")}>
              Process
            </a>
          </li>
          <li>
            <a href="#work" onClick={() => trackNav("work", "nav_desktop")}>
              Work
            </a>
          </li>
          <li>
            <a href="#faq" onClick={() => trackNav("faq", "nav_desktop")}>
              FAQ
            </a>
          </li>
          <li>
            <a href="#references" onClick={() => trackNav("references", "nav_desktop")}>
              References
            </a>
          </li>
          <li>
            <a
              href="#book"
              className={styles.ctaButton}
              onClick={() => trackNav("lets_chat", "nav_desktop")}
            >
              Let&apos;s chat
            </a>
          </li>
        </ul>

        {/* Mobile hamburger */}
        <button
          className={styles.hamburger}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
        >
          <span className={menuOpen ? styles.barOpen1 : styles.bar} />
          <span className={menuOpen ? styles.barOpen2 : styles.bar} />
          <span className={menuOpen ? styles.barOpen3 : styles.bar} />
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className={styles.drawer} data-analytics-location="nav_mobile">
          <ul>
            <li>
              <a
                href="#fit"
                onClick={() => {
                  close();
                  trackNav("fit", "nav_mobile");
                }}
              >
                Fit
              </a>
            </li>
            <li>
              <a
                href="#process"
                onClick={() => {
                  close();
                  trackNav("process", "nav_mobile");
                }}
              >
                Process
              </a>
            </li>
            <li>
              <a
                href="#work"
                onClick={() => {
                  close();
                  trackNav("work", "nav_mobile");
                }}
              >
                Work
              </a>
            </li>
            <li>
              <a
                href="#faq"
                onClick={() => {
                  close();
                  trackNav("faq", "nav_mobile");
                }}
              >
                FAQ
              </a>
            </li>
            <li>
              <a
                href="#references"
                onClick={() => {
                  close();
                  trackNav("references", "nav_mobile");
                }}
              >
                References
              </a>
            </li>
            <li>
              <a
                href="#book"
                className={styles.ctaButton}
                onClick={() => {
                  close();
                  trackNav("lets_chat", "nav_mobile");
                }}
              >
                Let&apos;s chat
              </a>
            </li>
          </ul>
        </div>
      )}
    </nav>
  );
}
