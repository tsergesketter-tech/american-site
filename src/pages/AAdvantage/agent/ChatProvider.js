import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { useMember } from '../../../context/MemberContext';
import { sendMessage, sendAction } from './client';
import { checkoutTurn, paidTurn, openingTurn } from './journey';
import { UPGRADE_OFFER, fmt } from '../data';
import { trackCustomEvent } from '../../../services/salesforceTracking';

// One concierge conversation, shared by every surface that shows it (trip card inline, side panel).
// Transcript lives in MemberContext (persisted); transient "agent is working" state lives here.

// Pacing: a visible "Thinking" beat, then each lookup step, then a short pause before the reply.
// ?fast shortens everything for rehearsals and screenshots.
const PACE = new URLSearchParams(window.location.search).has('fast') ? 0.35 : 1;
const THINK_MS = 1700 * PACE;
const STEP_MS = 1150 * PACE;
const SETTLE_MS = 550 * PACE;
const PAY_MS = 2200;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const track = (name, data) => { try { trackCustomEvent(name, data); } catch { /* beacon not configured */ } };
const uid = (p) => `${p}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

const ChatContext = createContext(null);
export const useChat = () => useContext(ChatContext);

export const ChatProvider = ({ children }) => {
  const m = useMember();
  const { setConversation, setPageFocus } = m;
  const [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState(null); // { steps, done }
  const ctxRef = useRef(m);
  ctxRef.current = m;
  const busyRef = useRef(false);
  const lock = (v) => { busyRef.current = v; setBusy(v); };

  const applyDirectives = useCallback((d = {}) => {
    setPageFocus((f) => ({
      projection: 'projection' in d ? d.projection : f.projection,
      highlight: d.highlight ?? f.highlight,
      paths: d.paths ?? f.paths,
    }));
  }, [setPageFocus]);

  const patchTurn = useCallback((id, patch) => setConversation((c) => c.map((t) => (t.id === id ? { ...t, ...patch } : t))), [setConversation]);
  const say = useCallback((text) => setConversation((c) => [...c.map((t) => ({ ...t, chips: [] })), { id: uid('u'), role: 'you', text }]), [setConversation]);

  // The personalized opener is written into the transcript the first time any surface shows the chat.
  const ensureOpener = useCallback(() => {
    setConversation((c) => (c.length ? c : [{ id: uid('a'), role: 'agent', opener: true, ...openingTurn(ctxRef.current) }]));
  }, [setConversation]);

  const play = useCallback(async (res) => {
    const steps = res.steps || [];
    setTyping({ steps, done: 0, thinking: true });
    await wait(THINK_MS);
    if (steps.length) {
      setTyping({ steps, done: 0 });
      for (let i = 0; i < steps.length; i += 1) {
        await wait(STEP_MS); // eslint-disable-line no-await-in-loop
        setTyping({ steps, done: i + 1 });
      }
      await wait(SETTLE_MS);
    }
    setTyping(null);
    setConversation((c) => [...c, { id: uid('a'), role: 'agent', ...res }]);
    applyDirectives(res.directives);
    if (res.effects?.includes('cardEmail')) {
      ctxRef.current.requestCardEmail();
      track('Concierge_Email_Followup', { offerId: 'citi-platinum-select' });
    }
  }, [setConversation, applyDirectives]);

  const ask = useCallback(async (text, intent) => {
    const q = (text || '').trim();
    if (!q || busyRef.current) return;
    lock(true);
    ensureOpener();
    say(q);
    track('Concierge_Ask', { question: q, intent });
    try {
      await play(await sendMessage(q, ctxRef.current, intent));
    } catch {
      setTyping(null);
      await play({ steps: [], text: 'I couldn’t reach your account just now. Your trip and offers are still on this page.', offers: [], chips: [], directives: {} });
    } finally {
      lock(false);
    }
  }, [ensureOpener, say, play]);

  const choose = useCallback(async (turnId, option) => {
    if (busyRef.current) return;
    lock(true);
    patchTurn(turnId, { chosen: option.id });
    say(option.id === 'bundle' ? 'Let’s do the bundle.' : option.id === 'upgrade' ? 'Just the upgrade, please.' : 'Just the hotel, please.');
    track('Concierge_Choose', { optionId: option.id, price: option.price });
    setPageFocus((f) => ({
      ...f,
      projection: { upgrade: option.items.find((i) => i.key === 'upgrade')?.lp || 0, hotel: option.items.find((i) => i.key === 'hotel')?.lp || 0 },
    }));
    await play(checkoutTurn(option, ctxRef.current.loyaltyPoints));
    lock(false);
  }, [patchTurn, say, play, setPageFocus]);

  const pay = useCallback(async (turn, items) => {
    lock(true);
    setConversation((c) => c.map((t) => ({ ...t, chips: [] })));
    patchTurn(turn.id, { checkout: 'paying' });
    await wait(PAY_MS);
    const ctx = ctxRef.current;
    let lpAfter = ctx.loyaltyPoints;
    items.forEach((i) => {
      if (i.key === 'upgrade') ctx.upgradeSegment(UPGRADE_OFFER.segmentId, { seat: UPGRADE_OFFER.seat, lp: i.lp });
      if (i.key === 'hotel') ctx.bookHotel(i.stay, i.lp);
      lpAfter += i.lp;
    });
    patchTurn(turn.id, { checkout: 'paid' });
    const option = turn.offers[0].option;
    track('Concierge_Purchase', { optionId: option.id, revenue: items.reduce((n, i) => n + i.price, 0), items: items.map((i) => i.key).join(',') });
    await play(paidTurn({ option, items, lpAfter }));
    lock(false);
  }, [patchTurn, play, setConversation]);

  const cancelCheckout = useCallback((turn) => {
    setConversation((c) => {
      const pathsTurn = [...c].reverse().find((t) => t.offers?.some((o) => o.kind === 'paths'));
      return c.map((t) => {
        if (t.id === turn.id) return { ...t, checkout: 'cancelled' };
        if (t.id === pathsTurn?.id) return { ...t, chosen: null };
        return t;
      });
    });
    setPageFocus((f) => ({ ...f, projection: null }));
  }, [setConversation, setPageFocus]);

  // Older single-offer cards (organic answers such as "use miles instead").
  const acceptUpgrade = useCallback(async (offer) => {
    const cash = offer.payWith === 'cash';
    const lp = cash ? UPGRADE_OFFER.lp : 0;
    const ctx = ctxRef.current;
    ctx.upgradeSegment(UPGRADE_OFFER.segmentId, { seat: UPGRADE_OFFER.seat, lp, miles: cash ? 0 : UPGRADE_OFFER.miles });
    lock(true);
    const after = { ...ctx, loyaltyPoints: ctx.loyaltyPoints + lp };
    await play(cash ? await sendAction('upgrade', after) : {
      steps: [], text: `Done. You’re in seat ${UPGRADE_OFFER.seat} in First, paid with ${fmt(UPGRADE_OFFER.miles)} miles.`, offers: [], chips: [], directives: { highlight: 'ORD-DFW' },
    });
    lock(false);
  }, [play]);

  const acceptHotel = useCallback(async (offer) => {
    const ctx = ctxRef.current;
    ctx.bookHotel(offer.stay, offer.lp);
    lock(true);
    await play(await sendAction('hotel', { ...ctx, loyaltyPoints: ctx.loyaltyPoints + offer.lp }));
    lock(false);
  }, [play]);

  const value = { busy, typing, ask, choose, pay, cancelCheckout, acceptUpgrade, acceptHotel, ensureOpener, track };
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};
