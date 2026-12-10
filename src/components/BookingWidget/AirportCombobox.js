import React, { useState, useRef, useEffect, useMemo } from 'react';

// Airport picker in the style of aa.com: type a code or city, pick from a plain list.
const AirportCombobox = ({ id, label, value, onChange, airports }) => {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const listId = `${id}-list`;

  const selected = airports.find((a) => a.code === value);
  const labelOf = (a) => (a ? `${a.code} - ${a.name.replace(/\s*\([A-Z]{3}\)$/, '')}` : '');
  const nameOf = (a) => a.name.replace(/\s*\([A-Z]{3}\)$/, '');

  const results = useMemo(() => {
    const q = (editing ? query : '').trim().toLowerCase();
    if (!q) return airports;
    const starts = airports.filter((a) => a.code.toLowerCase().startsWith(q));
    const rest = airports.filter(
      (a) => !starts.includes(a) && (a.name.toLowerCase().includes(q) || a.city.toLowerCase().includes(q))
    );
    return [...starts, ...rest];
  }, [airports, query, editing]);

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.children[active];
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const openList = () => {
    if (open) return;
    setEditing(false);
    setQuery('');
    setActive(Math.max(0, airports.findIndex((a) => a.code === value)));
    setOpen(true);
  };

  const choose = (a) => {
    if (a) onChange(a.code);
    setOpen(false);
    setEditing(false);
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) openList();
      else setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) openList();
      else setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      if (open) {
        e.preventDefault();
        choose(results[active]);
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setEditing(false);
      }
    }
  };

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && results[active] ? `${id}-opt-${results[active].code}` : undefined}
        autoComplete="off"
        spellCheck={false}
        value={editing ? query : labelOf(selected)}
        onFocus={(e) => {
          e.target.select();
          openList();
        }}
        onClick={openList}
        onChange={(e) => {
          setEditing(true);
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onBlur={() => {
          setOpen(false);
          setEditing(false);
        }}
        onKeyDown={onKeyDown}
        className="w-full px-4 py-3 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-aa-light-blue bg-white"
      />
      {open && (
        <ul
          id={listId}
          ref={listRef}
          role="listbox"
          aria-label={`${label} airports`}
          className="absolute z-30 left-0 right-0 mt-1 max-h-72 overflow-auto bg-white border border-gray-300 rounded-sm shadow-md min-w-[18rem]"
        >
          {results.length === 0 && <li role="presentation" className="px-4 py-3 text-sm text-[#5f6f7c]">No airports found</li>}
          {results.map((a, i) => {
            const isSel = a.code === value;
            return (
              <li
                key={a.code}
                id={`${id}-opt-${a.code}`}
                role="option"
                aria-selected={isSel}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(a)}
                onMouseEnter={() => setActive(i)}
                className={`flex items-baseline gap-3 px-4 py-2.5 cursor-pointer text-[15px] ${i === active ? 'bg-[#e8f1f8]' : 'bg-white'}`}
              >
                <span className="w-9 font-bold text-[#0078d2]">{a.code}</span>
                <span className={`flex-1 min-w-0 truncate ${isSel ? 'font-semibold text-[#36495a]' : 'text-[#5f6f7c]'}`}>
                  {nameOf(a)}
                </span>
                {isSel && (
                  <svg className="w-4 h-4 text-[#0078d2] shrink-0 self-center" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default AirportCombobox;
