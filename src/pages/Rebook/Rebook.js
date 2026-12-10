import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

// Deep-link target for the RCS "Review your options" button: /rebook?trip=KXPQ7M&option=NONSTOP.
// Phone-sized, no site chrome. Confirm sends the "You're on…" card back into the RCS thread.

const BLUE = '#0078D2';
const NAVY = '#36495A';

export default function Rebook() {
  const [params] = useSearchParams();
  const [trip, setTrip] = useState(null);
  const [selected, setSelected] = useState(null);
  const [state, setState] = useState('idle'); // idle | sending | done | error
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const option = params.get('option') || '';
    fetch(`/api/rebook/trip?option=${encodeURIComponent(option)}`)
      .then((r) => r.json())
      .then((t) => { setTrip(t); setSelected(t.proposedOptionId); })
      .catch(() => setError('Could not load your trip.'));
  }, [params]);

  const confirm = async () => {
    setState('sending');
    try {
      const res = await fetch('/api/rebook/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ trip: trip.recordLocator, optionId: selected }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setResult(data);
      setState('done');
    } catch (e) {
      setError(e.message);
      setState('error');
    }
  };

  if (!trip) {
    return <Shell><p className="p-6 text-sm text-slate-500">{error || 'Loading your trip…'}</p></Shell>;
  }

  if (state === 'done') {
    const opt = trip.options.find((o) => o.id === result.optionId);
    return (
      <Shell>
        <div className="p-6 text-center">
          <div className="mx-auto w-14 h-14 rounded-full flex items-center justify-center text-white text-2xl" style={{ background: '#1F8A3B' }}>✓</div>
          <h1 className="mt-4 text-xl font-semibold" style={{ color: NAVY }}>You're on {opt.legs[opt.legs.length - 1].flight}</h1>
          <p className="mt-1 text-sm text-slate-600">Arriving Austin {opt.arrive} · Seat {opt.seat}</p>
          <div className="mt-5 text-left bg-slate-50 rounded-lg p-4 text-sm space-y-1">
            <Row k="Fare difference" v="$0.00" />
            <Row k="Waiver" v={trip.waiver.id} />
            {result.seatRefund > 0 && <Row k="Seat refund" v={`$${result.seatRefund.toFixed(2)} to your card`} />}
            <Row k="Checked bag" v="Moves with you" />
          </div>
          <p className="mt-5 text-sm text-slate-600">{result.messageSent ? "We've sent the details to Messages." : 'Your boarding pass is updated.'}</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="px-5 pt-5 pb-3" style={{ background: NAVY }}>
        <p className="text-xs uppercase tracking-wide text-slate-300">Trip {trip.recordLocator} · {trip.passenger.firstName} {trip.passenger.lastName}</p>
        <h1 className="text-xl font-semibold text-white mt-1">Choose your new flight</h1>
        <p className="text-sm text-slate-200 mt-1">{trip.disruption.summary}</p>
      </div>

      <div className="mx-4 -mt-0 mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm">
        <p className="font-medium text-emerald-900">Travel waiver {trip.waiver.id} applies</p>
        <p className="text-emerald-800 mt-0.5">No change fee or fare difference. {trip.waiver.event}.</p>
      </div>

      <div className="p-4 space-y-3">
        {trip.options.map((o) => {
          const on = o.id === selected;
          return (
            <button key={o.id} type="button" onClick={() => setSelected(o.id)}
              className="w-full text-left rounded-lg border-2 p-4 bg-white transition"
              style={{ borderColor: on ? BLUE : '#E2E8F0' }}>
              <div className="flex justify-between items-baseline">
                <span className="font-semibold" style={{ color: NAVY }}>
                  {o.title}{o.id === trip.proposedOptionId && <span className="ml-2 text-xs font-medium px-1.5 py-0.5 rounded text-white" style={{ background: BLUE }}>Suggested</span>}
                </span>
                <span className="text-sm text-slate-600">Arrive {o.arrive}</span>
              </div>
              <div className="mt-2 space-y-1">
                {o.legs.map((l) => (
                  <p key={l.flight} className="text-sm text-slate-700">
                    <span className="font-medium">{l.flight}</span> {l.from} {l.depart} → {l.to} {l.arrive} <span className="text-slate-500">· Gate {l.gate}</span>
                  </p>
                ))}
              </div>
              <p className="mt-2 text-sm text-slate-700">Seat {o.seat} · {o.cabin}</p>
              <p className={`mt-1 text-xs ${o.seatRefund ? 'text-amber-700' : 'text-emerald-700'}`}>{o.seatOutcome}</p>
              <p className="mt-1 text-xs text-slate-500">Fare difference $0.00</p>
            </button>
          );
        })}
      </div>

      <div className="sticky bottom-0 bg-white border-t border-slate-200 p-4">
        {state === 'error' && <p className="text-xs text-red-700 mb-2">{error}</p>}
        <button type="button" onClick={confirm} disabled={state === 'sending'}
          className="w-full rounded-lg py-3 text-white font-semibold disabled:opacity-60" style={{ background: BLUE }}>
          {state === 'sending' ? 'Confirming…' : 'Confirm change'}
        </button>
      </div>
    </Shell>
  );
}

function Shell({ children }) {
  return (
    <div className="min-h-screen bg-slate-100 flex justify-center">
      <div className="w-full max-w-md bg-white min-h-screen flex flex-col">
        <div className="flex items-center gap-2 px-5 py-3 border-b border-slate-200">
          <span className="font-semibold tracking-tight" style={{ color: NAVY }}>American Airlines</span>
        </div>
        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}

function Row({ k, v }) {
  return <div className="flex justify-between"><span className="text-slate-500">{k}</span><span className="text-slate-800">{v}</span></div>;
}
