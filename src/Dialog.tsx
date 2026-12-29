import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import Icon from "./Icon";
import Key from "./Key";

type Props = { title: string; className: string; tools?: ReactNode; onClose: () => void; children: ReactNode };

// A window over the page: a sheet of slime, its title stands in a bump on the upper edge.
export default function Dialog({ title, className, tools, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current!.showModal();
    dialog.current!.querySelector<HTMLElement>("[data-first]")?.focus();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={`panel ${className}`}
      style={{ "--n": title.length } as CSSProperties}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
    >
      <div className="slime" aria-hidden>
        <s />
        <s />
      </div>
      <header>
        <h2>{title}</h2>
        {tools}
        <Key className="dismiss" aria-label="Закрыть" data-first={className === "search" ? undefined : ""} onClick={onClose}>
          <Icon name="close" />
        </Key>
      </header>
      <div className="inside">{children}</div>
    </dialog>
  );
}
