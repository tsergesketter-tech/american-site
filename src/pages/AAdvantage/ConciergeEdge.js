import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useMember } from '../../context/MemberContext';
import ConciergePanel from './agent/ConciergePanel';
import './aadvantage.css';

// Collapsed state is a slim edge tab, the same pattern aa.com uses for Feedback. No chat bubble.
const ConciergeEdge = () => {
  const { pathname } = useLocation();
  const { panelOpen, openConcierge, reset } = useMember();
  const [cleared, setCleared] = useState(false);
  // Dock the whole site beside the open panel, on every page.
  useEffect(() => {
    document.body.classList.toggle('cg-docked', panelOpen && !pathname.startsWith('/irop-demo') && !pathname.startsWith('/inbox'));
  }, [panelOpen, pathname]);
  if (pathname.startsWith('/irop-demo') || pathname.startsWith('/rebook') || pathname.startsWith('/rcs-send') || pathname.startsWith('/replay') || pathname.startsWith('/backup')) return null;
  // Inside the Gmail simulator the concierge lives in the email thread; keep only the presenter reset.
  const inInbox = pathname.startsWith('/inbox');
  const onReset = () => {
    reset();
    setCleared(true);
    window.scrollTo({ top: 0 });
    setTimeout(() => setCleared(false), 2200);
  };
  return (
    <>
      {!panelOpen && !inInbox && (
        <button type="button" className="cg-edge" onClick={() => openConcierge()} aria-label="Open AAdvantage Concierge">
          Concierge
        </button>
      )}
      {!inInbox && <ConciergePanel />}
      {/* Presenter control: clears upgrades, bookings, saved hotels, searches and the chat. */}
      <button type="button" className="aa-demo-reset" onClick={onReset} aria-live="polite">
        {cleared ? 'Demo reset' : 'Reset demo'}
      </button>
    </>
  );
};

export default ConciergeEdge;
