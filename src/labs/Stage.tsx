import { code } from "../lang";
import { use, useEffect, useRef, useState, type PointerEvent } from "react";
import { Formula, Text } from "../Formula";
import Icon from "../Icon";
import Key from "../Key";
import { calm } from "../prefs";
import { sceneOf } from "./index";
import { blend, clamp, Pen, type Facts, type Knob, type Scene } from "./kit";
import "./labs.css";

const isChoice = (knob: Knob): knob is [string, string[], number] => Array.isArray(knob[1]);
export const starts = (knobs: Knob[]) => knobs.map((k) => (isChoice(k) ? k[2] : k[5])) as number[];
// The nearest value that the knob can take.
function fit(knob: Knob, x: number) {
  if (isChoice(knob)) return clamp(Math.round(x), 0, knob[1].length - 1);
  const [, , low, high, step] = knob;
  return Number(clamp(low + Math.round((x - low) / step) * step, low, high).toFixed(6));
}

const grounds = new Map<string, HTMLCanvasElement>();
// The dark back of the picture with a light in the middle and a web of points.
function ground(hue: string) {
  let image = grounds.get(hue);
  if (image) return image;
  image = document.createElement("canvas");
  [image.width, image.height] = [1000, 600];
  const c = image.getContext("2d")!;
  const body = c.createRadialGradient(500, 260, 20, 500, 300, 640);
  body.addColorStop(0, blend(hue, "#030a0c", 0.76));
  body.addColorStop(0.6, blend(hue, "#030a0c", 0.9));
  body.addColorStop(1, "#010405");
  c.fillStyle = body;
  c.fillRect(0, 0, 1000, 600);
  c.fillStyle = `${hue}2e`;
  for (let x = 25; x < 1000; x += 50) for (let y = 25; y < 600; y += 50) c.fillRect(x - 1.5, y - 1.5, 3, 3);
  grounds.set(hue, image);
  return image;
}

// Draws one moment of an experiment on a canvas of any size.
export function paint(pen: Pen, scene: Scene, values: number[], time: number, state: unknown) {
  const { c } = pen;
  const { width } = c.canvas;
  const k = width / 1000;
  c.setTransform(k, 0, 0, k, 0, 0);
  c.lineCap = c.lineJoin = "round";
  c.drawImage(ground(pen.hue), 0, 0, 1000, 600);
  pen.letter = clamp(560 / (c.canvas.clientWidth || 560), 1, 1.45);
  pen.mid = [500, 300];
  pen.grips = [];
  const facts = scene.draw(pen, values, time, state);
  pen.flush();
  return facts;
}

export default function Stage({ path, hue }: { path: string; hue: string }) {
  const scene = use(sceneOf(path))!;
  const { knobs, law, what, use: good, tries, view } = scene;
  const [values, setValues] = useState(() => starts(knobs));
  const [facts, setFacts] = useState<Facts>([]);
  const [paused, setPaused] = useState(calm);
  const [slow, setSlow] = useState(false);
  const [chosen, setChosen] = useState(-1);
  const [loud, setLoud] = useState(false);
  const [held, setHeld] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pen = useRef<Pen>(null);
  const run = useRef({ time: 0, state: undefined as unknown, values, speed: 1, last: [0, 0] });
  run.current.values = values;
  run.current.speed = paused ? 0 : slow ? 0.25 : 1;

  function restart(values: number[]) {
    run.current.time = 0;
    run.current.state = scene.make?.(values);
  }
  function set(next: number[]) {
    if (next.every((x, i) => x === run.current.values[i])) return;
    run.current.values = next;
    if (scene.again) restart(next);
    setValues(next);
  }
  function turn(i: number, x: number) {
    setChosen(-1);
    set(run.current.values.map((v, k) => (k === i ? fit(knobs[i], x) : v)));
  }

  useEffect(() => {
    const c = canvas.current!;
    const p = (pen.current = new Pen(c.getContext("2d")!, hue));
    [p.yaw, p.pitch] = view ?? [0, 0];
    restart(run.current.values);
    let frame = 0;
    let last = performance.now();
    let told = -1e9;
    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      // Not more than 75 frames a second, however fast the screen is.
      if (now - last < 13) return;
      const width = Math.round(c.clientWidth * Math.min(2, devicePixelRatio));
      if (!width) return;
      if (c.width !== width) [c.width, c.height] = [width, Math.round(width * 0.6)];
      const r = run.current;
      p.dt = (Math.min(50, now - last) / 1000) * r.speed;
      last = now;
      r.time += p.dt;
      const facts = paint(p, scene, r.values, r.time, r.state);
      if (now - told < 160) return;
      told = now;
      setHeld(p.grips.length > 0);
      setFacts((old) => (old.length === facts.length && old.every(([a, b], i) => a === facts[i][0] && b === facts[i][1]) ? old : facts));
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [scene, hue]);

  // The tone of the experiment follows the picture.
  useEffect(() => {
    if (!loud) return;
    const audio = new AudioContext();
    const voices = [0, 1].map(() => {
      const wave = audio.createOscillator();
      const gain = audio.createGain();
      gain.gain.value = 0;
      wave.connect(gain).connect(audio.destination);
      wave.start();
      return { wave, gain };
    });
    const timer = setInterval(() => {
      const r = run.current;
      const tones = r.speed ? scene.tone!(r.values, r.time, r.state) : [];
      voices.forEach(({ wave, gain }, i) => {
        if (tones[i]) wave.frequency.setTargetAtTime(tones[i][0], audio.currentTime, 0.02);
        gain.gain.setTargetAtTime((tones[i]?.[1] ?? 0) * 0.16, audio.currentTime, 0.03);
      });
    }, 40);
    return () => {
      clearInterval(timer);
      void audio.close();
    };
  }, [scene, loud]);

  function spot(e: PointerEvent) {
    const box = canvas.current!.getBoundingClientRect();
    return [((e.clientX - box.x) / box.width) * 1000, ((e.clientY - box.y) / box.height) * 600];
  }
  function near(x: number, y: number) {
    const far = pen.current!.grips.map((g) => Math.hypot(g.x - x, g.y - y));
    const best = Math.min(...far, 1e9);
    return best < 60 ? far.indexOf(best) : -1;
  }
  function press(e: PointerEvent) {
    const [x, y] = spot(e);
    pen.current!.held = near(x, y);
    if (pen.current!.held < 0 && !view) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    run.current.last = [x, y];
  }
  function move(e: PointerEvent) {
    const p = pen.current!;
    const [x, y] = spot(e);
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
      canvas.current!.style.cursor = near(x, y) >= 0 || view ? "grab" : "default";
      return;
    }
    const grip = p.grips[p.held];
    if (grip) {
      const wish = grip.pull(x, y);
      setChosen(-1);
      set(run.current.values.map((v, i) => (Number.isFinite(wish[i]) ? fit(knobs[i], wish[i]) : v)));
    } else {
      const [a, b] = run.current.last;
      p.yaw += (x - a) * 0.008;
      p.pitch = clamp(p.pitch + (y - b) * 0.008, -1.5, 1.5);
      run.current.last = [x, y];
    }
  }

  return (
    <div className="stage">
      <div className="picture">
        <canvas ref={canvas} role="img" aria-label={what.replaceAll("$", "")} data-solid={!!view} onPointerDown={press} onPointerMove={move} onLostPointerCapture={() => (pen.current!.held = -1)} />
        <div className="tools">
          <Key aria-label={paused ? "Продолжить" : "Пауза"} onClick={() => setPaused(!paused)}>
            <Icon name={paused ? "play" : "pause"} />
          </Key>
          <Key aria-pressed={slow} onClick={() => setSlow(!slow)}>
            Медленно
          </Key>
          <Key onClick={() => [setChosen(-1), setValues(starts(knobs)), restart(starts(knobs))]}>
            <Icon name="reset" />
            Заново
          </Key>
          {scene.tone && (
            <Key aria-pressed={loud} onClick={() => setLoud(!loud)}>
              <Icon name={loud ? "sound" : "mute"} />
              Звук
            </Key>
          )}
          <small>{view ? "Тяни картинку, чтобы повернуть" : held && "Пунктирные кружки можно тянуть"}</small>
        </div>
        <div className="tries">
          <h3>
            <Icon name="flask" />
            Попробуй
          </h3>
          <div>
            {tries.map(([name, wish], i) => (
              <Key
                key={name}
                aria-pressed={chosen === i}
                onClick={() => {
                  setChosen(i);
                  setPaused(false);
                  setValues(wish);
                  restart(wish);
                }}
              >
                {name}
              </Key>
            ))}
          </div>
          <div role="status">{chosen >= 0 && <Text line={tries[chosen][2]} />}</div>
        </div>
      </div>
      <div className="desk">
        <div className="big">
          <Formula text={law} block />
        </div>
        {knobs.map((knob, i) =>
          isChoice(knob) ? (
            <div key={knob[0]} className="choice" role="group" aria-label={knob[0]}>
              <span>{knob[0]}</span>
              <div>
                {knob[1].map((name, k) => (
                  <Key key={name} aria-pressed={values[i] === k} onClick={() => turn(i, k)}>
                    {name}
                  </Key>
                ))}
              </div>
            </div>
          ) : (
            <label key={knob[0]} className="slider">
              <span>
                {knob[0]}{" "}
                <output>
                  {values[i].toLocaleString(code)} {knob[1]}
                </output>
              </span>
              <input type="range" min={knob[2]} max={knob[3]} step={knob[4]} value={values[i]} onChange={(e) => turn(i, e.target.valueAsNumber)} />
            </label>
          ),
        )}
        <dl>
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <h3>Что происходит</h3>
        <Text line={what} />
        <h3>Где пригодится</h3>
        <Text line={good} />
      </div>
    </div>
  );
}
