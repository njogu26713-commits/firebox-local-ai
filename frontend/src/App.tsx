import { useEffect, useState } from 'react';
import { Activity, ArrowDown, ArrowUpRight, Bot, ChevronDown, CircleHelp, Command, FileText, FolderKanban, Gauge, Globe2, History, Menu, MessageSquareText, Plus, ScanSearch, Search, Shield, ShieldAlert, TerminalSquare, Wrench, X } from 'lucide-react';

type Model = { name: string };
type Message = { role: 'user' | 'assistant'; content: string };
type Health = { ollama: boolean; mongodb: boolean; status: string };
const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000';

export default function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [models, setModels] = useState<Model[]>([]);
  const [model, setModel] = useState('qwen3:4b');
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState('');
  const [showScope, setShowScope] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [notice, setNotice] = useState('');

  async function refresh() {
    try {
      const [h, m] = await Promise.all([fetch(`${API}/api/health`), fetch(`${API}/api/models`)]);
      if (h.ok) setHealth(await h.json()); else setHealth(null);
      if (m.ok) { const data = await m.json(); setModels(data.models || []); if (data.selected) setModel(data.selected); }
    } catch { setHealth(null); setModels([]); }
  }
  useEffect(() => { void refresh(); const timer = window.setInterval(() => void refresh(), 30000); return () => window.clearInterval(timer); }, []);

  async function send() {
    const text = draft.trim();
    if (!text || busy) return;
    setDraft(''); setMessages(items => [...items, { role: 'user', content: text }]); setBusy(true); setNotice('');
    try {
      const response = await fetch(`${API}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text, model, conversation_id: conversationId }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Local AI request failed.');
      setConversationId(data.conversation_id); setMessages(items => [...items, { role: 'assistant', content: data.answer }]);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not reach local API.'); }
    finally { setBusy(false); }
  }

  async function startAssessment() {
    if (!target.trim()) return;
    if (!authorized) { setNotice('Confirm you own this target or have written authorization before continuing.'); return; }
    try {
      const response = await fetch(`${API}/api/assessments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ domain: target.trim(), authorization_confirmed: authorized }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not create assessment.');
      setNotice(`Assessment created for ${data.domain}. No tests have been run.`); setShowScope(false);
    } catch (error) { setNotice(error instanceof Error ? error.message : 'Could not reach local API.'); }
  }

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Shield size={20} strokeWidth={2.4}/><span/></div><div><b>FIREBOX</b><small>LOCAL AI WORKSTATION</small></div><button className="icon-button close-nav" aria-label="Close menu"><X size={18}/></button></div>
      <button className="new-chat" onClick={() => { setMessages([]); setConversationId(null); setNotice(''); }}><Plus size={16}/> New conversation <kbd>⌘ K</kbd></button>
      <div className="nav-label">WORKSPACE</div>
      <nav className="nav-list">
        <a className="active" href="#chat"><MessageSquareText/><span>AI Assistant</span><span className="nav-hot"/></a>
        <a href="#assessments"><FolderKanban/><span>Assessments</span></a>
        <a href="#recon"><ScanSearch/><span>Reconnaissance</span></a>
        <a href="#osint"><Globe2/><span>OSINT Research</span></a>
        <a href="#findings"><ShieldAlert/><span>Findings</span><em>0</em></a>
        <a href="#reports"><FileText/><span>Reports</span></a>
      </nav>
      <div className="nav-label tools-label">SYSTEM</div>
      <nav className="nav-list"><a href="#tools"><Wrench/><span>Installed tools</span></a><a href="#settings"><Gauge/><span>Diagnostics</span></a></nav>
      <div className="side-bottom"><div className="local-card"><div className="local-top"><span className="live-dot"/> LOCAL RUNTIME <span className="local-state">{health?.status ? 'CONNECTED' : 'CHECKING'}</span></div><div className="runtime-row"><span>Ollama</span><b className={health?.ollama ? 'up' : 'down'}>{health?.ollama ? 'READY' : 'OFFLINE'}</b></div><div className="runtime-row"><span>MongoDB</span><b className={health?.mongodb ? 'up' : 'down'}>{health?.mongodb ? 'READY' : 'OFFLINE'}</b></div></div><div className="profile"><div className="avatar">FB</div><div><b>Local workspace</b><small>Private · This device</small></div><ChevronDown size={15}/></div></div>
    </aside>

    <main className="main" id="chat">
      <header className="topbar"><button className="icon-button mobile-menu" aria-label="Open navigation"><Menu size={18}/></button><div className="breadcrumbs"><span>Workspace</span><span className="slash">/</span><b>AI Assistant</b></div><div className="top-actions"><div className="privacy-tag"><span/> LOCAL ONLY</div><button className="icon-button" aria-label="Search"><Search size={17}/></button><button className="help-button"><CircleHelp size={16}/> Help</button></div></header>
      <div className="content">
        <div className="page-heading"><div><div className="eyebrow"><span className="orange-line"/> FIREBOX CONSOLE <span className="dot-sep">/</span> SESSION 01</div><h1>Security, with context.</h1><p>Investigate authorized targets with your local AI and a transparent toolchain.</p></div><button className="history-button"><History size={16}/> History <ChevronDown size={14}/></button></div>
        <div className="workbench">
          <section className="chat-panel">
            <div className="chat-head"><div className="ai-symbol"><Bot size={19}/></div><div className="model-control"><span className="model-name">{model}</span><span className="model-state"><i/> {models.some(item => item.name === model) ? 'LOCAL MODEL' : 'MODEL UNAVAILABLE'}</span><select aria-label="Select Ollama model" value={model} onChange={e => setModel(e.target.value)}>{models.length === 0 && <option value={model}>{model} · unavailable</option>}{models.filter(item => item.name !== model).map(item => <option key={item.name} value={item.name}>{item.name}</option>)}</select></div><span className="secure-label"><Shield size={13}/> PRIVATE SESSION</span></div>
            <div className="messages">
              {messages.length === 0 ? <div className="welcome"><div className="welcome-mark"><Shield size={34}/><span/></div><div className="welcome-kicker">LOCAL AI / SESSION READY</div><h2>Your investigation<br/>starts with a question.</h2><p>Ask anything—or define an authorized target to begin a scoped assessment.</p><div className="suggestions"><button onClick={() => setDraft('Check my local Ollama and MongoDB connection status.')}>Check my local runtime <ArrowUpRight size={14}/></button><button onClick={() => setShowScope(true)}>Scope an authorized target <ArrowUpRight size={14}/></button></div></div> : <div className="message-list">{messages.map((item, i) => <div key={`${i}-${item.role}`} className={`message ${item.role}`}><div className="message-avatar">{item.role === 'assistant' ? <Bot size={15}/> : 'YOU'}</div><div><span className="message-role">{item.role === 'assistant' ? 'FIREBOX AI' : 'YOU'}</span><p>{item.content}</p></div></div>)}{busy && <div className="working"><span className="live-dot"/> Waiting for local model…</div>}</div>}
            </div>
            {notice && <div className="notice" role="status">{notice}</div>}
            <div className="composer"><div className="composer-wrap"><textarea aria-label="Message Firebox AI" value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }} placeholder="Ask Firebox anything…" rows={2}/><div className="composer-tools"><span><Command size={12}/> Enter to send <span className="muted">· Shift + Enter for new line</span></span><div className="composer-buttons"><button className="attach-button" aria-label="Attach file"><Plus size={16}/></button><button className="send-button" disabled={!draft.trim() || busy} onClick={() => void send()} aria-label="Send message">{busy ? <span className="spinner"/> : <ArrowUpRight size={17}/>}</button></div></div></div><div className="composer-foot"><span><span className="live-dot"/> Inference stays on this machine</span><span>Responses depend on your installed model</span></div></div>
          </section>
          <aside className="context-panel"><div className="context-title"><span>ENGAGEMENT CONTEXT</span><button className="icon-button" aria-label="More context"><ChevronDown size={15}/></button></div><div className="target-card"><div className="target-icon"><Globe2 size={17}/></div><span className="field-label">ACTIVE TARGET</span><div className="target-name">{target || 'No target selected'}</div><div className="target-sub">{target ? 'Scope not assessed' : 'Assessment scope required'}</div><button className="scope-button" onClick={() => setShowScope(true)}><Plus size={14}/> Define scope</button></div>
            <div className="context-section"><div className="section-title">ASSESSMENT STATUS <span className="idle-badge"><i/> IDLE</span></div><div className="empty-state"><div className="empty-glyph"><Activity size={18}/></div><span>No active assessment</span><small>Confirm a target before testing begins.</small></div></div>
            <div className="context-section"><div className="section-title">FINDINGS OVERVIEW <button className="text-link">View all <ArrowUpRight size={12}/></button></div><div className="finding-row"><span className="severity-dot critical"/> Critical <b>0</b></div><div className="finding-row"><span className="severity-dot high"/> High <b>0</b></div><div className="finding-row"><span className="severity-dot medium"/> Medium <b>0</b></div><div className="finding-row"><span className="severity-dot low"/> Low <b>0</b></div></div>
            <div className="context-section activity-section"><div className="section-title">RECENT ACTIVITY <button className="icon-button" aria-label="Activity options"><ChevronDown size={14}/></button></div><div className="activity-empty"><TerminalSquare size={17}/><span>Nothing executed yet.</span></div></div>
            <div className="scope-note"><Shield size={14}/><span>Only test systems you own or have written authorization to assess.</span></div>
          </aside>
        </div>
        <footer className="page-foot"><span><span className="live-dot"/> LOCAL ENVIRONMENT</span><span>FIREBOX LOCAL AI <span className="foot-version">v0.1.0</span></span><span>Authorized testing only</span></footer>
      </div>
    </main>
    {showScope && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowScope(false); }}><section className="scope-modal" role="dialog" aria-modal="true" aria-labelledby="scope-title"><div className="modal-top"><div className="target-icon"><Globe2 size={17}/></div><button className="icon-button" onClick={() => setShowScope(false)} aria-label="Close"><X size={18}/></button></div><div className="eyebrow">ASSESSMENT SETUP</div><h2 id="scope-title">Define your target.</h2><p>Only continue with a website you own or are explicitly authorized to test. Starting here creates a scoped assessment—it does not launch scans.</p><label className="field-label" htmlFor="target-domain">TARGET DOMAIN</label><input id="target-domain" placeholder="example.com" value={target} onChange={e => setTarget(e.target.value)}/><label className="check-row"><input type="checkbox" checked={authorized} onChange={e => setAuthorized(e.target.checked)}/><span>I own this target or have written authorization to assess it.</span></label><button className="scope-submit" onClick={() => void startAssessment()} disabled={!target.trim() || !authorized}>Create scoped assessment <ArrowDown size={15}/></button><small className="scope-footnote"><Shield size={12}/> No tests are performed until a later, explicit action.</small></section></div>}
  </div>;
}
