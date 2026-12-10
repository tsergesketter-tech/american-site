import React, { useEffect } from 'react';
import { useMember } from '../../../context/MemberContext';
import { useChat } from './ChatProvider';
import { conciergeMode } from './client';
import ChatThread, { Avatar } from './ChatThread';
import { Close } from '../icons';

// Side-drawer view of the same conversation shown inline on the trip card.
const ConciergePanel = () => {
  const m = useMember();
  const chat = useChat();
  const { panelOpen, setPanelOpen, pendingPrompt, clearPendingPrompt } = m;

  useEffect(() => {
    if (!panelOpen) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setPanelOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panelOpen, setPanelOpen]);

  useEffect(() => {
    if (panelOpen && pendingPrompt) {
      clearPendingPrompt();
      chat.ask(pendingPrompt.text, pendingPrompt.intent);
    }
  }, [panelOpen, pendingPrompt]); // eslint-disable-line

  return (
    <aside
      className={`cg-panel ${panelOpen ? 'is-open' : ''}`}
      aria-label="AAdvantage Concierge"
      aria-hidden={!panelOpen}
      inert={panelOpen ? undefined : ''}
    >
      <header className="cg-head">
        <div className="flex items-center gap-3 px-5 py-3.5">
          <Avatar lg />
          <div className="min-w-0 flex-1">
            <h2 className="text-[1.15rem] font-semibold text-[color:var(--aa-ink)] leading-tight">AAdvantage® Concierge</h2>
            <p className="text-[0.85rem] text-[color:var(--aa-muted)]">Chicago to Austin, Fri, Dec 18 · KXPQ7M</p>
          </div>
          <button type="button" onClick={() => setPanelOpen(false)} className="w-9 h-9 -mr-2 flex items-center justify-center text-[color:var(--aa-link)] hover:bg-[#eef6fc] rounded" aria-label="Close concierge">
            <Close className="w-6 h-6" />
          </button>
        </div>
      </header>

      <ChatThread variant="panel" active={panelOpen} />

      <div className="px-4 pb-2.5 flex items-center justify-between text-[0.75rem] text-[color:var(--aa-muted)] bg-white">
        <span>Powered by Agentforce{conciergeMode() === 'agentforce' ? '' : ' (demo mode)'}</span>
        <button type="button" className="hover:underline" onClick={() => m.reset()}>Reset demo</button>
      </div>
    </aside>
  );
};

export default ConciergePanel;
