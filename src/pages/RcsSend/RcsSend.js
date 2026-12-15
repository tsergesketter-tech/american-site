import React, { useEffect, useState } from 'react';
import DelayTrigger from './DelayTrigger';
import { PHONE_CHANNEL } from '../Phone/PhoneSim';

// Demo console for Marketing Cloud Direct Send (RCS).
// The server adds the token; see services/directSendRcs.js.

const uuid = () =>
  window.crypto?.randomUUID?.() ||
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });

// Demo order. Each preset carries its own send definition and $content fields (they match the CMS schema).
// `images` are the same card with a different photo (each has its own send definition); `def` is the original image.
const PRESET_LIST = [
  { name: 'IROP · Flight delayed', def: '539i8000001SrvF', images: { terminal: '539i8000001SsbB', plane: '539i8000001Sscn' },
    content: { firstName: 'Maya', flight: 'AA 2245', newDepartTime: '8:50 AM', destination: 'Austin', waiverId: 'W-1204', heldFlight: 'AA 1457', heldTime: '12:30 PM' } },
  { name: '1 · Welcome', def: '539i8000001SrTp', images: { plane: '539i8000001Ss4v', austin: '539i8000001Ss6X' },
    content: { firstName: 'Maya', destination: 'Austin' } },
  { name: '2 · Day before', def: '539i8000001SpLa', images: { plane: '539i8000001Ss89', sky: '539i8000001Ss9l' },
    content: { firstName: 'Maya', destination: 'Austin', departTime: '7:05 AM' } },
  { name: '3 · Connection at risk', def: '539i8000001SrqP', images: { terminal: '539i8000001SsBN', walkway: '539i8000001SsCz' },
    content: { firstName: 'Maya', connectCity: 'Dallas/Fort Worth', newFlight: 'AA 1457', newDepartTime: '12:30 PM', seat: '12C' } },
  { name: '4 · Recovery', def: '539i8000001SpLb', images: { lounge: '539i8000001SsJR', austin: '539i8000001SsL3' },
    content: { firstName: 'Maya', bonusPoints: '5,000', newTier: 'Platinum' } },
];
const PRESETS = Object.fromEntries(PRESET_LIST.map((p) => [p.name, p]));
const FIRST = PRESET_LIST[0].name;

const STORE = 'aa-rcs-send';
const load = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };
const saved = load();
// Old placeholders count as blank, so a browser that never set a phone falls back to the server's demo phone.
const blank = (v, stub) => (!v || v === stub ? '' : v);

export default function RcsSend() {
  const [cfg, setCfg] = useState(null);
  const [demoKey, setDemoKey] = useState(saved.demoKey || '');
  const [sendDefinitionId, setSendDefinitionId] = useState(PRESETS[FIRST].def) // always open on the highlighted preset;
  const [to, setTo] = useState(blank(saved.to, '+1'));
  const [individualId, setIndividualId] = useState(blank(saved.individualId, 'Individual__dlm/'));
  const [preset, setPreset] = useState(FIRST);
  const [contentText, setContentText] = useState(JSON.stringify(PRESETS[FIRST].content, null, 2));
  const [messageId, setMessageId] = useState(uuid());
  const [sending, setSending] = useState(false);
  const [log, setLog] = useState([]);
  // The Delay button always sends the real card AND drives the /phone simulator (same browser) as a backup.
  const toPhoneSim = (type) => {
    if (!('BroadcastChannel' in window)) return false;
    const ch = new BroadcastChannel(PHONE_CHANNEL);
    ch.postMessage({ type });
    ch.close();
    return true;
  };

  useEffect(() => {
    fetch('/api/rcs/config').then((r) => r.json()).then((c) => {
      setCfg(c);
    }).catch(() => setCfg({ configured: false, error: 'Server not reachable' }));
  }, []);

  useEffect(() => {
    localStorage.setItem(STORE, JSON.stringify({ ...load(), demoKey, sendDefinitionId, to, individualId }));
  }, [demoKey, sendDefinitionId, to, individualId]);

  let contentError = null;
  let content = {};
  try { content = contentText.trim() ? JSON.parse(contentText) : {}; } catch (e) { contentError = e.message; }
  const attributes = Object.keys(content).length ? { $content: content } : {};

  const post = async (path, body) => {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(demoKey ? { 'x-demo-key': demoKey } : {}) },
      body: JSON.stringify(body),
    });
    return { proxyStatus: res.status, ...(await res.json()) };
  };

  const send = async () => {
    if (sending) return;
    setSending(true);
    const at = new Date().toLocaleTimeString();
    try {
      const data = await post('/api/rcs/send', { sendDefinitionId, to, individualId, attributes, messageId });
      setLog((l) => [{ at, messageId, ...data }, ...l]);
      // Retryable failures keep the same messageId; anything else gets a fresh one for the next message.
      if (!(data.status === 429 || data.status === 503 || data.response?.reasonCode === 'RETRYABLE_SEND_FAILED')) setMessageId(uuid());
    } catch (e) {
      setLog((l) => [{ at, messageId, error: e.message }, ...l]);
    } finally {
      setSending(false);
    }
  };

  // Executive view: always the IROP card to the demo phone, regardless of what the console below is set to.
  const triggerDelay = async () => {
    setTimeout(() => toPhoneSim('delay'), 5200); // lands on the simulator with the board's last step
    const p = PRESETS[FIRST];
    const id = uuid();
    const at = new Date().toLocaleTimeString();
    try {
      const data = await post('/api/rcs/send', { sendDefinitionId: p.def, to: '', individualId: '', attributes: { $content: p.content }, messageId: id });
      setLog((l) => [{ at, messageId: id, ...data }, ...l]);
      const ok = data.response?.status === 'SUCCESS';
      const why = data.response?.reason || data.response?.reasonCode || (Array.isArray(data.response) && data.response[0]?.message) || data.error || `HTTP ${data.status ?? data.proxyStatus}`;
      return ok
        ? { ok, text: 'Sent to Maya’s phone over RCS: the delay, the waiver, and a held flight, with one-tap options. Amy picks up from her first reply.' }
        : { ok, text: `${why}. Open Behind the scenes below for the full response.` };
    } catch (e) {
      setLog((l) => [{ at, messageId: id, error: e.message }, ...l]);
      return { ok: false, text: `${e.message}. Check the server and try again.` };
    }
  };

  const useDefault = !to && !individualId && Boolean(cfg?.defaultRecipient);
  const recipientOk = useDefault || (/^\+[1-9]\d{7,14}$/.test(to) && /^Individual__dlm\/.+/.test(individualId));
  const ready = cfg?.configured && /^539\w{12,15}$/.test(sendDefinitionId) && recipientOk && !contentError
    && (useDefault || !cfg?.keyRequired || demoKey);

  return (
    <div className="bg-slate-50">
      <DelayTrigger
        ready={Boolean(cfg?.configured && cfg?.defaultRecipient)}
        onTrigger={triggerDelay}
        onReset={() => toPhoneSim('reset')}
        statusNote={cfg == null ? 'Checking the messaging server…' : cfg.configured ? 'No demo phone is set on the server.' : (cfg.error || 'The server is missing Salesforce credentials.')}
      />
      <details className="dt-tech">
      <summary>Behind the scenes: Marketing Cloud Direct Send console</summary>
      <div className="max-w-5xl mx-auto px-4 pt-4">
        <div className="flex items-baseline justify-between mb-1">
          <h1 className="text-2xl font-semibold text-slate-900">RCS Direct Send</h1>
          <span className={`text-sm ${cfg?.configured ? 'text-green-700' : 'text-red-700'}`}>
            {cfg == null ? 'Checking server…' : cfg.configured ? `Server ready → ${cfg.base}` : (cfg.error || 'Server is missing Salesforce credentials')}
          </span>
        </div>
        <p className="text-sm text-slate-600 mb-6">
          Every send is a real message. Cards, media and chips come from the CMS content linked to the send definition.
        </p>

        <div className="grid md:grid-cols-2 gap-6">
          <section className="bg-white rounded-lg shadow-sm p-5 space-y-4">
            <Field label="Send definition ID" hint="Starts with 539">
              <input className="input" value={sendDefinitionId} onChange={(e) => setSendDefinitionId(e.target.value.trim())} placeholder="539…" />
            </Field>
            <Field label="Phone (E.164)" hint={cfg?.defaultRecipient ? `Leave blank for the demo phone ${cfg.defaultRecipient}` : 'Use a phone you control'}>
              <input className="input" value={to} onChange={(e) => setTo(e.target.value.replace(/[^\d+]/g, ''))} placeholder={cfg?.defaultRecipient ? `Demo phone ${cfg.defaultRecipient}` : '+14155550100'} />
            </Field>
            <Field label="Individual ID" hint={cfg?.defaultRecipient ? 'Leave blank for the demo profile' : 'Data 360 Individual__dlm/{id}'}>
              <input className="input" value={individualId} onChange={(e) => setIndividualId(e.target.value.trim())} placeholder={cfg?.defaultRecipient ? 'Demo profile (Maya)' : 'Individual__dlm/…'} />
            </Field>
            {cfg?.keyRequired && !useDefault && (
              <Field label="Demo key" hint="Only needed for a phone other than the demo phone">
                <input className="input" type="password" value={demoKey} onChange={(e) => setDemoKey(e.target.value)} />
              </Field>
            )}
          </section>

          <section className="bg-white rounded-lg shadow-sm p-5 flex flex-col">
            <Field label="Message ($content)" hint="Picking a message also sets its send definition">
              <div className="flex flex-wrap gap-2 mb-2">
                {Object.keys(PRESETS).map((name) => (
                  <button key={name} type="button" onClick={() => { setPreset(name); setSendDefinitionId(PRESETS[name].def); setContentText(JSON.stringify(PRESETS[name].content, null, 2)); }}
                    className={`text-xs px-2 py-1 rounded border ${preset === name ? 'bg-[#0078D2] text-white border-[#0078D2]' : 'bg-white text-slate-700 border-slate-300'}`}>
                    {name}
                  </button>
                ))}
              </div>
              {PRESETS[preset] && (
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="text-xs text-slate-500">Image</span>
                  {Object.entries({ original: PRESETS[preset].def, ...PRESETS[preset].images }).map(([label, def]) => (
                    <button key={label} type="button" onClick={() => setSendDefinitionId(def)}
                      className={`text-xs px-2 py-0.5 rounded-full border ${sendDefinitionId === def ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-300'}`}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
              <textarea className="input font-mono text-xs h-44" value={contentText} onChange={(e) => setContentText(e.target.value)} />
              {contentError && <p className="text-xs text-red-700 mt-1">{contentError}</p>}
            </Field>
            <p className="text-xs text-slate-500 mt-3 break-all">messageId {messageId}</p>
            <div className="flex gap-2 mt-2">
              <button type="button" disabled={!ready || sending} onClick={send}
                className="flex-1 bg-[#0078D2] disabled:bg-slate-300 text-white font-medium rounded py-2">
                {sending ? 'Sending…' : 'Send RCS'}
              </button>
              <button type="button" onClick={() => setMessageId(uuid())} className="px-3 text-sm border border-slate-300 rounded text-slate-700">
                New ID
              </button>
            </div>
          </section>
        </div>

        <section className="mt-6">
          <h2 className="text-sm font-medium text-slate-800 mb-2">Results</h2>
          {log.length === 0 && <p className="text-sm text-slate-500">Nothing sent yet.</p>}
          <div className="space-y-3">{log.map((entry, i) => <Result key={i} entry={entry} />)}</div>
        </section>

        <CreateDefinition post={post} onCreated={setSendDefinitionId} />
      </div>
      </details>
      <style>{`.input{width:100%;border:1px solid #cbd5e1;border-radius:6px;padding:8px 10px;font-size:14px}.input:focus{outline:2px solid #0078D2;outline-offset:-1px}`}</style>
    </div>
  );
}

function CreateDefinition({ post, onCreated }) {
  const [def, setDef] = useState({
    name: 'aa-connection-at-risk-rcs@1.0.0',
    senderId: '',
    managedContentKey: '',
    communicationSubscription: '',
    messagePurpose: 'TRANSACTIONAL',
    messageSendTiming: 'Anytime',
    dataSpaceName: 'default',
  });
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setDef({ ...def, [k]: e.target.value });

  const create = async () => {
    setBusy(true);
    try {
      const data = await post('/api/rcs/send-definition', def);
      setResult(data);
      if (data.response?.sendDefinitionId) onCreated(data.response.sendDefinitionId);
    } catch (e) {
      setResult({ error: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <details className="mt-8 bg-white rounded-lg shadow-sm p-5">
      <summary className="text-sm font-medium text-slate-800 cursor-pointer">Create a send definition (one-time setup)</summary>
      <div className="grid md:grid-cols-2 gap-4 mt-4">
        <Field label="Name" hint="Required"><input className="input" value={def.name} onChange={set('name')} /></Field>
        <Field label="Sender ID" hint="Active RCS Messaging Channel, 0Mj…"><input className="input" value={def.senderId} onChange={set('senderId')} /></Field>
        <Field label="CMS content key" hint="Published sfdc_cms__rcs content"><input className="input" value={def.managedContentKey} onChange={set('managedContentKey')} /></Field>
        <Field label="Communication subscription" hint="Required, by name"><input className="input" value={def.communicationSubscription} onChange={set('communicationSubscription')} /></Field>
        <Field label="Message purpose">
          <select className="input" value={def.messagePurpose} onChange={set('messagePurpose')}>
            <option>TRANSACTIONAL</option><option>PROMOTIONAL</option>
          </select>
        </Field>
        <Field label="Send timing">
          <select className="input" value={def.messageSendTiming} onChange={set('messageSendTiming')}>
            <option>Anytime</option><option>NotDuringActiveSession</option><option>NotDuringOpenSession</option>
          </select>
        </Field>
        <Field label="Data space"><input className="input" value={def.dataSpaceName} onChange={set('dataSpaceName')} /></Field>
      </div>
      <button type="button" disabled={busy || !def.name || !def.senderId || !def.communicationSubscription} onClick={create}
        className="mt-4 bg-slate-800 disabled:bg-slate-300 text-white text-sm rounded px-4 py-2">
        {busy ? 'Creating…' : 'Create send definition'}
      </button>
      {result && (
        <pre className="text-xs bg-slate-50 p-2 mt-3 overflow-auto">
          {result.response?.sendDefinitionId ? `Created ${result.response.sendDefinitionId} (filled in above)\n\n` : ''}
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </details>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="flex justify-between text-sm font-medium text-slate-800 mb-1">
        {label}{hint && <span className="text-xs font-normal text-slate-500">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function Result({ entry }) {
  const r = entry.response && typeof entry.response === 'object' && !Array.isArray(entry.response) ? entry.response : null;
  const accepted = r?.status === 'SUCCESS';
  const errors = Array.isArray(entry.response) ? entry.response : null; // platform errors come back as an array
  return (
    <div className={`bg-white rounded-lg shadow-sm p-4 border-l-4 ${accepted ? 'border-green-500' : 'border-red-500'}`}>
      <div className="flex justify-between text-sm">
        <span className="font-medium">
          {entry.error ? `Error: ${entry.error}` : `HTTP ${entry.status}`}{entry.ms != null && ` · ${entry.ms} ms`}
          {r?.status && ` · ${r.status}`}{r?.to && ` → ${r.to}`}
        </span>
        <span className="text-slate-500">{entry.at}</span>
      </div>
      {r?.status === 'FAIL' && <p className="text-sm text-red-700 mt-1">{r.reasonCode}{r.reason && `: ${r.reason}`}</p>}
      {errors && errors.map((e, i) => <p key={i} className="text-sm text-red-700 mt-1">{e.errorCode && `${e.errorCode}: `}{e.message}</p>)}
      {accepted && (
        <p className="text-xs text-slate-500 mt-1">
          Accepted by the channel{r.properties?.deliveryId && ` (delivery ${r.properties.deliveryId})`}. That doesn't confirm the phone received it.
        </p>
      )}
      <details className="mt-2">
        <summary className="text-xs text-slate-500 cursor-pointer">Request and response</summary>
        <pre className="text-xs bg-slate-50 p-2 mt-1 overflow-auto">{JSON.stringify({ url: entry.url, sent: entry.sent, response: entry.response }, null, 2)}</pre>
      </details>
    </div>
  );
}
