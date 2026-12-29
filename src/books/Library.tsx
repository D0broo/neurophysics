import { useEffect, useRef, useState } from "react";
import Dialog from "../Dialog";
import Icon from "../Icon";
import Key from "../Key";
import { bookOf, books, chapterAt, printed, unprinted, type Place } from "./books";
import { code } from "../lang";
import Paper from "./Paper";
import { original } from "./parts";

const plain = (s: string) => s.toLowerCase().replaceAll("ё", "е").replace(/['’ʼ]/g, "");

type Props = { place: Place; onPlace: (place: Place) => void; onClose: () => void };

// The reader of the textbooks.
export default function Library({ place, onPlace, onClose }: Props) {
  const { page, heading } = place;
  const book = bookOf(place.book);
  const chapter = chapterAt(book, page);
  const [zoom, setZoom] = useState(1);
  const [filter, setFilter] = useState("");
  // In a narrow window either the contents or the page is seen.
  const [list, setList] = useState(false);
  const toc = useRef<HTMLDivElement>(null);
  const url = `/sources/${code}/${book.id}.pdf`;

  function jump(page: number) {
    if (!Number.isInteger(page) || page < 1 || page > book.pages) return;
    onPlace({ book: book.id, page });
    setList(false);
  }
  useEffect(() => {
    if (!filter) toc.current!.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [chapter, filter, list]);
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowLeft") jump(page - 1);
      if (e.key === "ArrowRight") jump(page + 1);
    };
    addEventListener("keydown", press);
    return () => removeEventListener("keydown", press);
  });

  const found = book.chapters.filter((c) => plain(c.title).includes(plain(filter.trim())));
  return (
    <Dialog
      title="Материалы"
      className="library"
      onClose={onClose}
      tools={
        <>
          <Key className="toggle" aria-label="Разделы книги" aria-expanded={list} onClick={() => setList(!list)}>
            <Icon name={list ? "book" : "list"} />
          </Key>
          <label className="picker">
            <span>{book.title}</span>
            <Icon name="down" />
            <select
              aria-label="Выбрать книгу"
              value={book.id}
              onChange={(e) => {
                setFilter("");
                setZoom(1);
                onPlace({ book: e.target.value, page: 1 });
              }}
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} ({b.pages})
                </option>
              ))}
            </select>
          </label>
          <Key href={`${original(url)}#page=${page}`} target="_blank" rel="noopener" aria-label="Открыть оригинал PDF">
            <span>PDF</span>
            <Icon name="open" />
          </Key>
        </>
      }
    >
      <div className="shelf" data-list={list}>
        <div className="toc">
          <label>
            <Icon name="search" />
            <input value={filter} placeholder="Поиск по разделам" aria-label="Поиск по разделам" onChange={(e) => setFilter(e.target.value)} />
          </label>
          <div ref={toc}>
            {found.map((c) => (
              <div key={c.title}>
                <button aria-current={c === chapter} onClick={() => jump(c.page)}>
                  <span>{c.title}</span>
                  <small>{printed(book, c.page)}</small>
                </button>
                {c.tasks && (
                  <p>
                    <button onClick={() => jump(c.tasks!)}>Задания {printed(book, c.tasks)}</button>
                    <button onClick={() => jump(c.answers!)}>Ответы {printed(book, c.answers!)}</button>
                  </p>
                )}
              </div>
            ))}
            {!found.length && <p>Нет совпадений</p>}
          </div>
        </div>
        <div className="reader">
          <div className="now">
            <span>{heading ?? chapter.title}</span>
            <small>с. {printed(book, page)}</small>
          </div>
          <Paper key={url} url={url} page={page} zoom={zoom} />
          <footer>
            <div>
              <Key aria-label="Предыдущая страница" disabled={page === 1} onClick={() => jump(page - 1)}>
                <Icon name="left" />
              </Key>
              <label>
                <span>Стр.</span>
                <input
                  key={book.id + page}
                  type="number"
                  min={printed(book, 1)}
                  max={printed(book, book.pages)}
                  defaultValue={printed(book, page)}
                  aria-label="Страница книги"
                  onFocus={(e) => e.target.select()}
                  onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                  onBlur={(e) => {
                    const { valueAsNumber, validity } = e.currentTarget;
                    if (validity.valid) jump(unprinted(book, valueAsNumber));
                    else e.currentTarget.value = String(printed(book, page));
                  }}
                />
                / {printed(book, book.pages)}
              </label>
              <Key aria-label="Следующая страница" disabled={page === book.pages} onClick={() => jump(page + 1)}>
                <Icon name="right" />
              </Key>
            </div>
            <div>
              <Key aria-label="Уменьшить" disabled={zoom <= 0.5} onClick={() => setZoom(zoom - 0.25)}>
                <Icon name="minus" />
              </Key>
              <button aria-label="Сбросить масштаб" onClick={() => setZoom(1)}>
                {zoom * 100}%
              </button>
              <Key aria-label="Увеличить" disabled={zoom >= 3} onClick={() => setZoom(zoom + 0.25)}>
                <Icon name="plus" />
              </Key>
            </div>
          </footer>
        </div>
      </div>
    </Dialog>
  );
}
