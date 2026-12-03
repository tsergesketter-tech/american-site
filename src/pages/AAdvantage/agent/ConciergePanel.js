import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useMember } from '../../../context/MemberContext';
import { sendMessage, sendAction, conciergeMode } from './client';
import { UpgradePass, HotelOffer, CardOffer, BenefitsTable } from './OfferCards';
import { UPGRADE_OFFER, fmt } from '../data';
import { Close, Check, Chevron, Flightsymbol } from '../icons';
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
        <div className="flex items-start gap-3 px-6 pt-5 pb-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-[1.35rem] font-semibold text-[color:var(--aa-ink)] leading-tight">AAdvantage® Concierge</h2>
            <p className="text-[0.95rem] text-[color:var(--aa-muted)]">Chicago to Austin, Dec 4. Record locator KXPQ7M</p>
          </div>
          <button type="button" onClick={() => setPanelOpen(false)} className="w-9 h-9 -mr-2 flex items-center justify-center text-[color:var(--aa-link)] hover:bg-[#eef6fc] rounded" aria-label="Close concierge">
            <Close className="w-6 h-6" />
          </button>
        </div>
      </header>

      <div ref={bodyRef} className="cg-body" aria-live="polite">
        {conversation.length === 0 && (
          <section className="cg-turn cg-enter">
            <p className="cg-reply">Get help with your trip, your status and your offers.</p>
            <Related items={['How do I hit Platinum on this trip?', 'Show Austin hotels', 'Keep Platinum next year'].map((label) => ({ label }))} onPick={(c) => ask(c.label)} />
          </section>
        )}

        {groupTurns(conversation).map(({ q, a }) => (
          <section key={(q || a).id} className="cg-turn cg-enter">
            {q && <h3 className="cg-q">{q.text}</h3>}
            {a && (
              <>
                {a.steps?.length > 0 && !a.done && (
                  <ul className="cg-steps">
                    {a.steps.slice(0, Math.min(a.stepsDone + 1, a.steps.length)).map((st, i) => (
                      <li key={st}>{i < a.stepsDone ? <StepTick /> : <span className="cg-spin" />}{st}</li>
                    ))}
                  </ul>
                )}
                {a.done && (
                  <>
                    {a.directives?.celebrate && <StatusMoment lp={m.loyaltyPoints} />}
                    <p className="cg-reply">{a.text}</p>
                    {a.steps?.length > 0 && (
                      <p className="cg-checked"><StepTick />Checked {a.steps.length === 1 ? a.steps[0].replace(/^Checked /, '').toLowerCase() : 'your trip, status and prices'}</p>
                    )}
                    {a.offers?.length > 0 && <div className="mt-4 space-y-4">{a.offers.map(renderOffer)}</div>}
                    {a.chips?.length > 0 && <Related items={a.chips} disabled={busy} onPick={(c) => ask(c.label, c.intent)} />}
                  </>
                )}
              </>
            )}
            {q && !a && <ul className="cg-steps"><li><span className="cg-spin" />One moment</li></ul>}
          </section>
        ))}
      </div>

      <form className="cg-composer px-6 pt-4 pb-3" onSubmit={(e) => { e.preventDefault(); ask(draft); }}>
        <label htmlFor="cg-input" className="block text-[0.95rem] font-semibold text-[color:var(--aa-ink)] mb-1.5">Ask another question</label>
        <div className="flex items-stretch gap-2">
          <input
            id="cg-input"
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="For example, can I use miles instead?"
            autoComplete="off"
            className="cg-input flex-1 min-w-0"
          />
          <button type="submit" disabled={!draft.trim() || busy} className="aa-btn-solid !px-5 !py-0 !text-[1rem]">Ask</button>
        </div>
        <div className="mt-3 flex items-center justify-between text-[0.8rem] text-[color:var(--aa-muted)]">
          <span>Powered by Agentforce{conciergeMode() === 'agentforce' ? '' : ' (demo mode)'}</span>
          <button type="button" className="hover:underline" onClick={() => { setPanelOpen(false); m.reset(); }}>Reset demo</button>
        </div>
      </form>
    </aside>
  );
};

// Pairs each question with the answer that follows it so the drawer reads as Q&A sections.
const groupTurns = (conv) => {
  const out = [];
  conv.forEach((t) => {
    if (t.role === 'you') out.push({ q: t, a: null });
    else if (out.length && !out[out.length - 1].a) out[out.length - 1].a = t;
    else out.push({ q: null, a: t });
  });
  return out;
};

// Follow-ups as an aa.com-style related-links list.
const Related = ({ items, onPick, disabled }) => (
  <ul className="cg-related">
    {items.map((c) => (
      <li key={c.label}>
        <button type="button" disabled={disabled} onClick={() => onPick(c)}>
          {c.label}<Chevron className="w-5 h-5 flex-shrink-0" />
        </button>
      </li>
    ))}
  </ul>
);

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
