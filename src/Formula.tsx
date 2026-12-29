import katex from "katex";
import "katex/dist/katex.min.css";

const ready = new Map<string, { __html: string }>();

// Words, units and decimal commas need marks in formulas.
function render(text: string, displayMode: boolean) {
  const key = `${displayMode}${text}`;
  let html = ready.get(key);
  if (!html) {
    const tex = text
      .replace(/(\d),(\d)/g, "$1{,}$2")
      .replace(/([\d}]) (?=[А-яЁёІіЇїЄєҐґ°%])/g, "$1\\ ")
      .replaceAll("°C", "°\\mathrm{C}")
      .replace(/[А-яЁёІіЇїЄєҐґ]+/g, "\\text{$&}");
    ready.set(key, (html = { __html: katex.renderToString(tex, { displayMode }) }));
  }
  return html;
}

// About how many letters a formula takes, measuring it on the page is slow.
const long = (text: string) => text.replace(/\\[a-zA-Z]+/g, "x").replace(/[\\{}^_\s]/g, "").length > 20;

export const Formula = ({ text, block = false }: { text: string; block?: boolean }) => <span className={block ? "formula" : ""} data-long={(block && long(text)) || undefined} dangerouslySetInnerHTML={render(text, block)} />;

// A line of text with formulas between dollar signs. A formula alone takes the whole line.
export function Text({ line }: { line: string }) {
  const parts = line.split("$");
  if (parts.length === 3 && !parts[0] && !parts[2]) return <Formula text={parts[1]} block />;
  return (
    <p>
      {parts.map((part, i) => (i % 2 ? <Formula key={i} text={part} /> : part))}
    </p>
  );
}

export function Theory({ line }: { line: string }) {
  if (line.startsWith("* ")) return <h2>{line.slice(2)}</h2>;
  if (!line.startsWith("$ ")) return <Text line={line} />;
  const [formula, meaning] = line.slice(2).split(" | ");
  return (
    <div className="law">
      <Formula text={formula} block />
      {meaning && <Text line={meaning} />}
    </div>
  );
}
