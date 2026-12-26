"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import type { Item, Kitchen } from "@/engine/kitchen";
import type { Mark } from "@/engine/blacklight";
import { dishArt, toolArt } from "@/lib/art";
import { Sprite } from "./Sprite";

export type Answer = "holds" | "route" | "none";

type Props = {
  kitchen: Kitchen;
  /** Tools the allergen gets to, in the order it gets there. */
  lit?: string[];
  answers?: Map<string, Answer>;
  /** Ids of tools and dishes the drawn line runs through. */
  line?: string[];
  picked?: string[];
  marks?: Record<string, Mark>;
  toolLabel?: (i: Item) => string;
  onTool?: (id: string) => void;
  onMove?: (id: string, x: number, y: number) => void;
  onDish?: (id: string) => void;
  showPass?: boolean;
};

const SAY: Record<Answer, string> = { holds: "in the recipe", route: "route found", none: "no route drawn" };
const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const clamp = (n: number) => Math.min(1, Math.max(0, n));

export function Bench({ kitchen, lit = [], answers, line = [], picked = [], marks, toolLabel, onTool, onMove, onDish, showPass = true }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);
  const [held, setHeld] = useState<string | null>(null);
  const [points, setPoints] = useState<[number, number][]>([]);
  const dishes = kitchen.jobs.filter((j) => j.phase === "dish");
  const lineKey = line.join();

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const next = lineKey.split(",").flatMap((id): [number, number][] => {
        const at = id && el.querySelector(`[data-id="${CSS.escape(id)}"] .sprite`)?.getBoundingClientRect();
        return at ? [[at.left + at.width / 2 - box.left, at.top + at.height / 2 - box.top]] : [];
      });
      setPoints((old) => (old.length === next.length && old.every((p, i) => Math.hypot(p[0] - next[i][0], p[1] - next[i][1]) < 1) ? old : next));
    };
    measure();
    const settle = setTimeout(measure, 700);
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    const pass = el.querySelector(".pass");
    pass?.addEventListener("scroll", measure);
    return () => {
      clearTimeout(settle);
      watch.disconnect();
      pass?.removeEventListener("scroll", measure);
    };
  }, [lineKey, kitchen]);

  const tilt = (e: PointerEvent) => {
    const el = room.current;
    if (!el || e.pointerType !== "mouse" || drag.current) return;
    const box = el.getBoundingClientRect();
    el.style.setProperty("--tx", String(((e.clientX - box.left) / box.width - 0.5) * 2));
    el.style.setProperty("--ty", String(((e.clientY - box.top) / box.height - 0.5) * 2));
  };

  const down = (e: PointerEvent, i: Item) => {
    if (!onMove || !room.current) return;
    const box = room.current.getBoundingClientRect();
    drag.current = { id: i.id, dx: i.x - spotX((e.clientX - box.left) / box.width), dy: i.y - spotY((e.clientY - box.top) / box.height), moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || !room.current || !onMove) return;
    const box = room.current.getBoundingClientRect();
    const x = clamp(spotX((e.clientX - box.left) / box.width) + d.dx);
    const y = clamp(spotY((e.clientY - box.top) / box.height) + d.dy);
    const from = kitchen.items.find((i) => i.id === d.id)!;
    if (!d.moved && Math.hypot(x - from.x, y - from.y) < 0.02) return;
    d.moved = true;
    setHeld(d.id);
    onMove(d.id, x, y);
  };
  const up = () => {
    setHeld(null);
    // The click that ends a drag still arrives after this, so the flag is cleared there.
    if (drag.current && !drag.current.moved) drag.current = null;
  };
  /** Arrow keys do what dragging does. */
  const nudge = (e: KeyboardEvent, i: Item) => {
    const by = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[e.key];
    if (!onMove || !by) return;
    e.preventDefault();
    onMove(i.id, clamp(i.x + by[0]), clamp(i.y + by[1]));
  };
  const click = (id: string) => {
    if (drag.current?.moved) {
      drag.current = null;
      return;
    }
    onTool?.(id);
  };

  return (
    <div className="bench" ref={root}>
      <div className="bench-room" ref={room} onPointerMove={tilt}>
        <div className="bench-wall" />
        <div className="bench-world">
          <div className="bench-top" />
          {kitchen.items.map((i) => {
            const order = lit.indexOf(i.id);
            const mark = marks?.[i.id];
            const glows = order >= 0 || mark === "glow";
            return (
              <button
                key={i.id}
                type="button"
                className="tool"
                data-id={i.id}
                data-lit={glows}
                data-held={held === i.id}
                data-mark={mark}
                data-picked={picked.includes(i.id)}
                aria-label={toolLabel?.(i) ?? `${i.name}${glows ? ", reached" : ""}`}
                style={{
                  left: `${ROOM.left + i.x * ROOM.wide}%`,
                  top: `${ROOM.top + i.y * ROOM.high}%`,
                  zIndex: Math.round(i.y * 20) + 2,
                  "--s": 0.8 + i.y * 0.34,
                  "--z": `${14 + i.y * 34}px`,
                } as CSSProperties}
                onPointerDown={(e) => down(e, i)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
                onKeyDown={(e) => nudge(e, i)}
                onClick={() => click(i.id)}
              >
                <Sprite art={toolArt(i.kind)} delay={order > 0 ? order * 0.12 : 0} />
                <span className="tag">{i.name}</span>
              </button>
            );
          })}
        </div>
      </div>
      {showPass && dishes.length > 0 && (
        <div className="pass" role="group" aria-label="Dishes on the pass">
          {dishes.map((d) => {
            const answer = answers?.get(d.id);
            return (
              <button key={d.id} type="button" className="plate" data-id={d.id} data-answer={answer} data-lit={answer === "route" || answer === "holds"} data-picked={picked.includes(d.id)} aria-pressed={picked.includes(d.id)} onClick={() => onDish?.(d.id)}>
                <Sprite art={dishArt(d.name)} initials={initials(d.name)} delay={0.4} />
                <b>{d.name}</b>
                {answer && <small>{SAY[answer]}</small>}
              </button>
            );
          })}
        </div>
      )}
      {points.length > 1 && (
        <svg className="route" key={lineKey} aria-hidden="true">
          <path pathLength={1} d={curve(points)} />
          {points.map(([x, y], n) => <circle key={n} cx={x} cy={y} r={n === 0 || n === points.length - 1 ? 8 : 6} />)}
        </svg>
      )}
    </div>
  );
}

/** Where the bench top sits inside the picture, in percent. */
const ROOM = { left: 9, wide: 82, top: 27, high: 57 };
const spotX = (left: number) => (left * 100 - ROOM.left) / ROOM.wide;
const spotY = (top: number) => (top * 100 - ROOM.top) / ROOM.high;

function curve(p: [number, number][]) {
  let d = `M${p[0][0]} ${p[0][1]}`;
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1];
    const [x1, y1] = p[i];
    const lift = Math.min(90, Math.hypot(x1 - x0, y1 - y0) * 0.35);
    d += ` C${x0} ${y0 - lift} ${x1} ${y1 - lift} ${x1} ${y1}`;
  }
  return d;
}
