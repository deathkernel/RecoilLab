"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Command, Search, X } from "lucide-react";

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = query.trim();
    if (value) router.push(`/search?q=${encodeURIComponent(value)}`);
    setOpen(false);
  };

  return (
    <>
      <button type="button" className="command-shortcut" onClick={() => setOpen(true)}>
        <Command size={13}/> COMMAND SEARCH <kbd>CTRL K</kbd>
      </button>
      {open ? (
        <div className="command-overlay" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setOpen(false);
        }}>
          <form className="command-dialog" role="dialog" aria-modal="true" aria-label="Search archive" onSubmit={submit}>
            <div className="command-dialog__field">
              <Search size={18}/>
              <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a model, maker or historical period…" />
              <button type="button" onClick={() => setOpen(false)} aria-label="Close search"><X size={17}/></button>
            </div>
            <p>SEARCH THE PUBLISHED ARCHIVE · PRESS ENTER TO OPEN RESULTS</p>
          </form>
        </div>
      ) : null}
    </>
  );
}
