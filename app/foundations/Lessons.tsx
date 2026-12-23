"use client";

import { useState } from "react";
import { QuizSync } from "@/components/study/progress";
import styles from "./lessons.module.css";

function Choices({ options, selected, choose }: {
  options: string[];
  selected: number | null;
  choose: (index: number) => void;
}) {
  return (
    <div className={styles.choices}>
      {options.map((option, i) => (
        <button key={option} type="button" className={selected === i ? "k-btn primary" : "k-btn"}
          aria-pressed={selected === i} onClick={() => choose(i)}>{option}</button>
      ))}
    </div>
  );
}

function Rules() {
  const [sample, setSample] = useState(0);
  const messages = ["Free lunch with Dad", "Claim your prize now", "Free prize today"];
  const rule = messages[sample].includes("Free");
  const learned = messages[sample].includes("prize");
  return <>
    <p><strong>Artificial intelligence (AI)</strong> covers tasks like recognizing junk mail.
      You could write a rule to flag any message containing “free”. What happens when Dad invites you to lunch?</p>
    <p>With <strong>machine learning</strong>, you give the computer examples. Suppose it sees
      “Win a prize” and “Your prize awaits” marked as junk, and “Free tonight?” and “Lunch with Dad” marked as safe.
      A simple <strong>model</strong> might learn to flag “prize”. A model turns an input into a prediction.</p>
    <div className={styles.demo}>
      Try a new subject line.
      <Choices options={messages} selected={sample} choose={setSample} />
      <div aria-live="polite">
        Written rule (“free”) · <b>{rule ? "Junk" : "Safe"}</b><br />
        Learned pattern (“prize”) · <b>{learned ? "Junk" : "Safe"}</b>
        <p>{rule === learned ? "Both flag this one, for different reasons." :
          sample === 0 ? "The written rule would hide a family invitation." : "The learned pattern catches a message the written rule misses."}</p>
      </div>
    </div>
    <p>Both can get it wrong. Imagine an email about a school prize. We need to test predictions on fresh examples.</p>
  </>;
}

function Prices() {
  const [rate, setRate] = useState(50);
  const error = Math.abs(rate * 3 - 300);
  return <>
    <p>Imagine similar homes on one street. A two-room home sold for $200,000 and a three-room home for $300,000.
      Our model guesses a price by multiplying the number of rooms by one adjustable number, the price per room.
      We call that number a <strong>parameter</strong>.</p>
    <div className={styles.demo}>
      <label>Price per room · ${rate},000
        <input type="range" min="40" max="160" step="10" value={rate}
          onChange={e => setRate(Number(e.target.value))} />
      </label>
      <div aria-live="polite">
        <Bar label={`Guess · $${rate * 3},000`} percent={rate / 1.6} />
        <Bar label="Sale · $300,000" percent={62.5} />
        <p>Loss on the three-room home · <b>${(error * 1000).toLocaleString("en-US")}</b></p>
        {error ? `Try a ${rate < 100 ? "higher" : "lower"} price per room to close the gap.` :
          "Both sales fit! For four rooms we’d predict $400,000. A real sale could still surprise us."}
      </div>
    </div>
    <p><strong>Loss</strong> measures how far off a prediction is. Here we used the dollar gap.
      You just tried <strong>training</strong> by hand. In practice, software adjusts parameters to reduce loss across many examples.</p>
  </>;
}

function Bar({ label, percent }: { label: string; percent: number }) {
  return <div className={styles.bar}>{label}<div aria-hidden="true"><div style={{ width: percent + "%" }} /></div></div>;
}

function Network() {
  const [ears, setEars] = useState(2);
  const [bark, setBark] = useState(3);
  const score = ears + bark;
  return <>
    <p>Can a camera with a microphone spot a dog? One part might detect floppy ears in the picture.
      Another might detect a bark in the audio. A final step combines those clues.</p>
    <p>A <strong>neural network</strong> connects small calculations like these in layers.
      A connection’s <strong>weight</strong> controls how much a clue counts.
      <strong> Deep learning</strong> uses networks with many layers, which can learn the clues themselves.</p>
    <div className={styles.demo}>
      Both clues are present. Give each a weight. Our detector needs six points to say “dog”.
      <label>Floppy ears · {ears}<input type="range" min="0" max="5" value={ears} onChange={e => setEars(+e.target.value)} /></label>
      <label>Bark · {bark}<input type="range" min="0" max="5" value={bark} onChange={e => setBark(+e.target.value)} /></label>
      <div aria-live="polite">
        <Bar label={`${ears} + ${bark} = ${score} points · ${score >= 6 ? "Dog detected" : "Too little evidence"}`} percent={score * 10} />
      </div>
    </div>
    <p>Try turning the bark down to zero. Even the strongest ear signal falls short. This shows how the final decision depends on the weights that training adjusts.</p>
  </>;
}

const points = [["dog", 2, 8], ["puppy", 3, 7], ["car", 7, 2], ["truck", 8, 3]] as const;

function MapDemo() {
  const [index, setIndex] = useState(0);
  const [word, x, y] = points[index];
  const distance = ([, a, b]: typeof points[number]) => Math.hypot(a - x, b - y);
  const nearest = points.filter(p => p[0] !== word).sort((a, b) => distance(a) - distance(b))[0];
  return <>
    <p>Think of a word as a point on a map. Its address is a list of numbers called a <strong>vector</strong>.
      Here the first number counts steps right and the second counts steps up from the bottom left.</p>
    <div className={styles.demo}>
      Pick a word and find its closest neighbor.
      <Choices options={points.map(p => p[0])} selected={index} choose={setIndex} />
      <svg viewBox="0 0 300 180" role="img" aria-label="Dog and puppy are close together at the top left. Car and truck are together at the bottom right.">
        {Array.from({ length: 11 }, (_, i) => <path key={i} d={`M${30+i*24} 10v160 M30 ${170-i*16}h240`} stroke="var(--border-subtle)" />)}
        {points.map(([name, a, b]) => <g key={name} transform={`translate(${30+a*24} ${170-b*16})`} fill={word === name ? "var(--text-accent)" : "currentColor"}>
          <circle r={word === name ? 6 : 3} />
          <text x={a % 2 ? 10 : -10} textAnchor={a % 2 ? "start" : "end"} y="4" fontSize="13">{name}</text>
        </g>)}
      </svg>
      <div aria-live="polite"><b>{word}</b> sits at [{x}, {y}]. Its closest neighbor is <b>{nearest[0]}</b>.</div>
    </div>
    <p>We placed these points by hand. A learned word vector is called an <strong>embedding</strong>.
      Day 1 shows how words that appear in similar sentences can end up close together.</p>
  </>;
}

function Tokens() {
  const [prompt, setPrompt] = useState(0);
  const [pick, setPick] = useState("");
  const words = ["barked", "stopped", "slept"];
  const chances = prompt ? [1, 97, 2] : [60, 10, 30];
  function sample() {
    const roll = Math.random() * 100;
    setPick(words[roll < chances[0] ? 0 : roll < chances[0] + chances[1] ? 1 : 2]);
  }
  return <>
    <p>A language model like the one behind ChatGPT splits text into pieces called <strong>tokens</strong>.
      A token can be a word, part of a word or punctuation. During training, the model sees the start of a passage,
      predicts the next token and learns from what actually followed.</p>
    <div className={styles.demo}>
      Change the opening words. Which ending would you expect?
      <Choices options={["The puppy …", "The truck …"]} selected={prompt} choose={i => { setPrompt(i); setPick(""); }} />
      {words.map((word, i) => <Bar key={word} label={`${word} · ${chances[i]}%`} percent={chances[i]} />)}
      <button type="button" className="k-btn primary" onClick={sample}>Draw a word</button>
      <p aria-live="polite">The {prompt ? "truck" : "puppy"} <b>{pick ? pick + "." : "…"}</b></p>
    </div>
    <p>Here each ending is one token. A 60% chance means roughly 60 picks in 100 draws.
      Try several draws. Even unlikely words can appear. A language model adds the chosen token to the text and repeats.
      A plausible sentence can still be false.</p>
  </>;
}

const lessons = [
  ["How does a computer spot junk mail?", Rules,
    { duration: "1:43", id: "ukzFI9rgwfU", creator: "Simplilearn", title: "What is machine learning?" }],
  ["How does a model learn from mistakes?", Prices,
    { duration: "1:44", id: "IHZwWFHWa-w", creator: "3Blue1Brown", title: "Gradient descent, how neural networks learn" }],
  ["How does a neural network combine clues?", Network,
    { duration: "1:45", id: "aircAruvnKk", creator: "3Blue1Brown", title: "But what is a neural network?" }],
  ["Where does a word live on a map?", MapDemo,
    { duration: "1:46", id: "viZrOnJclY0", creator: "StatQuest", title: "Word embedding and Word2Vec, clearly explained" }],
  ["How does ChatGPT finish a sentence?", Tokens,
    { duration: "1:52", id: "LPZh9BOjkQs", creator: "3Blue1Brown", title: "Large language models explained briefly" }],
] as const;

const questions = [
  ["Which filter learned from examples?", ["The rule someone wrote", "The model trained on labeled mail"], 1, "The model used messages people had marked as junk or safe."],
  ["A price estimate gets closer to the sale price. What happens to our loss?", ["It shrinks", "It grows"], 0, "A smaller gap means a smaller loss."],
  ["What changes when you raise the bark weight?", ["The recording gets louder", "The bark contributes more points"], 1, "Weights change how strongly the detector uses a clue."],
  ["Which vector is closer to [2, 8]?", ["[3, 7]", "[8, 3]"], 0, "Moving one step right and one down gets you to [3, 7]."],
  ["Does a 60% chance guarantee the next token?", ["Yes", "No"], 1, "Other tokens still share the remaining 40%."],
] as const;
const answers = questions.map(q => q[2]);

export function Lessons() {
  const [picks, setPicks] = useState<(number | null)[]>(() => questions.map(() => null));
  return <div className={styles.lessons}>
    <nav aria-label="Day 0 lessons">
      <ol>{lessons.map(([title], i) => <li key={title}><a href={`#lesson-${i+1}`}>{title}</a></li>)}</ol>
      <a href="#review">Try the five questions</a>
    </nav>
    {lessons.map(([title, Demo, video], i) => <section key={title} id={`lesson-${i+1}`}>
      <h2>{i+1}. {title}</h2>
      <figure className={styles.film}>
        <video controls playsInline preload="none" aria-label={title}
          poster={`/videos/foundations/${i+1}.jpg`}
          src={`/videos/foundations/${i+1}.mp4`}
          onPlay={event => {
            document.querySelectorAll<HTMLVideoElement>("video").forEach(player => {
              if (player !== event.currentTarget) player.pause();
            });
          }}>
          <track kind="captions" label="English" srcLang="en" src={`/videos/foundations/${i+1}.vtt`} />
        </video>
        <figcaption>{video.duration} · Papers a Day · Synthetic narration · English captions</figcaption>
      </figure>
      <Demo />
      <aside className={styles.more}>
        <strong>Optional video · {video.creator}</strong>
        <a href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noopener noreferrer">
          {video.title} <span>(YouTube ↗)</span>
        </a>
      </aside>
    </section>)}
    <section id="review">
      <h2>Check your understanding</h2>
      <p>Try each question. You can change your answers. Finishing all five marks Day 0 as read.</p>
      <QuizSync slug="foundations" picks={picks} answers={answers} />
      {questions.map(([question, options, answer, why], i) => <fieldset key={question}>
        <legend>{question}</legend>
        <Choices options={[...options]} selected={picks[i]}
          choose={choice => setPicks(previous => previous.map((value, j) => i === j ? choice : value))} />
        <div aria-live="polite">{picks[i] !== null && <><b>{picks[i] === answer ? "Correct. " : "Try again. "}</b>{why}</>}</div>
      </fieldset>)}
      <p>Ready for Day 1? Think about “I took my dog for a walk” and “I took my puppy for a walk”.
        What clues could help a computer put those two animals close together on a map?</p>
    </section>
  </div>;
}
