import { lazy, startTransition, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { Reading, type Place } from "./books/books";
import Contents from "./Contents";
import Header, { MenuList, type Menu } from "./Header";
import Home from "./Home";
import { Trying } from "./labs";
import { createMotion } from "./orb/motion";
import Orb from "./orb/Orb";
import Search from "./Search";
import Section from "./Section";
import { sections } from "./sections";
import Settings from "./Settings";

const Library = lazy(() => import("./books/Library"));
const Trial = lazy(() => import("./labs/Trial"));
const pages: Record<string, ComponentType<{ onOpen: (path: string) => void; onClose: () => void }>> = {
  "/encyclopedia": lazy(() => import("./pages/Encyclopedia")),
  "/lab": lazy(() => import("./pages/Lab")),
  "/map": lazy(() => import("./pages/Map")),
};

// An address is a page of the menu, /section, /section/part or /section/part/number of a topic. -1 stands for nothing.
function current() {
  const [, section, name, number] = location.pathname.split("/");
  const here = sections.findIndex((s) => s.path === `/${section}`);
  const part = here < 0 ? -1 : sections[here].parts.findIndex((p) => p.path === name);
  const topic = part >= 0 && sections[here].parts[part].topics[Number(number) - 1] ? Number(number) - 1 : -1;
  const page = `/${section}` in pages ? `/${section}` : "";
  return { here, part, topic, page };
}

export default function App() {
  const [{ here, part, topic, page }, setPlace] = useState(current);
  const [hot, setHot] = useState(-1);
  // The orb is "" until it is built, then "whole" or "apart".
  const [phase, setPhase] = useState("");
  const [menu, setMenu] = useState<Menu>("");
  const [reading, setReading] = useState<Place>();
  const [trial, setTrial] = useState("");
  const motion = useMemo(() => createMotion(), []);
  const labels = useRef<HTMLElement>(null);
  const floating = useRef<HTMLDivElement>(null);

  // In a transition the new page is shown whole, after a plain update React holds it back for 0.3 seconds.
  const follow = useCallback(() => startTransition(() => setPlace(current())), []);
  const attempt = useCallback((path: string) => startTransition(() => setTrial(path)), []);

  useEffect(() => {
    addEventListener("popstate", follow);
    return () => removeEventListener("popstate", follow);
  }, [follow]);
  // The pages are fetched and the encyclopedia is put together in advance.
  useEffect(() => {
    const later = setTimeout(async () => {
      await Promise.all([import("./Formula"), import("./Lesson"), import("./labs/Trial"), import("./books/Library"), import("./pages/Encyclopedia"), import("./pages/Lab"), import("./pages/Map")]);
      for (const font of document.fonts) if (font.family.includes("KaTeX_M")) void font.load();
      await (await import("./pages/catalog")).catalog();
    }, 5000);
    return () => clearTimeout(later);
  }, []);
  useEffect(() => setHot(-1), [here, part]);
  useEffect(() => motion.arms.show(here < 0 && !page), [motion, here, page]);
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.code !== "KeyK") return;
      e.preventDefault();
      setReading(undefined);
      setMenu("search");
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  }, []);

  // From one topic to another the address is replaced, so that Back leads to the list of topics.
  function open(path: string, aside = false) {
    if (aside) history.replaceState(history.state, "", path);
    else history.pushState("inner", "", path);
    follow();
    motion.call(-1);
  }
  const close = useCallback(() => {
    if (history.state) return history.back();
    const { here, part, topic } = current();
    history.replaceState(null, "", part < 0 ? "/" : topic < 0 ? sections[here].path : location.pathname.replace(/\/[^/]*\/?$/, ""));
    follow();
  }, [follow]);

  function choose(path: string) {
    startTransition(() => {
      setMenu("");
      if (path !== location.pathname) open(path);
    });
  }
  const read = useCallback((place: Place) => {
    startTransition(() => {
      setMenu("");
      setReading(place);
    });
  }, []);
  const Page = pages[page];

  return (
    <Reading value={read}>
      <Trying value={attempt}>
      <Orb motion={motion} covered={Boolean(page || menu || reading || trial)} here={here} part={part} topic={topic} hot={hot} labels={labels} floating={floating} onPhase={setPhase} onOpen={(i) => open(sections[i].path)} />
      <Home
        state={here >= 0 || page ? "gone" : phase}
        floating={floating}
        onLay={motion.arms.lay}
        onCall={motion.call}
        onOpen={open}
        onMenu={() => setMenu("list")}
        onJoin={() => motion.tap(9, 9)}
      />
      {here >= 0 && <Section key={here} section={sections[here]} part={part} topic={topic} labels={labels} onHover={setHot} onOpen={open} onClose={close} />}
      <Header page={page} hue={sections[here]?.hue} onOpen={choose} onMenu={setMenu} />
      <Suspense>{Page && <Page onOpen={open} onClose={close} />}</Suspense>
      {menu === "settings" && <Settings onClose={() => setMenu("")} />}
      {menu === "all" && <MenuList page={page} onOpen={choose} onMenu={setMenu} />}
      {menu === "list" && <Contents here={here} part={part} onClose={() => setMenu("")} onSearch={() => setMenu("search")} onOpen={choose} />}
      {menu === "search" && <Search onClose={() => setMenu("")} onOpen={choose} />}
      <Suspense>{reading && <Library place={reading} onPlace={setReading} onClose={() => setReading(undefined)} />}</Suspense>
      <Suspense>{trial && <Trial path={trial} onClose={() => setTrial("")} />}</Suspense>
      </Trying>
    </Reading>
  );
}
