import { useEffect, type CSSProperties, type ReactNode } from "react";

type Props = { name: string; className: string; hue?: string; onClose: () => void; children: ReactNode };

// A page of the upper menu: a big sheet of slime over the valley.
export default function Page({ name, className, hue = "#4fe06a", onClose, children }: Props) {
  useEffect(() => {
    document.title = `${name} – NeuroPhysics`;
    const press = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("dialog, :popover-open") && onClose();
    addEventListener("keydown", press);
    return () => {
      document.title = "NeuroPhysics";
      removeEventListener("keydown", press);
    };
  }, [name, onClose]);
  return (
    <main className={`page ${className}`} style={{ "--hue": hue } as CSSProperties}>
      <s />
      {children}
    </main>
  );
}
