import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useMember } from '../../../context/MemberContext';
import { sendMessage, sendAction, conciergeMode } from './client';
import { UpgradePass, HotelOffer, CardOffer, BenefitsTable } from './OfferCards';
import { UPGRADE_OFFER, fmt } from '../data';
import { Close, Send, Check, Flightsymbol } from '../icons';
import { trackCustomEvent } from '../../../services/salesforceTracking';

const STEP_MS = 620;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const track = (name, data) => { try { trackCustomEvent(name, data); } catch { /* beacon not configured */ } };

const StepTick = () => (
  <svg className="cg-tick text-[#1c6b33]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.7-9.3a1 1 0 00-1.4-1.4L9 10.6 7.7 9.3a1 1 0 00-1.4 1.4l2 2a1 1 0 001.4 0l4-4z" clipRule="evenodd" />
  </svg>
);

const ConciergePanel = () => {
  const m = useMember();
  const { panelOpen, setPanelOpen, conversation, setConversation, pendingPrompt, clearPendingPrompt, setPageFocus } = m;
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const bodyRef = useRef(null);
  const inputRef = useRef(null);
  const ctxRef = useRef(m);
  ctxRef.current = m;

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [conversation]);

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
    const target = d.highlight === 'status' ? 'aa-banner-anchor' : d.highlight === 'card-offer' ? 'card-offer' : d.highlight ? 'trip' : null;
    if (target) document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Plays an agent response: steps tick in one by one, then the reply and offers land together.
  const play = useCallback(async (res) => {
    const id = `a-${Date.now()}`;
    setConversation((c) => [...c, { id, role: 'agent', ...res, stepsDone: 0, done: res.steps.length === 0 }]);
    for (let i = 0; i < res.steps.length; i += 1) {
      await wait(STEP_MS); // eslint-disable-line no-await-in-loop
      setConversation((c) => c.map((t) => (t.id === id ? { ...t, stepsDone: i + 1 } : t)));
    }
    if (res.steps.length) await wait(STEP_MS * 0.6);
    setConversation((c) => c.map((t) => (t.id === id ? { ...t, done: true } : t)));
    applyDirectives(res.directives);
  }, [setConversation]);

  const ask = useCallback(async (text, intent) => {
    const q = text.trim();
    if (!q || busy) return;
    setBusy(true);
    setDraft('');
    setConversation((c) => [...c.map((t) => ({ ...t, chips: [] })), { id: `u-${Date.now()}`, role: 'you', text: q }]);
    track('Concierge_Ask', { question: q });
    try {
      await play(await sendMessage(q, ctxRef.current, intent));
    } catch (err) {
      await play({ steps: [], text: 'The concierge couldn’t reach your account just now. Your trip and offers are still on this page.', offers: [], chips: [], directives: {} });
    } finally {
      setBusy(false);
    }
  }, [busy, play, setConversation]);

  useEffect(() => {
    if (panelOpen && pendingPrompt) {
      clearPendingPrompt();
      ask(pendingPrompt.text);
    }
  }, [panelOpen, pendingPrompt]);

  const acceptUpgrade = async (offer) => {
    const cash = offer.payWith === 'cash';
    const lp = cash ? UPGRADE_OFFER.lp : 0;
    m.upgradeSegment(UPGRADE_OFFER.segmentId, { seat: UPGRADE_OFFER.seat, lp, miles: cash ? 0 : UPGRADE_OFFER.miles });
    track('Concierge_Accept', { offerId: offer.id, payWith: offer.payWith });
    setBusy(true);
    const after = { ...ctxRef.current, loyaltyPoints: ctxRef.current.loyaltyPoints + lp };
    setConversation((c) => c.map((t) => ({ ...t, chips: [] })));
    await play(cash ? await sendAction('upgrade', after) : {
      steps: [], text: `Done. You’re in seat ${UPGRADE_OFFER.seat} in First, paid with ${fmt(UPGRADE_OFFER.miles)} miles.`, offers: [],
      chips: [{ label: 'How do I hit Platinum on this trip?', intent: 'platinum' }], directives: { highlight: 'ORD-DFW' },
    });
    setBusy(false);
  };

  const acceptHotel = async (offer) => {
    m.bookHotel(offer.stay, offer.lp);
    track('Concierge_Accept', { offerId: offer.id });
    setBusy(true);
    const after = { ...ctxRef.current, loyaltyPoints: ctxRef.current.loyaltyPoints + offer.lp };
    setConversation((c) => c.map((t) => ({ ...t, chips: [] })));
    await play(await sendAction('hotel', after));
    setBusy(false);
  };

  const upgraded = m.segments.some((s) => s.upgraded);

  const renderOffer = (o) => {
    switch (o.kind) {
      case 'upgrade': return <UpgradePass key={o.id} offer={o} onAccept={acceptUpgrade} accepted={upgraded} />;
      case 'hotel': return <HotelOffer key={o.id} offer={o} onAccept={acceptHotel} accepted={m.hotelBooked === o.stay.id} />;
      case 'card': return <CardOffer key={o.id} offer={o} onSelect={() => track('Concierge_Card_Click', { offerId: o.id })} />;
      case 'benefits': return <BenefitsTable key={o.id} offer={o} />;
      default: return null;
    }
  };

  return (
    <aside
      className={`cg-panel ${panelOpen ? 'is-open' : ''}`}
      aria-label="AAdvantage Concierge"
      aria-hidden={!panelOpen}
      inert={panelOpen ? undefined : ''}
    >
      <header className="cg-head">
        <div className="flex items-center gap-3 px-5 py-4">
          <img src="/irop/aa-logo.png" alt="" className="w-9 h-9 rounded-full bg-white p-1" />
          <div className="min-w-0 flex-1 leading-tight">
            <h2 className="text-[1.15rem] font-semibold">AAdvantage® Concierge</h2>
            <p className="text-[0.85rem] text-white/70">{m.member.firstName} · Trip {'KXPQ7M'}</p>
          </div>
          <button type="button" onClick={() => setPanelOpen(false)} className="w-9 h-9 rounded-full flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10" aria-label="Close concierge">
            <Close className="w-5 h-5" />
          </button>
        </div>
        <span className="cg-livery" />
      </header>

      <div ref={bodyRef} className="cg-body px-5 py-5 space-y-5" aria-live="polite">
        {conversation.length === 0 && (
          <div className="cg-enter">
            <p className="cg-reply">Hi {m.member.firstName}. I can see your Dec 4 trip to Austin and your AAdvantage® account.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {['How do I hit Platinum on this trip?', 'Show Austin hotels', 'Keep Platinum next year'].map((c) => (
                <button key={c} type="button" className="cg-chip" onClick={() => ask(c)}>{c}</button>
              ))}
            </div>
          </div>
        )}

        {conversation.map((t) =>
          t.role === 'you' ? (
            <div key={t.id} className="flex cg-enter"><p className="cg-you">{t.text}</p></div>
          ) : (
            <div key={t.id} className="cg-enter">
              {t.steps?.length > 0 && (
                <ul className="cg-steps mb-3">
                  {t.steps.slice(0, Math.min(t.stepsDone + 1, t.steps.length)).map((s, i) => (
                    <li key={s}>{i < t.stepsDone ? <StepTick /> : <span className="cg-spin" />}{s}</li>
                  ))}
                </ul>
              )}
              {t.done && (
                <>
                  {t.directives?.celebrate && <StatusMoment lp={m.loyaltyPoints} />}
                  <p className="cg-reply">{t.text}</p>
                  {t.offers?.length > 0 && <div className="mt-4 space-y-4">{t.offers.map(renderOffer)}</div>}
                  {t.chips?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {t.chips.map((c) => (
                        <button key={c.label} type="button" className="cg-chip" disabled={busy} onClick={() => ask(c.label, c.intent)}>{c.label}</button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )
        )}
      </div>

      <form className="cg-composer px-4 py-3" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
        <div className="flex items-center gap-2 border border-[color:var(--aa-line)] rounded-[4px] pl-3 pr-1 focus-within:border-[color:var(--aa-link)]">
          <label htmlFor="cg-input" className="sr-only">Ask about your trip or AAdvantage account</label>
          <input
            id="cg-input"
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask about your trip or account"
            autoComplete="off"
            className="flex-1 min-w-0 py-2.5 outline-none bg-transparent text-[color:var(--aa-ink)] placeholder-[#8794a0]"
          />
          <button type="submit" disabled={!draft.trim() || busy} className="w-9 h-9 flex items-center justify-center rounded text-[color:var(--aa-link)] disabled:text-[#b8c1ca]" aria-label="Send">
            <Send className="w-5 h-5" />
          </button>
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
  <div className="cg-enter mb-4 rounded-[8px] overflow-hidden border border-[color:var(--aa-line)] bg-white">
    <div className="h-1.5" style={{ background: 'linear-gradient(90deg,#9aa6b1,#dfe4e9,#9aa6b1)' }} />
    <div className="flex items-center gap-3 p-4">
      <Flightsymbol className="w-11 h-11" tone="#7d8a96" />
      <div>
        <p className="text-[0.85rem] text-[color:var(--aa-muted)]">Projected status after Dec 4</p>
        <p className="text-[1.2rem] font-semibold text-[color:var(--aa-ink)]">AAdvantage Platinum®</p>
        <p className="text-[0.85rem] text-[color:var(--aa-muted)] tabular-nums">{fmt(lp)} of 75,000 Loyalty Points <Check className="w-4 h-4 inline text-[#1c6b33] -mt-0.5" /></p>
      </div>
    </div>
  </div>
);

export default ConciergePanel;
