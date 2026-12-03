import React, { useEffect, useRef, useState } from 'react';
import { useMember } from '../../context/MemberContext';
import { sendMessage, conciergeMode } from './agent/client';
import { UPGRADE_OFFER, HOTEL_NIGHTS, fmt } from './data';
import { Seat, Bed, Check, Chevron, Sparkle } from './icons';

export const PLATINUM_PROMPT = 'How do I hit Platinum on this trip?';
const ADD_PROMPT = 'What else can I add to this trip?';
const PLATINUM_LP = 75000;

// Lookup stages, written the way aa.com words its own loading states. Durations vary so it
// reads like real availability calls, not a scripted animation.
const STAGES = [
  { text: 'Checking your Loyalty Points', ms: 900 },
  { text: 'Checking First availability on AA 2307', ms: 1500 },
  { text: 'Checking hotels near your Austin arrival', ms: 1100 },
];
const HOTEL_STAGES = [STAGES[0], STAGES[2]];
const CONFIRM_MS = 2300;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Embedded on the trip card: the member asks one question and the answer opens in place.
const StatusPlanner = () => {
  const m = useMember();
  const { loyaltyPoints, segments, hotelBooked, setPageFocus, upgradeSegment, bookHotel, openConcierge, setConversation } = m;
  const [phase, setPhase] = useState('idle'); // idle | loading | options | review | confirming | done
  const [stage, setStage] = useState(0);
  const [result, setResult] = useState(null);
  const [choice, setChoice] = useState(null); // { kind: 'upgrade'|'hotel', payWith }
  const [error, setError] = useState(null);
  const regionRef = useRef(null);
  const mounted = useRef(true);
  useEffect(() => () => { mounted.current = false; }, []);

  const upgraded = segments.some((s) => s.upgraded);
  const gap = Math.max(0, PLATINUM_LP - loyaltyPoints);
  // Once the member is on track, the planner keeps going: it offers what still earns on this trip.
  const onTrack = upgraded || gap === 0;
  const prompt = onTrack ? ADD_PROMPT : PLATINUM_PROMPT;
  const stages = onTrack ? HOTEL_STAGES : STAGES;

  const start = async () => {
    if (onTrack && hotelBooked) { openConcierge(); return; }
    setPhase('loading');
    setError(null);
    setStage(0);
    const call = sendMessage(prompt, m, onTrack ? 'hotel' : 'platinum');
    try {
      for (let i = 0; i < stages.length; i += 1) {
        if (!mounted.current) return;
        setStage(i);
        await wait(stages[i].ms); // eslint-disable-line no-await-in-loop
      }
      const res = await call;
      if (!mounted.current) return;
      setResult(res);
      setPhase('options');
      setPageFocus((f) => ({ ...f, ...res.directives, paths: false }));
      setConversation((c) => [...c,
        { id: `u-${Date.now()}`, role: 'you', text: prompt },
        { id: `a-${Date.now()}`, role: 'agent', steps: [], text: res.text, offers: [], chips: [], done: true },
      ]);
    } catch {
      if (!mounted.current) return;
      setError('We couldn’t check upgrade availability right now. Try again in a few minutes.');
      setPhase('idle');
    }
  };

  const upgradeOffer = result?.offers.find((o) => o.kind === 'upgrade');
  const hotelOffer = result?.offers.find((o) => o.kind === 'hotel');

  const select = (kind, payWith = 'cash') => {
    setChoice({ kind, payWith });
    setPhase('review');
    setPageFocus((f) => ({
      ...f,
      projection: kind === 'upgrade' ? { upgrade: payWith === 'cash' ? UPGRADE_OFFER.lp : 0 } : { hotel: hotelOffer.lp },
      highlight: kind === 'upgrade' ? UPGRADE_OFFER.segmentId : f.highlight,
    }));
  };

  const confirm = async () => {
    setPhase('confirming');
    await wait(CONFIRM_MS);
    if (!mounted.current) return;
    if (choice.kind === 'upgrade') {
      const cash = choice.payWith === 'cash';
      upgradeSegment(UPGRADE_OFFER.segmentId, { seat: UPGRADE_OFFER.seat, lp: cash ? UPGRADE_OFFER.lp : 0, miles: cash ? 0 : UPGRADE_OFFER.miles });
    } else {
      bookHotel(hotelOffer.stay, hotelOffer.lp);
    }
    setPageFocus({ projection: null, highlight: 'status', paths: false });
    setPhase('done');
  };

  useEffect(() => {
    if (phase !== 'idle' && phase !== 'loading') regionRef.current?.focus({ preventScroll: true });
  }, [phase]);

  // Collapsed row. Once the member is already on track, it says so instead of asking.
  if (phase === 'idle') {
    return (
      <div className="border-t border-[color:var(--aa-line)] px-7 py-4">
        {onTrack ? (
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
            <p className="flex items-center gap-2 text-[1.05rem] text-[color:var(--aa-ink)]">
              <Check className="w-5 h-5 text-[#1c6b33]" />
              You’ll reach AAdvantage Platinum® after this trip posts
            </p>
            <button type="button" className="aa-expander" onClick={start} aria-expanded="false" aria-controls="sp-region">
              <Sparkle className="w-5 h-5" />
              {hotelBooked ? 'Ask about this trip' : ADD_PROMPT}
              <Chevron className={`w-5 h-5 ${hotelBooked ? '' : 'rotate-90'}`} />
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2">
            <button type="button" className="aa-expander" onClick={start} aria-expanded="false" aria-controls="sp-region">
              <Sparkle className="w-5 h-5" />
              {PLATINUM_PROMPT}
              <Chevron className="w-5 h-5 rotate-90" />
            </button>
            <span className="text-[0.95rem] text-[color:var(--aa-muted)]">{fmt(gap)} Loyalty Points to Platinum</span>
          </div>
        )}
        {error && <p role="alert" className="mt-2 text-[0.95rem] text-[color:var(--aa-red)]">{error}</p>}
      </div>
    );
  }

  return (
    <section id="sp-region" ref={regionRef} tabIndex={-1} aria-labelledby="sp-h" className="sp border-t border-[color:var(--aa-line)] outline-none">
      <div className="sp-head px-7 pt-5 pb-4 flex items-start justify-between gap-4">
        <div>
          <h4 id="sp-h" className="text-[1.3rem] font-semibold text-[color:var(--aa-ink)]">
            {phase === 'done' ? 'You’re on your way to Platinum' : onTrack ? 'Add to your Austin trip' : 'Reach Platinum on this trip'}
          </h4>
          {phase !== 'done' && (
            <p className="text-[1rem]">
              {onTrack
                ? 'You’re on track for Platinum. Hotels still earn 10 Loyalty Points per $1 toward Platinum Pro.'
                : `You need ${fmt(gap)} more Loyalty Points by ${m.member.qualificationEnds}.`}
            </p>
          )}
        </div>
        {phase !== 'confirming' && (
          <button type="button" className="aa-link text-[1rem] font-semibold whitespace-nowrap" onClick={() => { setPhase('idle'); setPageFocus({ projection: null, highlight: null, paths: false }); }}>
            {phase === 'done' ? 'Done' : 'Close'}
          </button>
        )}
      </div>

      <div aria-live="polite">
        {phase === 'loading' && <Loading stage={stage} stages={stages} />}

        {phase === 'options' && (
          <div className="px-7 pb-6">
            <ul className="sp-options">
              {upgradeOffer && <UpgradeRow offer={upgradeOffer} gap={gap} onSelect={(payWith) => select('upgrade', payWith)} />}
              {hotelOffer && <HotelRow offer={hotelOffer} gap={gap} booked={hotelBooked === hotelOffer.stay.id} onSelect={() => select('hotel')} />}
            </ul>
            <p className="mt-3 text-[0.9rem] text-[color:var(--aa-muted)]">
              Loyalty Points post after you fly or check out. Upgrades paid with miles don’t earn Loyalty Points.
            </p>
          </div>
        )}

        {(phase === 'review' || phase === 'confirming') && (
          <Review
            choice={choice}
            upgradeOffer={upgradeOffer}
            hotelOffer={hotelOffer}
            loyaltyPoints={loyaltyPoints}
            busy={phase === 'confirming'}
            onBack={() => setPhase('options')}
            onConfirm={confirm}
          />
        )}

        {phase === 'done' && <Done choice={choice} hotelOffer={hotelOffer} loyaltyPoints={loyaltyPoints} />}
      </div>

      <div className="sp-foot px-7 py-3 flex flex-wrap items-center justify-between gap-2 text-[0.9rem]">
        <button type="button" className="aa-link font-semibold" onClick={() => openConcierge()}>Ask the AAdvantage® Concierge a question</button>
        <span className="text-[color:var(--aa-muted)]">Powered by Agentforce{conciergeMode() === 'agentforce' ? '' : ' (demo)'}</span>
      </div>
    </section>
  );
};

const Loading = ({ stage, stages }) => (
  <div className="px-7 pb-7" role="status">
    <div className="sp-bar" aria-hidden="true"><span style={{ width: `${((stage + 1) / stages.length) * 100}%` }} /></div>
    <p className="mt-3 text-[1rem] text-[color:var(--aa-ink)]">{stages[stage].text}…</p>
    <ul className="sp-options mt-4" aria-hidden="true">
      {[0, 1].map((i) => (
        <li key={i} className="sp-row sp-skel">
          <span className="w-10 h-10 rounded-full" />
          <span className="flex-1 space-y-2"><i className="w-2/3" /><i className="w-1/3" /></span>
          <span className="w-28 h-10 rounded" />
        </li>
      ))}
    </ul>
  </div>
);

const LpBadge = ({ lp, closes }) => (
  <p className="text-[1rem]">
    <span className="font-bold text-[color:var(--aa-red)] tabular-nums">+{fmt(lp)}</span> Loyalty Points
    {closes && <span className="sp-closes whitespace-nowrap">Gets you to Platinum</span>}
  </p>
);

const UpgradeRow = ({ offer, gap, onSelect }) => {
  const [payWith, setPayWith] = useState('cash');
  const cash = payWith === 'cash';
  return (
    <li className="sp-row">
      <span className="sp-icon"><Seat className="w-6 h-6" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[1.1rem] font-semibold text-[color:var(--aa-ink)]">Upgrade to First, ORD to DFW</p>
        <p className="text-[0.95rem] text-[color:var(--aa-muted)]">
          {offer.segment.flight}, 7:05 AM. Seat {offer.seat}, {offer.seatsLeft} seats left at this price
        </p>
        <div className="mt-2">{cash ? <LpBadge lp={offer.lp} closes={offer.lp >= gap} /> : <p className="text-[1rem] text-[color:var(--aa-muted)]">No Loyalty Points when paid with miles</p>}</div>
      </div>
      <div className="sp-price">
        <div className="cg-toggle" role="group" aria-label="Pay with">
          <button type="button" aria-pressed={cash} onClick={() => setPayWith('cash')}>${offer.price}</button>
          <button type="button" aria-pressed={!cash} onClick={() => setPayWith('miles')}>{fmt(offer.miles)} mi</button>
        </div>
        <button type="button" className="aa-btn-solid !text-[1rem] !py-2 !px-5 mt-2" onClick={() => onSelect(payWith)}>Select</button>
      </div>
    </li>
  );
};

const HotelRow = ({ offer, gap, booked, onSelect }) => (
  <li className="sp-row">
    <img src={offer.stay.image} alt="" className="sp-thumb" />
    <div className="min-w-0 flex-1">
      <p className="text-[1.1rem] font-semibold text-[color:var(--aa-ink)]">{offer.stay.name}, {offer.nights} nights</p>
      <p className="text-[0.95rem] text-[color:var(--aa-muted)]">
        {offer.stay.area}, {offer.dates}{offer.fromSignal ? '. You saved this hotel' : ''}
      </p>
      <div className="mt-2"><LpBadge lp={offer.lp} closes={gap > 0 && offer.lp >= gap} /></div>
    </div>
    <div className="sp-price">
      <p className="text-[1.25rem] font-semibold text-[color:var(--aa-ink)] tabular-nums">${fmt(offer.total)}</p>
      <p className="text-[0.85rem] text-[color:var(--aa-muted)]">total, AAdvantage Hotels℠</p>
      {booked
        ? <p className="mt-2 font-semibold text-[#1c6b33] flex items-center gap-1"><Check className="w-4 h-4" />Booked</p>
        : <button type="button" className="aa-btn-outline !text-[1rem] !py-2 !px-5 mt-2" onClick={onSelect}>Select</button>}
    </div>
  </li>
);

const Review = ({ choice, upgradeOffer, hotelOffer, loyaltyPoints, busy, onBack, onConfirm }) => {
  const up = choice.kind === 'upgrade';
  const cash = choice.payWith === 'cash';
  const lp = up ? (cash ? UPGRADE_OFFER.lp : 0) : hotelOffer.lp;
  const rows = up
    ? [
      ['Flight', `${upgradeOffer.segment.flight}, ORD to DFW, Fri, Dec 4`],
      ['Cabin', `First, seat ${upgradeOffer.seat} (was Main Cabin ${upgradeOffer.segment.seat})`],
      ['Total', cash ? `$${upgradeOffer.price}.00, Visa ending 4417` : `${fmt(upgradeOffer.miles)} miles`],
    ]
    : [
      ['Hotel', `${hotelOffer.stay.name}, ${hotelOffer.stay.area}`],
      ['Dates', `${hotelOffer.dates}, ${HOTEL_NIGHTS} nights`],
      ['Total', `$${fmt(hotelOffer.total)}.00, Visa ending 4417`],
    ];
  return (
    <div className="px-7 pb-6">
      <div className="sp-review">
        <h5 className="font-semibold text-[1.1rem] text-[color:var(--aa-ink)] flex items-center gap-2">
          {up ? <Seat className="w-5 h-5" /> : <Bed className="w-5 h-5" />}
          Review your {up ? 'upgrade' : 'hotel'}
        </h5>
        <dl className="mt-3 grid grid-cols-[6rem_minmax(0,1fr)] gap-y-2 text-[1rem]">
          {rows.map(([k, v]) => (
            <React.Fragment key={k}><dt className="text-[color:var(--aa-muted)]">{k}</dt><dd className="text-[color:var(--aa-ink)]">{v}</dd></React.Fragment>
          ))}
          <dt className="text-[color:var(--aa-muted)]">Earns</dt>
          <dd className="text-[color:var(--aa-ink)]">
            {fmt(lp)} Loyalty Points, {fmt(loyaltyPoints + lp)} total after this trip
          </dd>
        </dl>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button type="button" className="aa-btn-solid !text-[1rem] !py-2.5 !px-6 min-w-[12rem] justify-center" onClick={onConfirm} disabled={busy}>
            {busy ? <><span className="sp-spin" aria-hidden="true" />Confirming</> : up ? `Confirm upgrade` : 'Book hotel'}
          </button>
          {!busy && <button type="button" className="aa-link font-semibold" onClick={onBack}>Back to options</button>}
        </div>
        {busy && <p className="mt-3 text-[0.95rem] text-[color:var(--aa-muted)]" role="status">Please don’t refresh the page. This can take a few seconds.</p>}
      </div>
    </div>
  );
};

const Done = ({ choice, hotelOffer, loyaltyPoints }) => {
  const up = choice.kind === 'upgrade';
  const cash = choice.payWith === 'cash';
  const reached = loyaltyPoints >= PLATINUM_LP;
  return (
    <div className="px-7 pb-6">
      <div className="sp-done">
        <span className="sp-done-mark"><Check className="w-5 h-5" /></span>
        <div>
          <p className="text-[1.1rem] font-semibold text-[color:var(--aa-ink)]">
            {up ? `You’re confirmed in First, seat ${UPGRADE_OFFER.seat}` : `${hotelOffer.stay.name} is booked`}
          </p>
          <p className="text-[1rem]">
            {up ? 'AA 2307, ORD to DFW. ' : `${hotelOffer.dates}. `}
            We sent a receipt to m•••••@gmail.com.
          </p>
        </div>
      </div>
      <div className="sp-status mt-4">
        <span className="sp-status-band" aria-hidden="true" />
        <div className="px-5 py-4">
          <p className="text-[0.95rem] text-[color:var(--aa-muted)]">Projected status</p>
          <p className="text-[1.25rem] font-semibold text-[color:var(--aa-ink)]">
            {reached ? 'AAdvantage Platinum®' : 'AAdvantage Gold®'}
          </p>
          <p className="text-[1rem] tabular-nums">
            {fmt(loyaltyPoints)} of {fmt(PLATINUM_LP)} Loyalty Points{reached ? ', once your trip posts' : ''}
            {up && !cash ? '. Paid with miles, so no Loyalty Points for this upgrade.' : ''}
          </p>
        </div>
      </div>
    </div>
  );
};

export default StatusPlanner;
