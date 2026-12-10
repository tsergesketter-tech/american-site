import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { MAYA, TRIP, AUSTIN_STAYS } from '../pages/AAdvantage/data';

// Demo state for the signed-in member. Persists in localStorage so the story survives page loads.
const KEY = 'aa-demo-member-v3'; // v3: balances and seats aligned with the RCS/app trip

const initialState = () => ({
  loyaltyPoints: MAYA.loyaltyPoints,
  awardMiles: MAYA.awardMiles,
  segments: TRIP.segments.map((s) => ({ ...s })),
  hotelBooked: null,
  signals: [], // { type: 'stay_viewed' | 'route_searched', id, label, at }
  conversation: [],
  // Email follow-up from the concierge (Gmail simulator at /inbox).
  inbox: { requested: false, delivered: false, thread: [], read: false },
});

const load = () => {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...initialState(), ...JSON.parse(raw) } : initialState();
  } catch {
    return initialState();
  }
};

const MemberContext = createContext(null);

export const useMember = () => {
  const ctx = useContext(MemberContext);
  if (!ctx) throw new Error('useMember must be used inside MemberProvider');
  return ctx;
};

export const MemberProvider = ({ children }) => {
  const [state, setState] = useState(load);
  // Transient page directives the agent sends (not persisted): projected LP, highlighted region.
  const [pageFocus, setPageFocus] = useState({ projection: null, highlight: null, paths: false });
  // Open/closed survives reloads and page changes so the concierge never disappears mid-demo.
  const [panelOpen, setPanelOpenRaw] = useState(() => {
    try { return localStorage.getItem('aa-demo-panel-open') === '1'; } catch { return false; }
  });
  const setPanelOpen = useCallback((v) => {
    setPanelOpenRaw((prev) => {
      const next = typeof v === 'function' ? v(prev) : v;
      try { localStorage.setItem('aa-demo-panel-open', next ? '1' : '0'); } catch { /* storage blocked */ }
      return next;
    });
  }, []);
  const [pendingPrompt, setPendingPrompt] = useState(null);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or blocked */ }
  }, [state]);

  const addSignal = useCallback((signal) => {
    setState((s) => ({
      ...s,
      signals: [{ ...signal, at: Date.now() }, ...s.signals.filter((x) => x.id !== signal.id)].slice(0, 10),
    }));
  }, []);

  const upgradeSegment = useCallback((segmentId, { seat, lp, miles = 0 }) => {
    setState((s) => ({
      ...s,
      loyaltyPoints: s.loyaltyPoints + lp,
      // Loyalty Points show as projected; earned miles post after travel, so only a miles payment moves the balance.
      awardMiles: s.awardMiles - miles,
      segments: s.segments.map((seg) =>
        seg.id === segmentId ? { ...seg, cabin: 'First', seat, upgraded: true } : seg
      ),
    }));
  }, []);

  const bookHotel = useCallback((stay, lp) => {
    setState((s) => ({ ...s, hotelBooked: stay.id, loyaltyPoints: s.loyaltyPoints + lp }));
  }, []);

  const setConversation = useCallback((updater) => {
    setState((s) => ({ ...s, conversation: typeof updater === 'function' ? updater(s.conversation) : updater }));
  }, []);

  const setInbox = useCallback((updater) => {
    setState((s) => ({ ...s, inbox: typeof updater === 'function' ? updater(s.inbox) : { ...s.inbox, ...updater } }));
  }, []);

  const requestCardEmail = useCallback(() => {
    setState((s) => (s.inbox.requested ? s : { ...s, inbox: { ...s.inbox, requested: true, requestedAt: Date.now() } }));
  }, []);

  const reset = useCallback(() => {
    setState(initialState());
    setPageFocus({ projection: null, highlight: null, paths: false });
  }, []);

  const openConcierge = useCallback((prompt, intent) => {
    setPanelOpen(true);
    if (prompt) setPendingPrompt({ text: prompt, intent, id: Date.now() });
  }, [setPanelOpen]);

  // Upstream signal: a search to Austin (or ?persona=maya for a quick demo start) personalizes the homepage.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('persona') === 'maya') {
      addSignal({ type: 'route_searched', id: 'ORD-AUS', label: 'Chicago to Austin, Dec 4' });
    }
  }, [addSignal]);

  const personalized = state.signals.some((x) => x.type === 'route_searched' && x.id.endsWith('AUS'))
    || state.signals.some((x) => x.type === 'stay_viewed');

  const viewedStay = useMemo(() => {
    const sig = state.signals.find((x) => x.type === 'stay_viewed');
    return sig ? AUSTIN_STAYS.find((h) => h.id === sig.id) : null;
  }, [state.signals]);

  const value = {
    member: MAYA,
    ...state,
    viewedStay,
    personalized,
    addSignal,
    upgradeSegment,
    bookHotel,
    setConversation,
    setInbox,
    requestCardEmail,
    reset,
    pageFocus,
    setPageFocus,
    panelOpen,
    setPanelOpen,
    openConcierge,
    pendingPrompt,
    clearPendingPrompt: () => setPendingPrompt(null),
  };

  return <MemberContext.Provider value={value}>{children}</MemberContext.Provider>;
};
