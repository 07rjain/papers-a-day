import { learningOrder } from "@/content/catalog";
import { readingTitle } from "@/content/format";
import Link from "next/link";
import { StudyStatus } from "@/components/study/progress";
import { Lessons } from "./Lessons";

export const metadata = {
  title: "Day 0 · AI foundations",
  description: "Explore how computers learn from examples and predict words in five beginner experiments.",
};

export default function Foundations() {
  const [first] = learningOrder();
  return (
    <article className="paper">
      <p className="kicker"><Link href="/">All papers</Link> · Day 0</p>
      <h1>AI foundations</h1>
      <p className="lede">
        How does a computer learn to finish a sentence? Watch five short videos and try each idea yourself. You can also skip straight to the experiments. All the numbers are made up for practice.
        You won’t need code or advanced math.
      </p>
      <Lessons />
      <StudyStatus slug="foundations" />
      <p>{first.leadIn}</p>
      <nav className="paper-nav" aria-label="Reading path">
        <Link href="/glossary">Review the glossary</Link>
        <Link className="next" href={`/papers/${first.slug}`}>
          <span className="label">Day {first.number}</span>
          <span className="dest">{readingTitle(first)}</span>
        </Link>
      </nav>
    </article>
  );
}
