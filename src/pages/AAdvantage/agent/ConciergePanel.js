import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useMember } from '../../../context/MemberContext';
import { sendMessage, sendAction, conciergeMode } from './client';
import { UpgradePass, HotelOffer, CardOffer, BenefitsTable } from './OfferCards';
import { ValueCard, PathsCard, CheckoutCard, ReceiptCard } from './JourneyCards';
import { VALUE_PROMPT, OFFERS_PROMPT, checkoutTurn, paidTurn } from './journey';
import { UPGRADE_OFFER, fmt } from '../data';
import { Close, Check, Flightsymbol, Send, Sparkle } from '../icons';
import { trackCustomEvent } from '../../../services/salesforceTracking';

const STEP_MS = 700;
const PAY_MS = 2200;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const track = (name, data) => { try { trackCustomEvent(name, data); } catch { /* beacon not configured */ } };
const uid = (p) => `${p}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

// Plain-text replies with paragraph breaks and **bold**, nothing more.
const Rich = ({ text }) => text.split(/\n\n+/).map((para, i) => (
  <p key={i} className="cg-p">
    {para.split(/(\*\*[^*]+\*\*)/).map((part, j) => (part.startsWith('**')
      ? <strong key={j} className="font-semibold text-[color:var(--aa-ink)]">{part.slice(2, -2)}</strong>
      : <React.Fragment key={j}>{part}</React.Fragment>))}
  </p>
));

const Avatar = () => <span className="cg-avatar" aria-hidden="true"><Sparkle className="w-4 h-4" /></span>;

const ConciergePanel = () => {
  const m = useMember();
  const { panelOpen, setPanelOpen, conversation, setConversation, pendingPrompt, clearPendingPrompt, setPageFocus } = m;
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [typing, setTyping] = useState(null); // { steps, done } while the agent is working
  const bodyRef = useRef(null);
  const ctxRef = useRef(m);
  ctxRef.current = m;

  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [conversation, typing]);

  useEffect(() => {
    if (!panelOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setPanelOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelOpen, setPanelOpen]);

  const applyDirectives = (d = {}) => {
    setPageFocus((f) => ({
      projection: 'projection' in d ? d.projection : f.projection,
      highlight: d.highlight ?? f.highlight,
      paths: d.paths ?? f.paths,
    }));
  };

  const clearChips = () => setConversation((c) => c.map((t) => ({ ...t, chips: [] })));
  const patchTurn = (id, patch) => setConversation((c) => c.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  const say = (text) => setConversation((c) => [...c.map((t) => ({ ...t, chips: [] })), { id: uid('u'), role: 'you', text }]);

  // The agent "works": a typing bubble shows what it is checking, then the message lands.
  const play = useCallback(async (res) => {
    const steps = res.steps || [];
    setTyping({ steps, done: 0 });
    await wait(steps.length ? 450 : 700);
    for (let i = 0; i < steps.length; i += 1) {
      await wait(STEP_MS); // eslint-disable-line no-await-in-loop
      setTyping({ steps, done: i + 1 });
    }
    setTyping(null);
    setConversation((c) => [...c, { id: uid('a'), role: 'agent', ...res, done: true }]);
    applyDirectives(res.directives);
  }, [setConversation]);

  const ask = useCallback(async (text, intent) => {
    const q = text.trim();
    if (!q || busy) return;
    setBusy(true);
    setDraft('');
    say(q);
    track('Concierge_Ask', { question: q, intent });
    try {
      await play(await sendMessage(q, ctxRef.current, intent));
    } catch {
      setTyping(null);
      await play({ steps: [], text: 'I couldn’t reach your account just now. Your trip and offers are still on this page.', offers: [], chips: [], directives: {} });
    } finally {
      setBusy(false);
    }
  }, [busy, play]);

  useEffect(() => {
    if (panelOpen && pendingPrompt) {
      clearPendingPrompt();
      ask(pendingPrompt.text);
    }
  }, [panelOpen, pendingPrompt]);

  // Journey: member picks an option -> checkout card -> pays -> receipt.
  const choose = async (turnId, option) => {
    if (busy) return;
    setBusy(true);
    patchTurn(turnId, { chosen: option.id });
    say(option.id === 'bundle' ? 'Let’s do the bundle.' : option.id === 'upgrade' ? 'Just the upgrade, please.' : 'Just the hotel, please.');
    track('Concierge_Choose', { optionId: option.id, price: option.price });
    setPageFocus((f) => ({
      ...f,
      projection: { upgrade: option.items.find((i) => i.key === 'upgrade')?.lp || 0, hotel: option.items.find((i) => i.key === 'hotel')?.lp || 0 },
    }));
    await play(checkoutTurn(option, ctxRef.current.loyaltyPoints));
    setBusy(false);
  };

  const pay = async (turn, items) => {
    setBusy(true);
    clearChips();
    patchTurn(turn.id, { checkout: 'paying' });
    await wait(PAY_MS);
    const ctx = ctxRef.current;
    let lpAfter = ctx.loyaltyPoints;
    items.forEach((i) => {
      if (i.key === 'upgrade') m.upgradeSegment(UPGRADE_OFFER.segmentId, { seat: UPGRADE_OFFER.seat, lp: i.lp });
      if (i.key === 'hotel') m.bookHotel(i.stay, i.lp);
      lpAfter += i.lp;
    });
    patchTurn(turn.id, { checkout: 'paid' });
    track('Concierge_Purchase', { optionId: turn.offers[0].option.id, revenue: items.reduce((n, i) => n + i.price, 0), items: items.map((i) => i.key).join(',') });
    await play(paidTurn({ option: turn.offers[0].option, items, lpAfter }));
    setBusy(false);
  };

  const cancelCheckout = (turn) => {
    patchTurn(turn.id, { checkout: 'cancelled' });
    setConversation((c) => {
      const pathsTurn = [...c].reverse().find((t) => t.offers?.some((o) => o.kind === 'paths'));
      return c.map((t) => (t.id === pathsTurn?.id ? { ...t, chosen: null } : t));
    });
    setPageFocus((f) => ({ ...f, projection: null }));
  };

  // Legacy offer cards (organic answers, embedded planner hand-offs).
  const acceptUpgrade = async (offer) => {
    const cash = offer.payWith === 'cash';
    const lp = cash ? UPGRADE_OFFER.lp : 0;
    m.upgradeSegment(UPGRADE_OFFER.segmentId, { seat: UPGRADE_OFFER.seat, lp, miles: cash ? 0 : UPGRADE_OFFER.miles });
    setBusy(true);
    clearChips();
    const after = { ...ctxRef.current, loyaltyPoints: ctxRef.current.loyaltyPoints + lp };
    await play(cash ? await sendAction('upgrade', after) : {
      steps: [], text: `Done. You’re in seat ${UPGRADE_OFFER.seat} in First, paid with ${fmt(UPGRADE_OFFER.miles)} miles.`, offers: [], chips: [], directives: { highlight: 'ORD-DFW' },
    });
    setBusy(false);
  };
  const acceptHotel = async (offer) => {
    m.bookHotel(offer.stay, offer.lp);
    setBusy(true);
    clearChips();
    await play(await sendAction('hotel', { ...ctxRef.current, loyaltyPoints: ctxRef.current.loyaltyPoints + offer.lp }));
    setBusy(false);
  };

  const upgraded = m.segments.some((s) => s.upgraded);

  const renderOffer = (o, turn) => {
    switch (o.kind) {
      case 'value': return <ValueCard key={o.id} />;
      case 'paths': return <PathsCard key={o.id} offer={o} chosen={turn.chosen} disabled={busy || Boolean(turn.chosen)} onChoose={(opt) => choose(turn.id, opt)} />;
      case 'checkout': return turn.checkout === 'cancelled'
        ? <p key={o.id} className="text-[0.88rem] text-[color:var(--aa-muted)]">Checkout closed.</p>
        : <CheckoutCard key={o.id} offer={o} state={turn.checkout} loyaltyPoints={m.loyaltyPoints} onPay={(items) => pay(turn, items)} onCancel={() => cancelCheckout(turn)} />;
      case 'receipt': return <ReceiptCard key={o.id} offer={o} />;
      case 'upgrade': return <UpgradePass key={o.id} offer={o} onAccept={acceptUpgrade} accepted={upgraded} />;
      case 'hotel': return <HotelOffer key={o.id} offer={o} onAccept={acceptHotel} accepted={m.hotelBooked === o.stay.id} />;
      case 'card': return <CardOffer key={o.id} offer={o} onSelect={() => track('Concierge_Card_Click', { offerId: o.id })} />;
      case 'benefits': return <BenefitsTable key={o.id} offer={o} />;
      default: return null;
    }
  };

  const last = conversation[conversation.length - 1];
  const starters = conversation.length === 0
    ? [{ label: VALUE_PROMPT, intent: 'value' }, { label: OFFERS_PROMPT, intent: 'offers' }, { label: 'Keep Platinum next year', intent: 'keep' }]
    : last?.role === 'agent' ? last.chips || [] : [];

  return (
    <aside
      className={`cg-panel ${panelOpen ? 'is-open' : ''}`}
      aria-label="AAdvantage Concierge"
      aria-hidden={!panelOpen}
      inert={panelOpen ? undefined : ''}
    >
      <header className="cg-head">
        <div className="flex items-center gap-3 px-5 py-3.5">
          <span className="cg-avatar is-lg" aria-hidden="true"><Sparkle className="w-5 h-5" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="text-[1.15rem] font-semibold text-[color:var(--aa-ink)] leading-tight">AAdvantage® Concierge</h2>
            <p className="text-[0.85rem] text-[color:var(--aa-muted)]">Chicago to Austin, Fri, Dec 4 · KXPQ7M</p>
          </div>
          <button type="button" onClick={() => setPanelOpen(false)} className="w-9 h-9 -mr-2 flex items-center justify-center text-[color:var(--aa-link)] hover:bg-[#eef6fc] rounded" aria-label="Close concierge">
            <Close className="w-6 h-6" />
          </button>
        </div>
      </header>

      <div ref={bodyRef} className="cg-body cg-chat" aria-live="polite">
        <div className="cg-msg">
          <Avatar />
          <div className="cg-bubble">
            <Rich text={`Hi ${m.member.firstName}. I can see your Friday trip to Austin and your AAdvantage® account, so ask me anything about either.`} />
          </div>
        </div>

        {conversation.map((t) => (t.role === 'you' ? (
          <div key={t.id} className="cg-msg is-you cg-enter"><div className="cg-bubble">{t.text}</div></div>
        ) : (
          <div key={t.id} className="cg-msg cg-enter">
            <Avatar />
            <div className="cg-stack">
              {t.directives?.celebrate && !t.offers?.some((o) => o.kind === 'receipt') && <StatusMoment lp={m.loyaltyPoints} />}
              {t.text && <div className="cg-bubble"><Rich text={t.text} /></div>}
              {t.offers?.map((o) => renderOffer(o, t))}
              {t.textAfter && <div className="cg-bubble"><Rich text={t.textAfter} /></div>}
            </div>
          </div>
        )))}

        {typing && (
          <div className="cg-msg cg-enter" role="status">
            <Avatar />
            <div className="cg-bubble cg-typing">
              <span className="cg-dots" aria-hidden="true"><i /><i /><i /></span>
              {typing.steps.length > 0 && (
                <ul className="cg-work">
                  {typing.steps.slice(0, typing.done + 1).map((s, i) => (
                    <li key={s} className={i < typing.done ? 'is-done' : ''}>
                      {i < typing.done ? <Check className="w-3.5 h-3.5" /> : <span className="cg-spin" />}{s}
                    </li>
                  ))}
                </ul>
              )}
              {!typing.steps.length && <span className="sr-only">Concierge is typing</span>}
            </div>
          </div>
        )}

        {!typing && !busy && starters.length > 0 && (
          <div className="cg-suggest cg-enter" aria-label="Suggested questions">
            {starters.map((c) => (
              <button key={c.label} type="button" className="cg-chip" onClick={() => ask(c.label, c.intent)}>{c.label}</button>
            ))}
          </div>
        )}
      </div>

      <form className="cg-composer px-4 pt-3 pb-2.5" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
        <div className="cg-compose">
          <label htmlFor="cg-input" className="sr-only">Message the concierge</label>
          <input
            id="cg-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Message the concierge"
            autoComplete="off"
          />
          <button type="submit" disabled={!draft.trim() || busy} aria-label="Send"><Send className="w-5 h-5" /></button>
        </div>
        <div className="mt-2 flex items-center justify-between text-[0.75rem] text-[color:var(--aa-muted)]">
          <span>Powered by Agentforce{conciergeMode() === 'agentforce' ? '' : ' (demo mode)'}</span>
          <button type="button" className="hover:underline" onClick={() => { setPanelOpen(false); m.reset(); }}>Reset demo</button>
        </div>
      </form>
    </aside>
  );
};

const StatusMoment = ({ lp }) => (
  <div className="cg-card cg-plat-only">
    <div className="cg-plat">
      <Flightsymbol className="w-10 h-10" tone="#c9d1d8" />
      <div>
        <p className="text-[0.8rem] opacity-80">Projected status after Dec 4</p>
        <p className="text-[1.15rem] font-semibold">AAdvantage Platinum®</p>
        <p className="text-[0.82rem] opacity-80 tabular-nums">{fmt(lp)} of 75,000 Loyalty Points</p>
      </div>
    </div>
  </div>
);

export default ConciergePanel;
