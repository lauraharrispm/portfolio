"use client";

import { useEffect, useRef } from "react";
import { trackEvent } from "@/lib/analytics";
import { setupEngagementMenu } from "./engagement-menu-controls";
import styles from "./EngagementMenu.module.css";

function keepLastWords(text: string) {
  return text.replace(/ (\S+)$/, "\u00a0$1");
}

function Example({ id, children, caseStudy = false }: {
  id: string;
  children: string;
  caseStudy?: boolean;
}) {
  return (
    <>
      <button className={styles.mark} data-menu-mark type="button" aria-label="See an example"
        aria-expanded="false" aria-controls={`menu-example-${id}`} aria-haspopup="dialog">*</button>
      <span className={styles.pop} data-menu-pop id={`menu-example-${id}`} role="dialog"
        aria-label={`For example: ${id === "trial" ? "paid trial" : id === "roadmap" ? "build the roadmap" : "solve one problem"}`}>
        <span className={styles.exampleLabel}>For example</span>
        <span className={styles.exampleBody}>{keepLastWords(children)}</span>
        {caseStudy && <a href="#work-patient-intake">See the case study&nbsp;→</a>}
      </span>
    </>
  );
}

export default function EngagementMenu() {
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (sectionRef.current) return setupEngagementMenu(sectionRef.current);
  }, []);

  return (
    <section ref={sectionRef} id="how" className={styles.section} aria-labelledby="menu-heading">
      <div className={styles.pinbox} data-menu-pinbox>
        <h2 id="menu-heading" className={styles.heading}>How we’d work&nbsp;together</h2>
        <div className={styles.stage} data-menu-stage>
          <div className={styles.menu} data-menu>
            <div className={`${styles.panel} ${styles.left}`} data-menu-panel="0">
              <div className={styles.face} data-menu-face>
                <div className={styles.inner} data-menu-inner>
                  <p className={styles.course}>Appetizer</p>
                  <h3 className={styles.title}>Every engagement starts with a paid <span className={styles.nowrap}>2-week trial</span></h3>
                  <p className={styles.desc}>
                    I dig through your data and talk to your customers until the mess is clear, then define and prioritize the problems worth solving. If we’re not a fit, you keep the&nbsp;findings.
                    <Example id="trial" caseStudy>At a pediatric health startup, about a third of referred families dropped off on the first step. Digging in showed why: insurance questions they couldn’t answer, on a form that didn’t know what care they needed.</Example>
                  </p>
                  <div className={styles.bread}>
                    <h4 className={styles.dish}>Bread and butter, always&nbsp;included</h4>
                    <p>{keepLastWords("I prototype early, ship with your engineers, and measure what moved. Your team learns as we go, and I check everything before it reaches you, AI output included.")}</p>
                  </div>
                </div>
                <div className={styles.flash} aria-hidden="true" />
              </div>
              <div className={`${styles.face} ${styles.back}`} aria-hidden="true" />
            </div>

            <div className={`${styles.panel} ${styles.middle}`} data-menu-panel="1">
              <div className={styles.face} data-menu-face>
                <div className={styles.inner} data-menu-inner>
                  <p className={styles.course}>Mains</p>
                  <h3 className={styles.title}>Then pick what&nbsp;fits</h3>
                  <div className={styles.options}>
                    <div>
                      <h4 className={styles.dish}>Build the&nbsp;roadmap</h4>
                      <p className={styles.desc}>
                        I shape it with you, then deliver it, <span className={styles.nowrap}>1 to 3</span> days a week, usually for 2 months or&nbsp;more.
                        <Example id="roadmap">In a 10-week fractional engagement with a pediatric health startup, I built the roadmap with the cofounders: intake first, then the patient portal, for the most impact per engineering hour. Then I delivered both, with specs ready weeks before engineering needed them.</Example>
                      </p>
                    </div>
                    <p className={styles.or}>or</p>
                    <div>
                      <h4 className={styles.dish}>Solve one&nbsp;problem</h4>
                      <p className={styles.desc}>
                        You already know the problem. I take it on as a fixed-scope project, usually under 2&nbsp;months.
                        <Example id="one-problem">In a fractional engagement with a pediatric health startup, I took on one problem: referred families dropping off the intake form. The redesign shipped with one part-time engineer.</Example>
                      </p>
                    </div>
                  </div>
                  <blockquote className={styles.quoteBlock}>
                    <p className={styles.quote}>{keepLastWords("“She really gets the full picture and can translate and build on complex concepts effortlessly.”")}</p>
                    <cite className={styles.who}><a href="https://www.linkedin.com/in/baumanlaura" target="_blank" rel="noopener noreferrer">Lo Bauman</a></cite>
                  </blockquote>
                </div>
              </div>
            </div>

            <div className={`${styles.panel} ${styles.right}`} data-menu-panel="2">
              <div className={styles.face} data-menu-face>
                <div className={styles.inner} data-menu-inner>
                  <p className={styles.course}>Dessert</p>
                  <h3 className={styles.title}>Impact that compounds after we&nbsp;wrap</h3>
                  <p className={styles.desc}>{keepLastWords("The roadmap, specs, and metrics. Systems that keep running after I step back, like a growth review rhythm and a backlog your team can run. And help hiring your full-time PM when it’s time.")}</p>
                  <a className={styles.cta} href="#book" onClick={() => trackEvent("cta_click", { cta_label: "book_intro_call", cta_location: "menu" })}>
                    Book an intro call <span aria-hidden="true">→</span>
                  </a>
                </div>
                <div className={styles.flash} aria-hidden="true" />
              </div>
              <div className={`${styles.face} ${styles.back}`} aria-hidden="true" />
            </div>
          </div>
        </div>
        <nav className={styles.courses} aria-label="Menu courses">
          {["Appetizer", "Mains", "Dessert"].map((course, index) => (
            <button key={course} type="button" data-menu-dot={index} aria-label={course}
              aria-current={index === 0 ? "true" : "false"}>{course}</button>
          ))}
        </nav>
      </div>
    </section>
  );
}
