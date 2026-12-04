"use client";
import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Upload } from "lucide-react";

type EpubRendition = {
  display: () => Promise<unknown>;
  next: () => Promise<unknown>;
  prev: () => Promise<unknown>;
  destroy: () => void;
};

type EpubBook = {
  ready: Promise<unknown>;
  package: { metadata: { title?: string } };
  renderTo: (
    element: HTMLElement,
    options: { width: string; height: string; flow: "paginated"; spread: "none" }
  ) => EpubRendition;
  destroy: () => void;
};

export default function EpubReader() {
  const host = useRef<HTMLDivElement>(null);
  const book = useRef<EpubBook | null>(null);
  const rendition = useRef<EpubRendition | null>(null);
  const [label, setLabel] = useState("কোনো EPUB বই খোলা হয়নি");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function open(file: File) {
    setBusy(true);
    setError("");
    try {
      if (file.size > 80 * 1024 * 1024) {
        throw new Error("EPUB সর্বোচ্চ ৮০ MB হতে পারে।");
      }
      const buffer = await file.arrayBuffer();
      const epub = await import("epubjs");
      book.current = epub.default(buffer) as unknown as EpubBook;
      await book.current.ready;
      setLabel(book.current.package.metadata.title || file.name);
      if (host.current) {
        rendition.current = book.current.renderTo(host.current, {
          width: "100%",
          height: "100%",
          flow: "paginated",
          spread: "none",
        });
        await rendition.current.display();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "EPUB খোলা যায়নি।");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") rendition.current?.next();
      if (e.key === "ArrowLeft") rendition.current?.prev();
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      try {
        rendition.current?.destroy();
        book.current?.destroy();
      } catch {}
    };
  }, []);

  return (
    <section className="card epub-reader">
      <div className="toolbar">
        <label className="btn-secondary">
          <Upload size={15} /> EPUB খুলুন
          <input
            hidden
            type="file"
            accept=".epub,application/epub+zip"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void open(f);
              e.currentTarget.value = "";
            }}
          />
        </label>
        <strong>
          <BookOpen size={16} /> {label}
        </strong>
        <button onClick={() => rendition.current?.prev()}>
          <ChevronLeft /> আগের পৃষ্ঠা
        </button>
        <button onClick={() => rendition.current?.next()}>
          পরের পৃষ্ঠা <ChevronRight />
        </button>
      </div>
      {busy && <p>বই লোড হচ্ছে…</p>}
      {error && <p role="alert">{error}</p>}
      <div ref={host} className="epub-stage" />
      <p className="muted">পৃষ্ঠা পরিবর্তনে কিবোর্ডের ← → ব্যবহার করা যায়।</p>
    </section>
  );
}
