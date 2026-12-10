import React, { useState, useEffect, useRef, useCallback } from 'react';

// The demo story runs on Wed Dec 16, 2026. Everything "today" in the calendar keys off this one constant.
export const DEMO_TODAY = '2026-12-16';
export const DEFAULT_DEPART_DATE = '2026-12-18';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const pad = (n) => String(n).padStart(2, '0');
export const parseISO = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const toISO = (dt) => `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
const addDays = (dt, n) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() + n);
const monthStart = (dt) => new Date(dt.getFullYear(), dt.getMonth(), 1);
const addMonths = (dt, n) => new Date(dt.getFullYear(), dt.getMonth() + n, 1);
const monthIndex = (dt) => dt.getFullYear() * 12 + dt.getMonth();
const longLabel = (dt) => `${WEEKDAYS[dt.getDay()]}, ${MONTHS[dt.getMonth()]} ${dt.getDate()}, ${dt.getFullYear()}`;
// AA shows dates in the field as MM/DD/YYYY
export const formatField = (iso) => {
  const dt = parseISO(iso);
  return `${pad(dt.getMonth() + 1)}/${pad(dt.getDate())}/${dt.getFullYear()}`;
};

const BLUE = '#1c4f8c';

const Arrow = ({ dir, onClick, label, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className={`absolute top-0 bottom-0 ${dir === 'left' ? 'left-2' : 'right-2'} px-1 text-white text-xl leading-none font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-white ${className}`}
  >
    {dir === 'left' ? '‹' : '›'}
  </button>
);

const Month = ({ first, today, selected, focusISO, onPick, onFocusDay, header, hiddenOnSmall }) => {
  const year = first.getFullYear();
  const month = first.getMonth();
  const lead = first.getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < lead; i += 1) cells.push(null);
  for (let d = 1; d <= count; d += 1) cells.push(new Date(year, month, d));
  return (
    <div className={`${hiddenOnSmall ? 'hidden sm:block' : ''} flex-1 min-w-[17rem]`}>
      <div className="relative text-center text-white font-bold py-2 text-[15px]" style={{ background: 'linear-gradient(#1469b3, #00356f)' }}>
        {MONTHS[month]} {year}
        {header}
      </div>
      <div className="grid grid-cols-7 px-2 pt-3 pb-3" role="grid" aria-label={`${MONTHS[month]} ${year}`}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w, i) => (
          <div key={i} role="columnheader" aria-label={WEEKDAYS[i]} className="text-center font-bold text-[#5b616b] text-sm pb-2">{w}</div>
        ))}
        {cells.map((dt, i) => {
          if (!dt) return <div key={`e${i}`} role="gridcell" />;
          const iso = toISO(dt);
          const past = iso < toISO(today);
          const isToday = iso === toISO(today);
          const isSel = iso === selected;
          const isFocus = iso === focusISO;
          return (
            <div key={iso} role="gridcell" className={`flex items-center justify-center py-1 ${isToday ? 'bg-[#e8edef]' : ''}`}>
              <button
                type="button"
                data-iso={iso}
                disabled={past}
                tabIndex={isFocus ? 0 : -1}
                aria-label={`${longLabel(dt)}${isToday ? ', today' : ''}${isSel ? ', selected' : ''}`}
                aria-current={isToday ? 'date' : undefined}
                aria-pressed={isSel}
                onClick={() => onPick(iso)}
                onFocus={() => onFocusDay(iso)}
                className={`w-9 h-9 rounded-full text-[15px] flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#0078d2] ${
                  past
                    ? 'line-through text-[#1c4f8c] opacity-70 cursor-default'
                    : isSel
                    ? 'bg-[#0078d2] text-white font-semibold'
                    : isToday
                    ? 'ring-2 ring-[#0078d2] text-[#1c4f8c] hover:bg-white'
                    : 'text-[#1c4f8c] hover:bg-[#e5f0fa]'
                }`}
                style={past ? undefined : { color: isSel ? '#fff' : BLUE }}
              >
                {dt.getDate()}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Popover calendar in the style of aa.com: two months, struck-through past days, Today / Close footer.
const DatePicker = ({ id, value, onChange, ariaLabel = 'Depart date' }) => {
  const today = parseISO(DEMO_TODAY);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState(() => monthStart(parseISO(value)));
  const [focusISO, setFocusISO] = useState(value);
  const fieldRef = useRef(null);
  const popRef = useRef(null);
  const wantFocus = useRef(false);

  const openPicker = () => {
    const base = value >= DEMO_TODAY ? value : DEMO_TODAY;
    setView(monthStart(parseISO(base)));
    setFocusISO(base);
    wantFocus.current = true;
    setOpen(true);
  };

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus) fieldRef.current?.focus();
  }, []);

  const pick = (iso) => {
    onChange(iso);
    close();
  };

  // Move DOM focus onto the focused day after open / keyboard navigation.
  useEffect(() => {
    if (!open || !wantFocus.current) return;
    const el = popRef.current?.querySelector(`button[data-iso="${focusISO}"]`);
    if (el) {
      el.focus();
      wantFocus.current = false;
    }
  }, [open, focusISO, view]);

  // Click outside closes without stealing focus.
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (popRef.current?.contains(e.target) || fieldRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const moveFocus = (target) => {
    if (toISO(target) < DEMO_TODAY) target = today;
    const m = monthIndex(target);
    const v = monthIndex(view);
    if (m < v) setView(monthStart(target));
    else if (m > v + 1) setView(addMonths(monthStart(target), -1));
    wantFocus.current = true;
    setFocusISO(toISO(target));
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    const cur = parseISO(focusISO);
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (moves[e.key]) {
      e.preventDefault();
      moveFocus(addDays(cur, moves[e.key]));
    } else if (e.key === 'PageDown' || e.key === 'PageUp') {
      e.preventDefault();
      const n = e.key === 'PageDown' ? 1 : -1;
      moveFocus(new Date(cur.getFullYear(), cur.getMonth() + n, Math.min(cur.getDate(), new Date(cur.getFullYear(), cur.getMonth() + n + 1, 0).getDate())));
    }
  };

  const canGoBack = monthIndex(view) > monthIndex(today);
  const page = (n) => {
    setView((v) => addMonths(v, n));
  };
  // Keep the roving tab stop on a visible day when paging with the arrows.
  const focusVisible = (() => {
    const f = parseISO(focusISO);
    const m = monthIndex(f);
    const v = monthIndex(view);
    if (m === v || m === v + 1) return focusISO;
    return toISO(new Date(view.getFullYear(), view.getMonth(), 1)) < DEMO_TODAY ? DEMO_TODAY : toISO(view);
  })();

  return (
    <div className="relative">
      <button
        type="button"
        id={id}
        ref={fieldRef}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${ariaLabel}: ${longLabel(parseISO(value))}`}
        onClick={() => (open ? close(false) : openPicker())}
        className="w-full px-4 py-3 border border-gray-300 rounded bg-white text-left flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-aa-light-blue"
      >
        <span>{formatField(value)}</span>
        <svg className="w-5 h-5 text-aa-light-blue" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3M4 11h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z" />
        </svg>
      </button>

      {open && (
        <div
          ref={popRef}
          role="dialog"
          aria-label="Choose a date"
          onKeyDown={onKeyDown}
          className="absolute z-30 right-0 mt-1 bg-white border border-gray-300 shadow-xl w-[min(36rem,calc(100vw-2rem))]"
        >
          <div className="flex">
              <Month
                first={view}
                today={today}
                selected={value}
                focusISO={focusVisible}
                onPick={pick}
                onFocusDay={setFocusISO}
                header={
                  <>
                    {canGoBack && <Arrow dir="left" label="Previous month" onClick={() => page(-1)} />}
                    <Arrow dir="right" label="Next month" onClick={() => page(1)} className="sm:hidden" />
                  </>
                }
              />
            <div className="hidden sm:block w-px bg-gray-300" aria-hidden="true" />
            <Month
              first={addMonths(view, 1)}
              today={today}
              selected={value}
              focusISO={focusVisible}
              onPick={pick}
              onFocusDay={setFocusISO}
              hiddenOnSmall
              header={<Arrow dir="right" label="Next month" onClick={() => page(1)} />}
            />
          </div>
          <div className="flex justify-between bg-[#e8edef] px-3 py-2 text-[15px]">
            <button type="button" onClick={() => pick(DEMO_TODAY)} className="text-[#1c5aa6] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d2]">Today</button>
            <button type="button" onClick={() => close()} className="text-[#1c5aa6] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d2]">Close</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatePicker;
