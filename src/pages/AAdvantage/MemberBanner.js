import React from 'react';
import { useMember } from '../../context/MemberContext';
import { TIERS, fmt, nextTier } from './data';
import { Info, External, Plane } from './icons';
import { useLoaded, BannerSkeleton } from './Skeletons';

// The ladder spaces tiers evenly (like aa.com), so LP maps piecewise onto it.
const STOPS = [0, ...TIERS.map((t) => t.lp)];
const LADDER_H = 230;
const pos = (lp) => {
  const seg = LADDER_H / (STOPS.length - 1);
  for (let i = 1; i < STOPS.length; i += 1) {
    if (lp <= STOPS[i]) return seg * (i - 1) + seg * ((lp - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1]));
  }
  return LADDER_H;
};

const Ladder = ({ lp, projected }) => {
  const target = nextTier(lp);
  const projTop = projected > lp ? pos(Math.min(projected, 200000)) : null;
  return (
    <div className="aa-ladder ml-[4.5rem]" style={{ height: LADDER_H + 24 }}>
      <span className="aa-ladder-track" />
      <span className="aa-ladder-fill" style={{ height: pos(lp) }} />
      {projTop !== null && (
        <span className="aa-ladder-proj" style={{ bottom: 6 + pos(lp), height: projTop - pos(lp) }} />
      )}
      {STOPS.map((v, i) => {
        const tier = TIERS[i - 1];
        const bottom = (LADDER_H / (STOPS.length - 1)) * i;
        const reached = lp >= v && i > 0;
        const isTarget = tier && target && tier.key === target.key;
        return (
          <div key={v} className="absolute left-0" style={{ bottom }}>
            <span className="absolute right-[14px] -bottom-[3px] text-[0.95rem] tabular-nums text-[color:var(--aa-body)] whitespace-nowrap">{fmt(v)}</span>
            {i > 0 && <span className={`aa-ladder-node ${reached ? 'is-reached' : ''} ${isTarget ? 'is-target' : ''}`} style={{ bottom: -1 }} />}
            {tier && (
              <span className={`absolute left-[16px] -bottom-[4px] whitespace-nowrap text-[0.98rem] ${reached || isTarget ? 'font-semibold text-[color:var(--aa-ink)]' : 'text-[color:var(--aa-body)]'}`}>
                {tier.name}
              </span>
            )}
          </div>
        );
      })}
      <span className="aa-ladder-plane" style={{ bottom: pos(lp) - 4 }}><Plane className="w-[22px] h-[22px] -rotate-0" /></span>
    </div>
  );
};

const MemberBanner = () => {
  const { member, loyaltyPoints, awardMiles, pageFocus, segments } = useMember();
  const upgradedToPlat = segments.some((s) => s.upgraded) && loyaltyPoints >= 75000 && member.tierKey === 'gold';
  const target = nextTier(loyaltyPoints);
  const gap = target ? target.lp - loyaltyPoints : 0;
  const proj = pageFocus.projection;
  const projected = proj ? loyaltyPoints + Math.max(proj.upgrade || 0, 0) + Math.max(proj.hotel || 0, 0) : loyaltyPoints;
  const flash = pageFocus.highlight === 'status';
  const ready = useLoaded(1700);

  const nameBlock = (
      <div className="aa-banner-name px-7 py-8 flex flex-col justify-between min-h-[260px] lg:min-h-[340px]">
        <h1 className="text-[1.9rem] font-semibold leading-tight">{member.firstName} {member.lastName}</h1>
        <div>
          <p className="text-[1.35rem] font-semibold">{member.tier}</p>
          <p className="mt-6 text-[1.2rem] font-semibold">#{member.number}</p>
          <p className="mt-2 text-[0.95rem] italic opacity-95">AAdvantage® member since: {member.memberSince}</p>
          <p className="mt-2 text-[0.95rem] italic opacity-95">Million Miler: {member.millionMiler} miles</p>
        </div>
      </div>
  );

  if (!ready) return <div role="status" aria-label="Loading your AAdvantage summary"><BannerSkeleton nameReady={nameBlock} /></div>;

  return (
    <section className={`aa-banner aa-banner-grid ${flash ? 'aa-flash' : ''}`} aria-label="AAdvantage summary">
      {nameBlock}
      <div className="aa-reveal px-8 py-8 flex flex-col border-b lg:border-b-0 lg:border-r border-[color:var(--aa-line)]">
        <h2 className="text-[1.1rem] font-semibold text-[color:var(--aa-ink)]">Award miles balance</h2>
        <p className="mt-5 text-[2.9rem] font-semibold tabular-nums text-[color:var(--aa-ink)] leading-none">{fmt(awardMiles)}</p>
        <p className="mt-5 text-[1.25rem] flex items-center gap-2">Award Miles <Info className="w-6 h-6 text-[color:var(--aa-link)]" /></p>
        <button type="button" className="aa-link mt-4 text-[1.2rem] inline-flex items-center gap-1.5 self-start">Redeem miles <External className="w-4 h-4" /></button>
        <p className="mt-auto pt-8 text-[0.95rem] text-[color:var(--aa-muted)]">Miles expire on {member.milesExpire}</p>
      </div>

      <div className="aa-reveal aa-status-col px-8 py-8">
        <div>
          <h2 className="text-[1.1rem] font-semibold text-[color:var(--aa-ink)]">AAdvantage® status</h2>
          <p className="mt-5 text-[2.9rem] font-semibold tabular-nums text-[color:var(--aa-ink)] leading-none">{fmt(loyaltyPoints)}</p>
          <p className="mt-5 text-[1.25rem] flex items-center gap-2">Loyalty Points <Info className="w-6 h-6 text-[color:var(--aa-link)]" /></p>
          {upgradedToPlat ? null : target ? (
            <p className="mt-3 text-[1.05rem] leading-snug"><strong className="text-[color:var(--aa-ink)]">{fmt(gap)}</strong> more Loyalty Points to reach {target.name}</p>
          ) : (
            <p className="mt-3 text-[1.05rem]">You’ve reached the top tier.</p>
          )}
          {upgradedToPlat && (
            <p className="mt-3 text-[1.05rem] leading-snug text-[color:var(--aa-red)] font-semibold">
              AAdvantage Platinum® once AA 2245 posts
            </p>
          )}
          {projected > loyaltyPoints && (
            <p className="mt-3 text-[1.05rem] leading-snug text-[color:var(--aa-red)] font-semibold">
              Projected after this trip: {fmt(projected)}
            </p>
          )}
          <p className="mt-4 text-[1.05rem] font-semibold text-[color:var(--aa-ink)]">Loyalty Points reset to zero March 1</p>
        </div>
        <Ladder lp={loyaltyPoints} projected={projected} />
      </div>
    </section>
  );
};

export default MemberBanner;
