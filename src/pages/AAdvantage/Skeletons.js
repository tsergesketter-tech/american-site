import React, { useEffect, useState } from 'react';

// aa.com loads the account in pieces: each region shows gray placeholder boxes until its data
// arrives. useLoaded(ms) simulates that per region; ?fast skips the delays when rehearsing.
const fast = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('fast');

export const useLoaded = (ms) => {
  const [ready, setReady] = useState(fast());
  useEffect(() => {
    if (ready) return undefined;
    const t = setTimeout(() => setReady(true), ms + Math.round(Math.random() * 250));
    return () => clearTimeout(t);
  }, [ms, ready]);
  return ready;
};

export const Box = ({ className = '', style }) => <span className={`aa-skel block ${className}`} style={style} aria-hidden="true" />;

export const Loaded = ({ ms, skeleton, children, label }) => {
  const ready = useLoaded(ms);
  if (!ready) return <div role="status" aria-label={`Loading ${label}`}>{skeleton}</div>;
  return <div className="aa-reveal">{children}</div>;
};

export const BannerSkeleton = ({ nameReady }) => (
  <div className="aa-banner aa-banner-grid">
    {nameReady}
    <div className="px-8 py-8 border-b lg:border-b-0 lg:border-r border-[color:var(--aa-line)]">
      <Box className="h-5 w-44" /><Box className="h-12 w-48 mt-6" /><Box className="h-5 w-32 mt-6" /><Box className="h-5 w-36 mt-4" />
    </div>
    <div className="aa-status-col px-8 py-8">
      <div><Box className="h-5 w-44" /><Box className="h-12 w-48 mt-6" /><Box className="h-5 w-32 mt-6" /><Box className="h-5 w-56 mt-4" /></div>
      <Box className="h-[230px] w-[3px] ml-[4.5rem]" />
    </div>
  </div>
);

export const TripSkeleton = () => (
  <div className="aa-skel-card">
    <div className="px-7 pt-6 pb-5 flex justify-between gap-6">
      <div className="flex-1"><Box className="h-4 w-56" /><Box className="h-8 w-64 mt-3" /><Box className="h-4 w-36 mt-3" /></div>
      <Box className="h-11 w-32" />
    </div>
    {[0, 1].map((i) => (
      <div key={i} className="border-t border-[color:var(--aa-line)] px-7 py-6 flex items-center gap-6">
        <Box className="h-4 w-16" />
        <Box className="h-8 w-16" />
        <Box className="h-px flex-1 max-w-[10rem]" />
        <Box className="h-8 w-16" />
        <span className="flex-1" />
        <Box className="h-10 w-28" />
      </div>
    ))}
    <div className="border-t border-[color:var(--aa-line)] px-7 py-4"><Box className="h-5 w-80" /></div>
  </div>
);

export const RowsSkeleton = ({ rows = 4 }) => (
  <div className="mt-6">
    <Box className="h-6 w-full max-w-[40rem]" />
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex items-center gap-6 py-5 border-b border-[color:var(--aa-line)]">
        <Box className="h-10 w-28" /><Box className="h-10 flex-1" /><Box className="h-6 w-20" /><Box className="h-6 w-20" />
      </div>
    ))}
  </div>
);

export const OfferSkeleton = () => (
  <div className="aa-skel-card mt-8 p-8 grid grid-cols-1 md:grid-cols-[10rem_minmax(0,1fr)] gap-8">
    <Box className="h-24 w-40" />
    <div><Box className="h-6 w-48" /><Box className="h-8 w-3/4 mt-4" /><Box className="h-4 w-full mt-4" /><Box className="h-4 w-5/6 mt-2" /></div>
  </div>
);
