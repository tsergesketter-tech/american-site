import React, { useEffect } from 'react';
import { useMember } from '../../context/MemberContext';
import MemberBanner from './MemberBanner';
import TripCard from './TripCard';
import { ACTIVITY, PROMOTIONS, TIERS, fmt } from './data';
import { Account, Star, Globe, Tag, Gear, Plane, Bed, External, Chevron, Sparkle, Flightsymbol } from './icons';
import { Loaded, TripSkeleton, RowsSkeleton, OfferSkeleton } from './Skeletons';
import './aadvantage.css';

const NAV = [
  { icon: Account, title: 'Account', items: [['Overview', 'overview'], ['Activity »'], ['Travel credit'], ['Partners'], ['Merge accounts »']] },
  { icon: Star, title: 'Status', items: [['Status and benefits', 'status'], ['Rewards']] },
  { icon: Globe, title: 'Miles', items: [['Enhance with Miles']] },
  { icon: Tag, title: 'Promotions', items: [['Promotions and offers', 'offers', 3]] },
  { icon: Gear, title: 'Settings', items: [['Information / password'], ['Payment methods'], ['Communication preferences']] },
];

const SideNav = ({ active, onPick }) => (
  <nav aria-label="AAdvantage account" className="aa-sidenav">
    {NAV.map(({ icon: Icon, title, items }) => (
      <div key={title} className="py-5 border-b border-[color:var(--aa-line)] first:pt-0">
        <h2 className="flex items-center gap-3 px-6 text-[1.3rem] text-[color:var(--aa-ink)]"><Icon className="w-7 h-7" />{title}</h2>
        <ul className="mt-3">
          {items.map(([label, id, badge]) => (
            <li key={label}>
              <a
                href={id ? `#${id}` : '#'}
                onClick={(e) => { if (id) { e.preventDefault(); onPick(id); } }}
                className={`flex items-center justify-between pl-[4.25rem] pr-6 py-3 text-[1.1rem] text-[color:var(--aa-ink)] hover:text-[color:var(--aa-link)] ${active === id ? 'is-active' : ''}`}
                aria-current={active === id ? 'page' : undefined}
              >
                {label}
                {badge && <span className="w-7 h-7 rounded-full bg-[color:var(--aa-red)] text-white text-[0.95rem] flex items-center justify-center">{badge}</span>}
              </a>
            </li>
          ))}
        </ul>
      </div>
    ))}
  </nav>
);

const Overview = () => (
  <section id="overview" aria-labelledby="ov-h" className="scroll-mt-6">
    <h2 id="ov-h" className="text-[3.4rem] font-bold text-[color:var(--aa-ink)] leading-none">Overview</h2>

    <h3 className="mt-10 mb-4 text-[1.7rem] font-semibold text-[color:var(--aa-ink)]">Your upcoming trip</h3>
    <Loaded ms={2400} label="your trip" skeleton={<TripSkeleton />}><TripCard /></Loaded>

    <div className="mt-14 flex items-end justify-between">
      <h3 className="text-[2.2rem] font-bold text-[color:var(--aa-ink)]">Recent activity</h3>
      <button type="button" className="aa-link text-[1.1rem]">View all activity »</button>
    </div>
    <p className="mt-2 text-[1.1rem]">Transactions may take up to 2 weeks to post.</p>
    <Loaded ms={3000} label="recent activity" skeleton={<RowsSkeleton />}>
    <table className="mt-6 w-full text-left">
      <thead>
        <tr className="border-b-2 border-[color:var(--aa-ink)] text-[1.1rem] text-[color:var(--aa-ink)]">
          <th className="font-semibold py-4 pl-5">Activity date</th>
          <th className="font-semibold py-4">Description</th>
          <th className="font-semibold py-4 hidden sm:table-cell">AAdvantage® miles</th>
          <th className="font-semibold py-4">Loyalty Points</th>
          <th className="w-10"><span className="sr-only">Details</span></th>
        </tr>
      </thead>
      <tbody>
        {ACTIVITY.map((a) => (
          <tr key={a.date + a.desc} className="border-b border-[color:var(--aa-line)] align-top">
            <td className="py-5 pl-5">
              <div className="text-[1.25rem] text-[color:var(--aa-ink)]">{a.date}</div>
              <div className="text-[0.95rem] mt-1">{a.posted}</div>
            </td>
            <td className="py-5">
              <div className="text-[1.25rem] text-[color:var(--aa-ink)]">{a.desc}</div>
              <div className="text-[0.95rem] mt-1 flex items-center gap-2">
                {a.kind === 'Hotels' ? <Bed className="w-5 h-5" /> : <Plane className="w-5 h-5 rotate-45" />}{a.kind}
              </div>
            </td>
            <td className="py-5 text-[1.25rem] text-[color:var(--aa-ink)] tabular-nums hidden sm:table-cell">+{fmt(a.miles)}</td>
            <td className="py-5 text-[1.25rem] text-[color:var(--aa-ink)] tabular-nums">+{fmt(a.lp)}</td>
            <td className="py-5 pr-3"><Chevron className="w-5 h-5 text-[color:var(--aa-link)]" /></td>
          </tr>
        ))}
      </tbody>
    </table>
    </Loaded>
  </section>
);

const Offers = () => {
  const { openConcierge } = useMember();
  return (
    <section id="offers" aria-labelledby="of-h" className="mt-20 scroll-mt-6">
      <h2 id="of-h" className="text-[3rem] font-bold text-[color:var(--aa-ink)] leading-none">Promotions and offers</h2>

      <Loaded ms={3400} label="your offers" skeleton={<><OfferSkeleton /><OfferSkeleton /></>}>
      <article id="card-offer" className="mt-8 bg-[color:var(--aa-wash)] border border-[color:var(--aa-line)] rounded-[6px] p-8 grid grid-cols-1 md:grid-cols-[10rem_minmax(0,1fr)] gap-8 scroll-mt-24">
        <div className="cg-card-art w-40 rotate-[-14deg] mt-4 p-3 flex flex-col justify-between self-start">
          <span className="text-[0.6rem] tracking-wide opacity-80">AAdvantage® Executive</span>
          <span className="w-6 h-5 rounded-[2px] bg-gradient-to-br from-[#e9d18c] to-[#b8954a]" />
          <span className="text-[0.65rem] italic font-semibold self-end">citi</span>
        </div>
        <div>
          <span className="aa-tag black text-[1.05rem]">NEW CARDMEMBER OFFER</span>
          <h3 className="mt-4 text-[1.9rem] leading-tight text-[color:var(--aa-body)]">Earn 80,000 bonus miles to enhance your AAdvantage® account</h3>
          <p className="mt-3 text-[1.05rem] leading-relaxed max-w-[70ch]">
            Apply now for the Citi® / AAdvantage® Executive World Legend Mastercard® and earn 80,000 American Airlines AAdvantage® bonus miles after spending $8,000 within the first 3 months of account opening. Plus, earn 1 Loyalty Point for every $1 you spend.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <button type="button" className="aa-prompt text-[1.05rem]" onClick={() => openConcierge('Keep Platinum next year')}>
              <Sparkle className="w-5 h-5" />How would this card help me keep status?
            </button>
            <a href="/credit-cards/aadvantage-citi" className="aa-btn-outline">Apply now <External className="w-5 h-5" /></a>
          </div>
        </div>
      </article>

      <div className="mt-10 space-y-8">
        {PROMOTIONS.map((p) => (
          <article key={p.id} className="border border-[color:var(--aa-line)] rounded-[6px] overflow-hidden grid grid-cols-1 md:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] bg-white">
            <img src={p.image} alt="" className="w-full h-56 md:h-full object-cover" />
            <div className="p-8">
              <span className={`aa-tag ${p.tag.tone}`}>{p.tag.label}</span>
              <h3 className="mt-3 text-[1.9rem] font-light leading-tight text-[color:var(--aa-body)]">{p.title}</h3>
              <p className="mt-3 text-[1.2rem] leading-relaxed font-light max-w-[60ch]">{p.body}</p>
              <button type="button" className="aa-btn-solid mt-6 !text-[1.1rem]">{p.cta} <External className="w-4 h-4" /></button>
            </div>
          </article>
        ))}
      </div>
      </Loaded>
    </section>
  );
};

const TIER_TONE = { gold: '#b29447', platinum: '#7d8a96', platinumPro: '#4b5965', exec: '#131c24' };
const TIER_PERKS = {
  gold: ['Earn 40% more miles on eligible flights', 'Priority check-in, security and boarding (Group 4)', 'Complimentary upgrades within 24 hours'],
  platinum: ['Earn 60% more miles on eligible flights', 'Priority boarding (Group 3)', 'Complimentary upgrades within 72 hours', 'oneworld® Sapphire status'],
  platinumPro: ['Earn 80% more miles on eligible flights', 'Priority boarding (Group 2)', 'Complimentary upgrades within 100 hours'],
  exec: ['Earn 120% more miles on eligible flights', 'Priority boarding (Group 1)', 'Complimentary upgrades on every eligible flight'],
};

const Status = () => {
  const { loyaltyPoints } = useMember();
  return (
    <section id="status" aria-labelledby="st-h" className="mt-20 scroll-mt-6">
      <h2 id="st-h" className="text-[3rem] font-bold text-[color:var(--aa-ink)] leading-none">Member benefits and rewards</h2>
      <div className="mt-8 border border-[color:var(--aa-line)] rounded-[6px] p-8 bg-white">
        <p className="text-[1.3rem] font-semibold text-[color:var(--aa-ink)] tabular-nums">{fmt(loyaltyPoints)} Loyalty Points</p>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {TIERS.map((t) => {
            const reached = loyaltyPoints >= t.lp;
            return (
              <div key={t.key} className="border border-[color:var(--aa-line)] rounded-[4px] overflow-hidden">
                <div className="h-3" style={{ background: TIER_TONE[t.key] }} />
                <div className="flex items-center gap-3 p-4 border-b border-[color:var(--aa-line)]">
                  <Flightsymbol className="w-10 h-10" tone={TIER_TONE[t.key]} />
                  <div>
                    <p className="font-semibold text-[1.1rem] text-[color:var(--aa-ink)]">{t.name}</p>
                    <p className="text-[0.95rem]">{fmt(t.lp)} Loyalty Points{reached ? ', reached' : ''}</p>
                  </div>
                </div>
                <ul className="p-4 space-y-3">
                  {TIER_PERKS[t.key].map((perk) => <li key={perk} className="text-[1rem] leading-snug">{perk}</li>)}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

const AAdvantageAccount = () => {
  const { panelOpen, setPageFocus } = useMember();
  const [active, setActive] = React.useState('overview');

  useEffect(() => () => setPageFocus({ projection: null, highlight: null, paths: false }), [setPageFocus]);

  const pick = (id) => {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className={`aa-acct aa-acct-shell bg-white ${panelOpen ? 'is-docked' : ''}`}>
      <div className="max-w-[1640px] mx-auto px-4 lg:px-10 pt-10 pb-24">
        <div id="aa-banner-anchor" className="aa-banner-wrap scroll-mt-6"><MemberBanner /></div>
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-[20rem_minmax(0,1fr)] gap-10 xl:gap-16">
          <aside className="hidden lg:block"><SideNav active={active} onPick={pick} /></aside>
          <main className="min-w-0">
            <Overview />
            <Offers />
            <Status />
            <p className="mt-16 text-[0.85rem] text-[color:var(--aa-muted)] max-w-[80ch]">
              Demo content. Member details, trips, prices and offers are fictional. The AAdvantage® Concierge is a demonstration of an Agentforce agent.
            </p>
          </main>
        </div>
      </div>
    </div>
  );
};

export default AAdvantageAccount;
