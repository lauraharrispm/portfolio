import styles from "./FounderSituations.module.css";

const situations = [
  {
    title: "Product is a side hustle",
    points: [
      "You’re still the product manager, in whatever hours are left.",
      "Your engineers are deciding what to build because nobody else has time to.",
    ],
  },
  {
    title: "Your funnel is leaking",
    points: [
      "People reach the price or insurance question and leave.",
      "Others sign up, then drop off before they ever get to the good part.",
    ],
  },
  {
    title: "Waiting is costing you",
    points: [
      "Growth has to materialize before your next raise.",
      "You need a senior product leader, but a full-time hire takes months.",
    ],
  },
];

// Keep a final word from wrapping onto a line on its own, including in Firefox.
function keepLastWords(text: string) {
  return text.replace(/ (\S+)$/, "\u00a0$1");
}

export default function FounderSituations() {
  return (
    <section id="services" className={styles.section} aria-labelledby="situations-heading">
      <div className="container">
        <h2 id="situations-heading" className={styles.heading}>
          When founders bring me&nbsp;in
        </h2>
        <div className={styles.grid}>
          {situations.map(({ title, points }) => (
            <article className={styles.card} key={title}>
              <h3>{keepLastWords(title)}</h3>
              <ul>
                {points.map((point) => <li key={point}>{keepLastWords(point)}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
