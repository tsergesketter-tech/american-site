import React, { useEffect, useRef, useState } from 'react';
import { useMember } from '../../../context/MemberContext';
import { useChat } from './ChatProvider';
import { UpgradePass, HotelOffer, CardOffer, BenefitsTable, EmailSent } from './OfferCards';
import { ValueCard, PathsCard, CheckoutCard, ReceiptCard } from './JourneyCards';
import { fmt } from '../data';
import { Check, Flightsymbol, Send, Sparkle } from '../icons';

const presenter = () => new URLSearchParams(window.location.search).has('presenter');

// Plain-text replies with paragraph breaks and **bold**, nothing more.
export const Rich = ({ text }) => text.split(/\n\n+/).map((para, i) => (
  <p key={i} className="cg-p">
    {para.split(/(\*\*[^*]+\*\*)/).map((part, j) => (part.startsWith('**')
      ? <strong key={j} className="font-semibold text-[color:var(--aa-ink)]">{part.slice(2, -2)}</strong>
      : <React.Fragment key={j}>{part}</React.Fragment>))}
  </p>
));

export const Avatar = ({ lg }) => <span className={`cg-avatar ${lg ? 'is-lg' : ''}`} aria-hidden="true"><Sparkle className={lg ? 'w-5 h-5' : 'w-4 h-4'} /></span>;

// "Why am I seeing this": what the agent knew. Presenter mode adds where each signal came from.
const Why = ({ items }) => {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" className="aa-link text-[0.85rem] font-semibold" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? 'Hide' : 'Why I’m suggesting this'}
      </button>
      {open && (
        <ul className="mt-1.5 space-y-1 text-[0.85rem] text-[color:var(--aa-muted)]">
          {items.map((w) => (
            <li key={w.label} className="flex gap-2">
              <Check className="w-3.5 h-3.5 mt-1 shrink-0 text-[color:var(--aa-link)]" />
              <span>{w.label}{presenter() && <span className={`cg-src ${w.channel === 'Offline' ? 'is-off' : ''}`}>{w.channel}: {w.source}</span>}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const StatusMoment = ({ lp }) => (
  <div className="cg-card">
    <div className="cg-plat">
      <Flightsymbol className="w-10 h-10" tone="#c9d1d8" />
      <div>
        <p className="text-[0.8rem] opacity-80">Projected status after Dec 18</p>
        <p className="text-[1.15rem] font-semibold">AAdvantage Platinum®</p>
        <p className="text-[0.82rem] opacity-80 tabular-nums">{fmt(lp)} of 75,000 Loyalty Points</p>
      </div>
    </div>
  </div>
);

// The conversation itself. `variant` is "panel" (side drawer) or "inline" (trip card).
const ChatThread = ({ variant = 'panel', active = true }) => {
  const m = useMember();
  const chat = useChat();
  const { conversation } = m;
  const [draft, setDraft] = useState('');
  const bodyRef = useRef(null);

  useEffect(() => { if (active) chat.ensureOpener(); }, [active, conversation.length]); // eslint-disable-line

  useEffect(() => {
    const el = bodyRef.current;
    if (el && active) el.scrollTop = el.scrollHeight;
  }, [conversation, chat.typing, active]);

  const upgraded = m.segments.some((s) => s.upgraded);

  const renderOffer = (o, turn) => {
    switch (o.kind) {
      case 'value': return <ValueCard key={o.id} />;
      case 'paths': return <PathsCard key={o.id} offer={o} chosen={turn.chosen} disabled={chat.busy || Boolean(turn.chosen)} onChoose={(opt) => chat.choose(turn.id, opt)} />;
      case 'checkout': return turn.checkout === 'cancelled'
        ? <p key={o.id} className="text-[0.88rem] text-[color:var(--aa-muted)]">Checkout closed.</p>
        : <CheckoutCard key={o.id} offer={o} state={turn.checkout} loyaltyPoints={m.loyaltyPoints} onPay={(items) => chat.pay(turn, items)} onCancel={() => chat.cancelCheckout(turn)} />;
      case 'receipt': return <ReceiptCard key={o.id} offer={o} />;
      case 'upgrade': return <UpgradePass key={o.id} offer={o} onAccept={chat.acceptUpgrade} accepted={upgraded} />;
      case 'hotel': return <HotelOffer key={o.id} offer={o} onAccept={chat.acceptHotel} accepted={m.hotelBooked === o.stay.id} />;
      case 'card': return (
        <CardOffer
          key={o.id} offer={o} email={m.member.email} busy={chat.busy} emailed={m.inbox?.requested}
          onEmail={() => chat.ask('Email me this offer', 'email')}
          onSelect={() => chat.track('Concierge_Card_Click', { offerId: o.id, cta: 'apply' })}
        />
      );
      case 'benefits': return <BenefitsTable key={o.id} offer={o} />;
      case 'emailSent': return <EmailSent key={o.id} offer={o} />;
      default: return null;
    }
  };

  const last = conversation[conversation.length - 1];
  const suggestions = !chat.typing && !chat.busy && last?.role === 'agent' ? last.chips || [] : [];

  const submit = (e) => {
    e.preventDefault();
    const q = draft;
    setDraft('');
    chat.ask(q);
  };

  return (
    <>
      <div ref={bodyRef} className={`cg-body cg-chat is-${variant}`} aria-live="polite">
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
              {t.why && <Why items={t.why} />}
            </div>
          </div>
        )))}

        {chat.typing && (
          <div className="cg-msg cg-enter" role="status">
            <Avatar />
            <div className="cg-bubble cg-typing">
              {chat.typing.thinking || !chat.typing.steps.length ? (
                <span className="cg-think"><span className="cg-dots" aria-hidden="true"><i /><i /><i /></span>Thinking…</span>
              ) : (
                <ul className="cg-work">
                  {chat.typing.steps.slice(0, chat.typing.done + 1).map((s, i) => (
                    <li key={s} className={i < chat.typing.done ? 'is-done' : ''}>
                      {i < chat.typing.done ? <Check className="w-3.5 h-3.5" /> : <span className="cg-spin" />}{s}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {suggestions.length > 0 && (
          <div className="cg-suggest cg-enter" aria-label="Suggested replies">
            {suggestions.map((c) => (
              <button key={c.label} type="button" className="cg-chip" onClick={() => chat.ask(c.label, c.intent)}>{c.label}</button>
            ))}
          </div>
        )}
      </div>

      <form className={`cg-composer is-${variant}`} onSubmit={submit}>
        <div className="cg-compose">
          <label htmlFor={`cg-input-${variant}`} className="sr-only">Message the concierge</label>
          <input id={`cg-input-${variant}`} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Message the concierge" autoComplete="off" />
          <button type="submit" disabled={!draft.trim() || chat.busy} aria-label="Send"><Send className="w-5 h-5" /></button>
        </div>
      </form>
    </>
  );
};

export default ChatThread;
