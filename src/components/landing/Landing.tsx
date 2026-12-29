/* eslint-disable @next/next/no-img-element -- art is pre-sized WebP; the image optimizer would cost compute for nothing */
"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ALLERGENS, type Allergen } from "@/engine/names";
import { SAMPLE } from "@/engine/sample";
import { contains, reachedDishes, spread } from "@/engine/spread";
import { Bench, type Answer } from "../Bench";
import { Brand } from "../Logo";
import type { Pose } from "./Tongs3D";

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);
const Tongs3D = dynamic(() => import("./Tongs3D"), { ssr: false });

/** A tall screen only ever shows the middle of the kitchen, so it gets that part alone. */
const TALL = "(max-aspect-ratio: 4/5)";
const TICKET = "12:40   TABLE 4   1 X CHIPS   ALLERGY: PEANUT   ASK THE KITCHEN   ";

const STOPS = [
  { art: "satay", title: "The satay", text: "Peanut sauce. Everybody in the kitchen knows this one." },
  { art: "t-tongs", title: "The tongs", text: "They turned the satay. They got a quick wipe on the towel." },
  { art: "halloumi", title: "The halloumi", text: "Same tongs, next ticket. Now it is on the grill cheese too." },
  { art: "chips", title: "The chips", text: "Four ingredients, none of them nuts. Table four is about to eat them." },
];

const FACTS = [
  { n: "53.9%", text: "of restaurant reactions in a registry of 2,822 people happened after staff had been told about the allergy.", source: "Oriel and others, 2020", href: "https://www.jaci-inpractice.org/article/S2213-2198(20)31350-7/abstract" },
  { n: "78.0%", text: "of 277 restaurant managers in a US survey had no utensils set aside for allergen-free orders.", source: "CDC, 2017", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5687189/" },
  { n: "32 of 35", text: "scrubbed woks, pans and bowls had no peanut left that a lab could measure. A full wash works.", source: "Remington and others, 2020", href: "https://doi.org/10.1016/j.anai.2020.07.030" },
];

const HOW = [
  { when: "Before opening", what: "Draw the bench", text: "Put your tools where they live. Tap the ones each dish touches, in order." },
  { when: "Then", what: "Turn the lights off", text: "Pick an allergen. Everything it can reach glows, with the route that took it there." },
  { when: "Then", what: "Make one change", text: "Second tools, full washes and swapped morning jobs are tried for you. The one that frees the most dishes comes first. If one is not enough, you get two that work together." },
  { when: "At 12:40", what: "Read the card", text: "The server opens the card for the pass, and knows what to say and what to ask." },
];

const FAQ = [
  ["Does it tell me a dish is free of an allergen?", "No, and it never will. It says “route found” or “no route found in what you drew”. A drawing can miss a touch, so the card still tells the server to ask the kitchen."],
  ["What if I forget something when I draw?", "Dust a practice plate with washable UV powder, cook a normal round and turn the lights off. If a tool glows and nothing you drew explains it, Same Tongs shows which touches could be missing."],
  ["Can a dark tool prove there is no route?", "No. Powder can miss a spot. A glow can add a route. Darkness never removes one."],
  ["Why do you keep saying full wash?", "In one study, a single contaminated dry wipe carried powdered allergen on to four surfaces in a row. A wipe or a rinse does not count here, so only a full wash stops a route."],
  ["Who can see my kitchen?", "Only you. If you share a card, your team sees the card, not your drawing. You can switch the link off at any time."],
];

export function Landing() {
  const root = useRef<HTMLDivElement>(null);
  const pose = useRef<Pose>({ open: 0.24, turn: -0.75, lean: 0.16, glow: 0 });
  const [dark, setDark] = useState(false);
  // False in the HTML the server sends. A press before the page has woken up would be lost, so the button waits.
  const awake = useSyncExternalStore(() => () => {}, () => true, () => false);
  // The night picture and the outlines for the powder are not needed for the first screen, so they wait for it.
  const [rest, setRest] = useState(false);
  const [moved, setMoved] = useState(false);
  const [show3d, setShow3d] = useState(false);
  const [heroSeen, setHeroSeen] = useState(true);
  const [barDark, setBarDark] = useState(false);
  const [allergen, setAllergen] = useState<Allergen>("peanut");
  const [dish, setDish] = useState("chips");

  const s = useMemo(() => spread(SAMPLE, contains(SAMPLE, allergen)), [allergen]);
  const reached = reachedDishes(SAMPLE, s);
  const answers = useMemo(() => new Map(SAMPLE.jobs.map((j): [string, Answer] => [j.id, s.sources.has(j.id) ? "holds" : s.food.has(j.id) ? "route" : "none"])), [s]);

  useEffect(() => {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gl = document.createElement("canvas").getContext("webgl2");
    // Without a graphics card the processor draws every frame, and the page stops answering presses.
    const name = gl?.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl?.RENDERER;
    const software = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(name && gl?.getParameter(name)));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a one-time check only the browser can make
    setShow3d(!calm && !!gl && !software && innerWidth > 700);
    const watch = new IntersectionObserver(([e]) => setHeroSeen(e.isIntersecting));
    watch.observe(root.current!.querySelector(".hero")!);
    // The bar takes the colours of whatever section is under it.
    const under = new IntersectionObserver(
      (seen) => seen.forEach((e) => e.isIntersecting && setBarDark((e.target as HTMLElement).dataset.lights === "off")),
      { rootMargin: "-44px 0px -" + (innerHeight - 46) + "px 0px" },
    );
    root.current!.querySelectorAll("main section").forEach((el) => under.observe(el));
    return () => { watch.disconnect(); under.disconnect(); };
  }, []);

  useEffect(() => {
    const later = () => setRest(true);
    const move = () => setMoved(true);
    if (document.readyState === "complete") later();
    else addEventListener("load", later, { once: true });
    if (scrollY > 0) move();
    else addEventListener("scroll", move, { once: true, passive: true });
    return () => { removeEventListener("load", later); removeEventListener("scroll", move); };
  }, []);

  useEffect(() => {
    gsap.to(pose.current, { glow: dark ? 1 : 0, open: dark ? 0.12 : 0.24, duration: 0.9, ease: "power3.out" });
  }, [dark]);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const split = SplitText.create(".hero h1 span", { type: "words", aria: "none" });
      gsap.from(split.words, { yPercent: 70, opacity: 0, filter: "blur(14px)", duration: 1, stagger: 0.055, ease: "power4.out" });
      gsap.to(pose.current, { turn: 1.1, lean: -0.25, open: 0.5, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
      gsap.to(".hero-room", { yPercent: 16, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });

      for (const el of gsap.utils.toArray<HTMLElement>(".rise"))
        gsap.from(el, { y: 60, opacity: 0, rotate: Number(el.dataset.tilt ?? 0), duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 86%" } });

      const path = document.querySelector<SVGPathElement>(".journey path.lit")!;
      const legs = gsap.utils.toArray<HTMLElement>(".leg");
      const tl = gsap.timeline({ scrollTrigger: { trigger: ".journey", start: "top top", end: "+=2600", pin: true, scrub: 0.6 } });
      tl.fromTo(path, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: legs.length, ease: "none" }, 0);
      legs.forEach((leg, i) => {
        tl.from(leg.querySelector("img"), { scale: 0.3, rotate: i % 2 ? 30 : -30, opacity: 0, duration: 0.55, ease: "back.out(1.7)" }, i * 0.92 + 0.08);
        tl.from(leg.querySelector("div"), { y: 26, opacity: 0, duration: 0.35 }, i * 0.92 + 0.3);
        tl.to(leg.querySelector(".powder"), { opacity: 1, duration: 0.3 }, i * 0.92 + 0.45);
      });
      return () => split.revert();
    });
  }, { scope: root });

  return (
    <div ref={root} className="lights landing" data-lights={dark ? "off" : "on"} data-moved={moved}>
      <a className="skip" href="#main">Skip to the page</a>
      <div className="ticker" aria-hidden="true"><div>{TICKET.repeat(8)}</div><div>{TICKET.repeat(8)}</div></div>
      <header className="bar glass" data-lights={dark || barDark ? "off" : "on"}>
        <nav className="row hide-small" aria-label="Sections"><a className="btn quiet small" href="#route">The route</a><a className="btn quiet small" href="#how">How it works</a><a className="btn quiet small" href="#try">Try it</a></nav>
        <Brand />
        <nav className="row" aria-label="Account"><a className="btn quiet small hide-small" href="#plans">Plans</a><Link className="btn quiet small hide-small" href="/mine">Sign in</Link><Link className="btn solid small" href="/kitchen">Open the sample cafe</Link></nav>
      </header>

      <main id="main">
        <section className="hero">
          <div className="hero-room"><picture><source media={TALL} srcSet="/art/s/kitchen-day.webp" /><img src="/art/kitchen-day.webp" alt="" fetchPriority="high" /></picture>{(rest || dark) && <picture><source media={TALL} srcSet="/art/s/kitchen-night.webp" /><img className="night" loading="lazy" src="/art/kitchen-night.webp" alt="" fetchPriority="low" data-on={dark} /></picture>}<i className="calm" data-on={!dark} /><i className="calm night" data-on={dark} /></div>
          <div className="hero-tongs" aria-hidden="true">{show3d ? <Tongs3D pose={pose} active={heroSeen} /> : <img src="/art/t-tongs.webp" alt="" />}</div>
          <div className="hero-copy">
            <h1><span>The chips have no nuts in them.</span> <span className="lit-line">The tongs do.</span></h1>
            <p>Same Tongs shows a small kitchen where an allergen travels, and the one change that stops it.</p>
            <div className="row">
              <button type="button" className="btn solid big-btn" disabled={!awake} aria-pressed={dark} onClick={() => setDark(!dark)}>{dark ? "Turn the lights on" : "Turn the lights off"}</button>
              <Link className="btn glass big-btn" href="/kitchen">Try the sample cafe</Link>
            </div>
          </div>
        </section>

        <section className="journey" id="route" data-lights="off">
          <div className="journey-in">
            <h2>12:40. Table four is allergic to peanuts. Can she have the chips?</h2>
            <svg viewBox="0 0 1200 330" aria-hidden="true">
              {["M-60 60 H150 Q210 60 210 120 V190 Q210 250 270 250 H400 Q460 250 460 190 V150 Q460 90 520 90 H680 Q740 90 740 150 V190 Q740 250 800 250 H930 Q990 250 990 190 V150 Q990 90 1050 90 H1270"].map((d) => (
                <g key={d}><path d={d} pathLength={1} className="base" /><path d={d} pathLength={1} className="lit" /></g>
              ))}
            </svg>
            <ol className="legs">
              {STOPS.map((stop, i) => (
                <li key={stop.art} className="leg">
                  <span className="sprite" style={{ "--art": `url(/art/${stop.art}.webp)` } as React.CSSProperties}><img src={`/art/${stop.art}.webp`} alt="" loading="lazy" /><i className="powder" /></span>
                  <div><h3><span className="dot">{i + 1}</span> {stop.title}</h3><p>{stop.text}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="facts wrap">
          <h2 className="rise">Telling the staff is not the same as knowing the route</h2>
          <div className="rail" aria-hidden="true" />
          <ul>
            {FACTS.map((f, i) => (
              <li key={f.n} className="docket rise" data-tilt={[-5, 3, -3][i]}>
                <strong>{f.n}</strong><p>{f.text}</p><a className="ticket" href={f.href}>{f.source}</a>
              </li>
            ))}
          </ul>
        </section>

        <section className="how wrap" id="how">
          <div className="sheet">
            <h2>From a drawing to an answer at the table</h2>
            <ol>
              {HOW.map((h) => (
                <li key={h.what} className="rise"><h3><span className="ticket">{h.when}</span> <span className="arrow" aria-hidden="true">→</span> {h.what}</h3><p>{h.text}</p></li>
              ))}
            </ol>
          </div>
        </section>

        <section className="try" id="try" data-lights="off">
          <div className="wrap">
            <div className="try-head">
              <h2><span className="big">{reached.length}</span> dishes pick up {ALLERGENS[allergen].toLowerCase()} in this cafe</h2>
              <p>This is the real tool, working on a made-up cafe. Pick an allergen, then tap a dish.</p>
              <div className="scroller" role="group" aria-label="Pick an allergen">
                {(["peanut", "milk", "gluten", "crustacean", "sesame", "celery"] as Allergen[]).map((a) => (
                  <button key={a} type="button" className="chip" aria-pressed={a === allergen} onClick={() => { setAllergen(a); setDish(""); }}>{ALLERGENS[a]}</button>
                ))}
              </div>
            </div>
            <Bench kitchen={SAMPLE} lit={[...s.tools.keys()]} answers={answers} line={lineTo(dish, s)} picked={[dish]} onDish={(d) => setDish(d === dish ? "" : d)} />
            <Link className="btn solid big-btn" href="/kitchen">Find the change that stops it</Link>
          </div>
        </section>

        <section className="torch wrap">
          <img className="rise" src="/art/pinch-torch.webp" alt="Pinch, a pair of tongs with a face, holding a blacklight torch" loading="lazy" width={871} height={900} />
          <div className="stack rise">
            <h2>Do not trust the drawing. Check it.</h2>
            <p>Dust a practice plate with washable UV powder and cook a normal round. When the lights go off, your kitchen shows you the touches you forgot to draw.</p>
            <p>A glow can add a route. Darkness never removes one.</p>
          </div>
        </section>

        <section className="plans wrap" id="plans">
          <h2 className="rise">Free while cafes test it</h2>
          <p className="rise">These are the prices we plan to ask. Nobody pays anything today.</p>
          <div className="plan-pair">
            <article className="plan rise"><h3>One kitchen</h3><p><b>$9</b> a month</p><ul><li>Every allergen, every route</li><li>Pass card for the whole team</li><li>Blacklight checks kept with dates</li></ul></article>
            <article className="plan violet rise"><h3>Up to 20 kitchens</h3><p><b>$49</b> a month</p><ul><li>For food safety consultants and small groups</li><li>One account for every client’s kitchen</li><li>See which cards are out of date</li></ul></article>
          </div>
        </section>

        <section className="faq wrap">
          <h2>Straight answers</h2>
          <div>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>

        <section className="last" data-lights="off">
          <img src="/art/kitchen-night.webp" alt="" loading="lazy" />
          <div className="wrap">
            <h2>Find out what your tongs touched today.</h2>
            <div className="row"><Link className="btn solid big-btn" href="/start">Draw your kitchen</Link><Link className="btn glass big-btn" href="/kitchen">Open the sample cafe</Link></div>
          </div>
          <img className="wave" src="/art/pinch.webp" alt="" loading="lazy" />
        </section>
      </main>
      <footer className="wrap row spread-apart"><Brand /><p className="fine">Same Tongs shows routes through what you drew. It is not a food test and not medical advice.</p><nav className="row" aria-label="More"><Link className="fine" href="/privacy">What we keep</Link><a className="fine" href="https://github.com/LSUDOKO/same-tongs">Source code</a></nav></footer>
    </div>
  );
}

function lineTo(dish: string, s: ReturnType<typeof spread>) {
  const stops: string[] = [];
  const dishes = new Set(SAMPLE.jobs.filter((j) => j.phase === "dish").map((j) => j.id));
  for (let h = s.food.get(dish) ?? null; h; h = h.from) {
    const at = h.on === "food" ? (dishes.has(h.job) ? h.job : null) : h.on;
    if (at && stops[0] !== at) stops.unshift(at);
  }
  return stops;
}
