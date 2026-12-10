import React from 'react';
import { useMember } from '../../context/MemberContext';
import { AUSTIN_STAYS, HOTEL_NIGHTS, HOTEL_LP_PER_DOLLAR, fmt } from './data';
import { Heart } from './icons';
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
    <section className="aa-home-stays bg-white" aria-labelledby="stays-h" style={{ fontFamily: "'Helvetica Neue', Arial, sans-serif" }}>
      <div className="max-w-7xl mx-auto px-4 pt-14 pb-2">
        <h2 id="stays-h" className="text-[2rem] font-light text-[#00205b]">Where to stay in Austin</h2>
        <p className="mt-2 mb-6 text-base text-[#222] max-w-[60ch]">
          Live music on Sixth Street, Tex-Mex on South Congress and sunsets over Lady Bird Lake.{' '}
          <a href="#" className="text-[#0078d2] hover:underline">See all Austin hotels</a>
        </p>

        <ul className="grid grid-cols-1 sm:grid-cols-3 gap-x-8 gap-y-10">
          {AUSTIN_STAYS.map((stay) => {
            const lp = stay.nightly * HOTEL_NIGHTS * HOTEL_LP_PER_DOLLAR;
            const isSaved = saved(stay.id);
            return (
              <li key={stay.id} className="flex flex-col">
                <div className="relative">
                  <img src={stay.image} alt="" className="w-full aspect-[2/1] object-cover block" />
                  <button
                    type="button"
                    onClick={() => save(stay)}
                    aria-pressed={isSaved}
                    aria-label={isSaved ? `${stay.name} saved` : `Save ${stay.name}`}
                    className={`absolute top-3 right-3 w-9 h-9 rounded-full bg-white flex items-center justify-center ${isSaved ? 'text-[color:var(--aa-red)]' : 'text-[#36495a]'}`}
                  >
                    <Heart filled={isSaved} />
                  </button>
                </div>
                <h3 className="mt-5 text-[1.6rem] font-light text-[#5b6f82] leading-snug">{stay.name}</h3>
                <p className="text-base text-[#5f6f7c]">{stay.area}</p>
                <p className="mt-2 text-base text-[#222]">From ${stay.nightly} a night. Earn up to {fmt(lp)} miles for 2 nights.</p>
                <button type="button" onClick={() => save(stay)} className="mt-3 self-start text-base text-[#0078d2] hover:underline">
                  {isSaved ? 'Saved' : 'Save this hotel'}
                </button>
              </li>
            );
          })}
        </ul>
        <div className="mt-12 h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent" role="presentation" />
      </div>
    </section>
  );
};

export default AustinStays;
