import Dialog from "./Dialog";
import Icon, { type Sign } from "./Icon";
import Key from "./Key";
import { change, restore, usePrefs } from "./prefs";

const qualities = [
  { name: "Экономно", value: 0.5 },
  { name: "Баланс", value: 0.75 },
  { name: "Высокое", value: 1 },
];

export default function Settings({ onClose }: { onClose: () => void }) {
  const { night, motion, sound, quality, effects } = usePrefs();
  const switches: { name: string; sign: Sign; on: boolean; turn: () => void }[] = [
    { name: "Ночной режим", sign: night ? "moon" : "sun", on: night, turn: () => change({ night: !night }) },
    { name: "Анимации", sign: "pulse", on: motion, turn: () => change({ motion: !motion }) },
    { name: "Звуки слизи", sign: sound ? "sound" : "mute", on: sound, turn: () => change({ sound: !sound }) },
  ];
  return (
    <Dialog title="Атмосфера" className="settings" onClose={onClose}>
      <div className="mood" aria-hidden>
        <div />
        {Array.from({ length: 8 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      {switches.map(({ name, sign, on, turn }) => (
        <button key={name} className="row switch" role="switch" aria-checked={on} onClick={turn}>
          <i className="drop">
            <Icon name={sign} />
          </i>
          <span>{name}</span>
          <s />
        </button>
      ))}
      <div className="quality" role="group" aria-label="Качество графики">
        <p className="row">
          <i className="drop">
            <Icon name="screen" />
          </i>
          Качество графики
        </p>
        {qualities.map(({ name, value }) => (
          <Key key={name} aria-pressed={quality === value} onClick={() => change({ quality: value })}>
            {name}
          </Key>
        ))}
      </div>
      <label className="slider">
        <span className="row">
          <i className="drop">
            <Icon name="sparks" />
          </i>
          Интенсивность эффектов <output>{effects}%</output>
        </span>
        <input type="range" min={0} max={100} step={5} value={effects} onChange={(e) => change({ effects: e.target.valueAsNumber })} />
      </label>
      <p className="hint">Ползунок меняет искры над долиной и силу паутины. Если картинка идёт рывками, выбери «Экономно».</p>
      <div className="ends">
        Сохранено на устройстве
        <Key onClick={restore}>
          <Icon name="reset" />
          Сбросить
        </Key>
      </div>
    </Dialog>
  );
}
