import React, { useEffect, useRef, useState } from 'react';
import { useMember } from '../../../context/MemberContext';
import { useChat } from './ChatProvider';
import ChatThread, { Avatar, Rich } from './ChatThread';
import { PLATINUM_PROMPT, VALUE_PROMPT, openingTurn } from './journey';
import { Chevron, Close } from '../icons';

const ADD_PROMPT = 'What else can I add to this trip?';
const NUDGE_DELAY = 1400; // after the trip card settles
const NUDGE_TYPING = 1300;
const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const fast = () => new URLSearchParams(window.location.search).has('fast');

const snippet = (t) => (t?.text || t?.textAfter || '').replace(/\*\*/g, '').split(/\n\n+/)[0];

// The concierge, inline on the trip card. Same conversation as the side panel.
const InlineConcierge = () => {
  const m = useMember();
  const chat = useChat();
  const { conversation, segments, loyaltyPoints, setPanelOpen } = m;
  const [open, setOpen] = useState(false);
  const [nudge, setNudge] = useState('off'); // off | typing | shown | dismissed
  const rootRef = useRef(null);

  const onTrack = segments.some((s) => s.upgraded) || loyaltyPoints >= 75000;
  const prompt = onTrack ? ADD_PROMPT : PLATINUM_PROMPT;
  const intent = onTrack ? 'hotel' : 'platinum';
  const talked = conversation.some((t) => t.role === 'you');

  // Proactive nudge: the concierge "starts typing" a moment after the page loads, then shows a
  // preview of its personalized opener. Only before the member has engaged.
  useEffect(() => {
    if (talked || open || nudge !== 'off') return undefined;
    const t1 = setTimeout(() => setNudge('typing'), fast() || reduced() ? 300 : NUDGE_DELAY);
    return () => clearTimeout(t1);
  }, [talked, open, nudge]);
  useEffect(() => {
    if (nudge !== 'typing') return undefined;
    const t = setTimeout(() => { setNudge('shown'); chat.track('Concierge_Nudge_Shown', { intent }); }, fast() || reduced() ? 200 : NUDGE_TYPING);
    return () => clearTimeout(t);
  }, [nudge]); // eslint-disable-line
  // Demo reset brings the nudge back.
  useEffect(() => { if (conversation.length === 0) { setOpen(false); setNudge('off'); } }, [conversation.length]);

  const expand = (q, i) => {
    setOpen(true);
    setNudge('dismissed');
    if (q) chat.ask(q, i);
    requestAnimationFrame(() => rootRef.current?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' }));
  };

  const opener = openingTurn(m);
  const count = conversation.filter((t) => t.text || t.offers?.length).length;
  const lastAgent = [...conversation].reverse().find((t) => t.role === 'agent');

  return (
    <div ref={rootRef} className={`ic ${open ? 'is-open' : ''}`}>
      {!open && (
        <>
          {talked ? (
            <button type="button" className="ic-resume" onClick={() => expand()} aria-expanded="false">
              <Avatar />
              <span className="min-w-0 flex-1 text-left">
                <span className="block text-[0.98rem] text-[color:var(--aa-ink)] truncate">{snippet(lastAgent)}</span>
                <span className="block text-[0.85rem] text-[color:var(--aa-link)] font-semibold mt-0.5">Show conversation ({count})</span>
              </span>
              <Chevron className="w-5 h-5 rotate-90 text-[color:var(--aa-link)]" />
            </button>
          ) : (
            <button type="button" className="ic-prompt" onClick={() => expand(prompt, intent)}>
              <Avatar />
              <span className="ic-shine">{prompt}</span>
              <Chevron className="w-5 h-5 text-[color:var(--aa-link)]" />
            </button>
          )}

          {!talked && (nudge === 'typing' || nudge === 'shown') && (
            <div className="ic-nudge" role="status" aria-live="polite">
              <button type="button" className="ic-x" aria-label="Dismiss" onClick={() => { setNudge('dismissed'); chat.track('Concierge_Nudge_Dismissed', {}); }}>
                <Close className="w-4 h-4" />
              </button>
              <p className="text-[0.82rem] text-[color:var(--aa-muted)] mb-1">AAdvantage® Concierge</p>
              {nudge === 'typing' ? (
                <span className="cg-dots" aria-label="Concierge is typing"><i /><i /><i /></span>
              ) : (
                <>
                  <div className="ic-nudge-text"><Rich text={opener.text} /></div>
                  <div className="flex flex-wrap gap-2 mt-3">
                    <button type="button" className="ic-reply is-primary" onClick={() => expand(onTrack ? ADD_PROMPT : 'Show me my options', intent)}>
                      {onTrack ? 'See what else earns' : 'Show me my options'}
                    </button>
                    {!onTrack && <button type="button" className="ic-reply" onClick={() => expand(VALUE_PROMPT, 'value')}>What’s Platinum worth?</button>}
                    <button type="button" className="ic-reply" onClick={() => expand()}>Open the chat</button>
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}

      {open && (
        <div className="ic-thread">
          <div className="ic-head">
            <Avatar />
            <p className="flex-1 text-[1rem] font-semibold text-[color:var(--aa-ink)]">AAdvantage® Concierge</p>
            <button type="button" className="aa-link text-[0.88rem] font-semibold hidden sm:inline" onClick={() => setPanelOpen(true)}>Open in side panel</button>
            <button type="button" className="ic-collapse" onClick={() => setOpen(false)} aria-expanded="true">
              Collapse <Chevron className="w-4 h-4 -rotate-90" />
            </button>
          </div>
          <ChatThread variant="inline" active={open} />
        </div>
      )}
    </div>
  );
};

export default InlineConcierge;
