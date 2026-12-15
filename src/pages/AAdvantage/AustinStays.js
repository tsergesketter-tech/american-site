import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useMember } from '../../context/MemberContext';
import { AUSTIN_STAYS, AUSTIN_THINGS, AUSTIN_FOOD, HOTEL_NIGHTS, HOTEL_LP_PER_DOLLAR, TRIP, fmt } from './data';
import { Heart } from './icons';
import { trackCustomEvent } from '../../services/salesforceTracking';
import './aadvantage.css';

// Homepage module for Maya's booked Austin weekend (trip KXPQ7M). It shows on arrival, with no search needed.
// Saving a stay records the stay_viewed signal; saving anything else records interest_saved.
// The account concierge picks both up later.
const TABS = [
  { id: 'stay', label: 'Places to stay' },
  { id: 'do', label: 'Things to do' },
  { id: 'food', label: 'Food and drink' },
];

const Item = ({ image, name, detail, link, linkSaves, saved, onSave }) => (
  <li className="flex flex-col">
    <div className="relative">
      <img src={image} alt="" className="w-full aspect-[2/1] object-cover block" />
      <button
        type="button"
        onClick={onSave}
        aria-pressed={saved}
        aria-label={saved ? `${name} saved` : `Save ${name}`}
        className={`absolute top-3 right-3 w-9 h-9 rounded-full bg-white flex items-center justify-center ${saved ? 'text-[color:var(--aa-red)]' : 'text-[#36495a]'}`}
      >
        <Heart filled={saved} />
      </button>
    </div>
    <h3 className="mt-5 text-[1.6rem] font-light text-[#5b6f82] leading-snug">{name}</h3>
    <p className="mt-1 text-base text-[#222]">{detail}</p>
    {linkSaves ? (
      <button type="button" onClick={onSave} className="mt-3 self-start text-base text-[#0078d2] hover:underline">
        {saved ? 'Saved' : link}
      </button>
    ) : (
      <a href="#" onClick={(e) => e.preventDefault()} className="mt-3 self-start text-base text-[#0078d2] hover:underline">{link}</a>
    )}
  </li>
);

const AustinStays = () => {
  const { signals, addSignal, personalized, hotelBooked, member } = useMember();
  // Arriving from the "things to know" email's lodging link (?focus=lodging).
  const [params] = useSearchParams();
  const lodgingFocus = params.get('focus') === 'lodging' && !hotelBooked;
  const sectionRef = useRef(null);
  const [tab, setTab] = useState('stay');
  useEffect(() => {
    if (!lodgingFocus || !personalized) return undefined;
    // Wait for the hero to lay out so the scroll lands on the trip module, not short of it.
    const t = setTimeout(() => sectionRef.current?.scrollIntoView({ block: 'start' }), 500);
    return () => clearTimeout(t);
  }, [lodgingFocus, personalized]);
  const tabRefs = useRef({});
  const has = (type, id) => signals.some((s) => s.type === type && s.id === id);

  const saveStay = (stay) => {
    addSignal({ type: 'stay_viewed', id: stay.id, label: stay.name });
    try { trackCustomEvent('Stay_Viewed', { stayId: stay.id, destination: 'AUS' }); } catch { /* beacon not configured */ }
  };
  const saveInterest = (item) => {
    addSignal({ type: 'interest_saved', id: item.id, label: item.name });
    try { trackCustomEvent('Interest_Saved', { interestId: item.id, destination: 'AUS' }); } catch { /* beacon not configured */ }
  };

  // Arrow keys move between tabs (WAI-ARIA tabs pattern, automatic activation).
  const onTabKey = (e) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const t = TABS[(next + TABS.length) % TABS.length];
    setTab(t.id);
    tabRefs.current[t.id]?.focus();
  };

  if (!personalized) return null;

  const dest = TRIP.segments[TRIP.segments.length - 1];
  const flights = TRIP.segments.map((s) => s.flight).join(' / ');

  return (
    <section ref={sectionRef} className="aa-home-stays bg-white" aria-labelledby="trip-h" style={{ fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
      <div className="max-w-7xl mx-auto px-4 pt-14 pb-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h2 id="trip-h" className="text-[2rem] font-light text-[#00205b]">Your trip to {dest.toCity}</h2>
          <Link to="/aadvantage" className="text-base text-[#0078d2] hover:underline">View trip</Link>
        </div>
        <p className="mt-2 text-base text-[#222]">Fri, Dec 18 – Sun, Dec 20 · {flights} · Trip {TRIP.locator}</p>
        <p className="mt-1 text-base text-[#5f6f7c]">Austin this weekend: mild, highs in the 60s</p>

        {lodgingFocus && (
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-1 bg-[#e2effe] border-l-4 border-[#0078d2] px-5 py-4" role="note">
            <p className="text-lg text-[#00205b] font-medium">Looking for lodging, {member.firstName}?</p>
            <p className="text-base text-[#36495a]">
              You land in {dest.toCity} Friday at {dest.arrive}. Here are stays for Dec 18 – Dec 20. Hotels booked on aa.com earn Loyalty Points toward your next status level.
            </p>
          </div>
        )}

        <div role="tablist" aria-label="Plan your Austin weekend" className="mt-8 flex gap-8 border-b border-[#d0dae0]">
          {TABS.map((t) => {
            const on = t.id === tab;
            return (
              <button
                key={t.id}
                ref={(el) => { tabRefs.current[t.id] = el; }}
                type="button"
                role="tab"
                id={`trip-tab-${t.id}`}
                aria-selected={on}
                aria-controls={`trip-panel-${t.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={onTabKey}
                className={`-mb-px pb-3 text-base border-b-[3px] ${on ? 'border-[#0078d2] text-[#00205b] font-medium' : 'border-transparent text-[#36495a] hover:text-[#0078d2]'}`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {TABS.map((t) => (
          <div
            key={t.id}
            role="tabpanel"
            id={`trip-panel-${t.id}`}
            aria-labelledby={`trip-tab-${t.id}`}
            hidden={t.id !== tab}
            tabIndex={0}
            className="pt-8"
          >
            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-10">
              {t.id === 'stay' && AUSTIN_STAYS.map((stay) => (
                <Item
                  key={stay.id}
                  image={stay.image}
                  name={stay.name}
                  detail={`${stay.area}. From $${stay.nightly} a night. Earn up to ${fmt(stay.nightly * HOTEL_NIGHTS * HOTEL_LP_PER_DOLLAR)} miles for 2 nights.`}
                  link="Save this hotel"
                  linkSaves
                  saved={has('stay_viewed', stay.id)}
                  onSave={() => saveStay(stay)}
                />
              ))}
              {t.id !== 'stay' && (t.id === 'do' ? AUSTIN_THINGS : AUSTIN_FOOD).map((item) => (
                <Item key={item.id} {...item} saved={has('interest_saved', item.id)} onSave={() => saveInterest(item)} />
              ))}
            </ul>
          </div>
        ))}
        <div className="mt-12 h-px bg-[#d0dae0]" role="presentation" />
      </div>
    </section>
  );
};

export default AustinStays;
