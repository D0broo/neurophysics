import { useLayoutEffect, type CSSProperties, type RefObject } from "react";
import type { Seat } from "./arms";
import { roomOf } from "./pieces";
import { sections } from "../sections";

const spread = 620;

// Melts everything half transparent into slime.
function Goo({ id }: { id: string }) {
  return (
    <filter id={id} x="-20%" y="-10%" width="140%" height="125%" colorInterpolationFilters="sRGB">
      <feGaussianBlur in="SourceGraphic" stdDeviation="4" />
      <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -2" result="coat" />
      <feTurbulence type="fractalNoise" baseFrequency=".1 .012" numOctaves="1" seed="4" />
      <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 .4 .3" />
      <feDisplacementMap in="coat" scale="26" xChannelSelector="A" yChannelSelector="R" />
      <feOffset dx="0" dy="4" result="drips" />
      <feMerge>
        <feMergeNode in="drips" />
        <feMergeNode in="coat" />
      </feMerge>
      <feGaussianBlur stdDeviation="1.3" />
      <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 9 -4" result="body" />
      <feGaussianBlur in="body" stdDeviation="2" result="bump" />
      <feColorMatrix in="body" values=".2 0 0 0 0  0 .2 0 0 0  0 0 .2 0 0  0 0 0 .94 0" result="deep" />
      <feComposite in="body" in2="bump" operator="out" />
      <feColorMatrix values="1.15 0 0 0 .08  0 1.15 0 0 .08  0 0 1.15 0 .08  0 0 0 2.4 0" result="rim" />
      <feSpecularLighting in="bump" surfaceScale="4" specularConstant=".9" specularExponent="38" lightingColor="#fff">
        <feDistantLight azimuth="245" elevation="42" />
      </feSpecularLighting>
      <feComposite in2="body" operator="in" result="shine" />
      <feMerge>
        <feMergeNode in="deep" />
        <feMergeNode in="rim" />
        <feMergeNode in="shine" />
      </feMerge>
    </filter>
  );
}

// A box of a text in several lines is wider than the text itself.
export const textWidth = (letters: HTMLElement[]) => Math.max(...letters.map((l) => l.offsetLeft + l.offsetWidth)) - Math.min(...letters.map((l) => l.offsetLeft));

export function Letters({ text }: { text: string }) {
  const pause = Math.min(55, spread / text.length);
  let order = 0;
  return text.split(" ").map((word, i) => (
    <span key={i}>
      <b>
        {[...word].map((letter, j) => (
          <i key={j} style={{ "--wait": `${Math.round(order++ * pause)}ms` } as CSSProperties}>
            {letter}
          </i>
        ))}
      </b>{" "}
    </span>
  ));
}

type Props = { ref: RefObject<HTMLDivElement | null>; onLay: (seats: Seat[]) => void };

// The names under the six balls. Their slime is drawn together with the balls.
export default function Names({ ref, onLay }: Props) {
  // Every letter starts from the slime above the middle of its name.
  useLayoutEffect(() => {
    const box = ref.current!;
    const measure = () => {
      const { width, height } = box.getBoundingClientRect();
      const em = Math.min(34, Math.max(13, roomOf(width, height) * 0.026));
      const scale = roomOf(width, height) / 3.1;
      box.style.fontSize = `${em}px`;
      const seats = [...box.querySelectorAll<HTMLElement>(".name")].map((name) => {
        const letters = [...name.querySelectorAll<HTMLElement>("i")];
        for (const letter of letters) {
          letter.style.setProperty("--x", `${name.offsetWidth / 2 - letter.offsetLeft - letter.offsetWidth / 2}px`);
          letter.style.setProperty("--y", `${-letter.offsetTop - letter.offsetHeight * 0.75}px`);
        }
        return { x: 0, y: 0, wide: (textWidth(letters) / 2 + em * 0.75) / scale, high: (name.offsetHeight / 2 + em * 0.2) / scale, from: -1 };
      });
      onLay(seats);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    void document.fonts.ready.then(measure);
    return () => observer.disconnect();
  }, [ref, onLay]);

  return (
    <>
      <svg className="filters" aria-hidden>
        <Goo id="sheet" />
      </svg>
      <div ref={ref} className="names">
        {sections.map(({ name, hue }) => (
          <span key={name} className="name" role="img" aria-label={name} style={{ "--hue": hue } as CSSProperties}>
            <Letters text={name} />
          </span>
        ))}
      </div>
    </>
  );
}
