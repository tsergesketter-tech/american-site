import React from 'react';
import { useLocation } from 'react-router-dom';
import { useMember } from '../../context/MemberContext';
import ConciergePanel from './agent/ConciergePanel';
import './aadvantage.css';

// Collapsed state is a slim edge tab, the same pattern aa.com uses for Feedback. No chat bubble.
const ConciergeEdge = () => {
  const { pathname } = useLocation();
  const { panelOpen, openConcierge } = useMember();
  if (pathname.startsWith('/irop-demo')) return null;
  return (
    <>
      {!panelOpen && pathname.startsWith('/aadvantage') && (
        <button type="button" className="cg-edge" onClick={() => openConcierge()} aria-label="Open AAdvantage Concierge">
          Concierge
        </button>
      )}
      <ConciergePanel />
    </>
  );
};

export default ConciergeEdge;
