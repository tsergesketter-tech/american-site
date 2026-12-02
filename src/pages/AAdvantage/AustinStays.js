import React from 'react';
import { useMember } from '../../context/MemberContext';
import { AUSTIN_STAYS, AUSTIN_IMAGE, HOTEL_NIGHTS, HOTEL_LP_PER_DOLLAR, fmt } from './data';
import { Heart, Bed } from './icons';
import { trackCustomEvent } from '../../services/salesforceTracking';
import './aadvantage.css';

// Homepage module personalized to Maya's upcoming Austin trip.
// Viewing or saving a stay records a signal that the account concierge picks up later.
const AustinStays = () => {
  const { signals, addSignal, personalized } = useMember();
  const saved = (id) => signals.some((s) => s.type === 'stay_viewed' && s.id === id);

  const save = (stay) => {
    addSignal({ type: 'stay_viewed', id: stay.id, label: stay.name });
    try { trackCustomEvent('Stay_Viewed', { stayId: stay.id, destination: 'AUS' }); } catch { /* beacon not configured */ }
  };

  if (!personalized) return null;

  return (
    <section className="aa-home-stays bg-white" aria-labelledby="stays-h">
      <div className="max-w-7xl mx-auto px-4 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] gap-8">
          <div className="relative rounded-[6px] overflow-hidden min-h-[16rem] text-white">
            <img src={AUSTIN_IMAGE} alt="Austin skyline at dusk" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#00205b] via-[#00205b]/50 to-transparent" />
            <div className="relative h-full flex flex-col justify-end p-6">
              <p className="text-[1rem] text-white/85">Inspired by your Austin search</p>
              <h2 id="stays-h" className="text-[2rem] font-semibold leading-tight">Where to stay in Austin</h2>
              <p className="mt-2 text-[1rem] text-white/85 max-w-[30ch]">
                Live music on Sixth Street, Tex-Mex on South Congress and sunsets over Lady Bird Lake.
              </p>
              <a href="#" className="mt-4 self-start text-[1rem] font-semibold underline underline-offset-4 decoration-white/50 hover:decoration-white">
                See all Austin hotels
              </a>
            </div>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {AUSTIN_STAYS.map((stay) => {
              const lp = stay.nightly * HOTEL_NIGHTS * HOTEL_LP_PER_DOLLAR;
              const isSaved = saved(stay.id);
              return (
                <li key={stay.id} className="border border-[color:var(--aa-line)] rounded-[6px] overflow-hidden flex flex-col">
                  <div className="relative h-40">
                    <img src={stay.image} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => save(stay)}
                      aria-pressed={isSaved}
                      aria-label={isSaved ? `${stay.name} saved` : `Save ${stay.name}`}
                      className={`absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 flex items-center justify-center shadow ${isSaved ? 'text-[color:var(--aa-red)]' : 'text-[color:var(--aa-ink)]'}`}
                    >
                      <Heart filled={isSaved} />
                    </button>
                  </div>
                  <div className="p-4 flex flex-col flex-1">
                    <p className="text-[0.9rem] text-[color:var(--aa-muted)]">{stay.area}</p>
                    <h3 className="text-[1.15rem] font-semibold text-[color:var(--aa-ink)]">{stay.name}</h3>
                    <p className="mt-1 text-[1rem]">From ${stay.nightly} a night</p>
                    <p className="mt-2 text-[0.95rem] flex items-center gap-1.5">
                      <Bed className="w-4 h-4" />
                      Earn up to {fmt(lp)} miles for 2 nights
                    </p>
                    <button type="button" onClick={() => save(stay)} className="aa-link mt-auto pt-3 self-start font-semibold text-[1rem]">
                      {isSaved ? 'Saved' : 'Save this hotel'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default AustinStays;
