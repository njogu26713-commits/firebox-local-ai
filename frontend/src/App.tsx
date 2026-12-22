import { useEffect, useState } from 'react';
import { Activity, ArrowDown, ArrowUpRight, Bot, ChevronDown, CircleHelp, Command, FileText, FolderKanban, Gauge, Globe2, Menu, MessageSquareText, Plus, ScanSearch, Shield, ShieldAlert, TerminalSquare, Wrench, X } from 'lucide-react';

type Model = { name: string };
type Message = { role: 'user' | 'assistant'; content: string };
type Health = { ollama: boolean; mongodb: boolean; status: string };
const API = import.meta.env.VITE_API_URL || '';
const pages = [
  { id: 'chat', title: 'AI Assistant', description: 'Private conversations with your locally installed language model.', icon: MessageSquareText },
  { id: 'assessments', title: 'Assessments', description: 'Create an authorized assessment scope. Running tests is not implemented.', icon: FolderKanban },
  { id: 'recon', title: 'Reconnaissance', description: 'Passive and active reconnaissance workflows are not implemented yet.', icon: ScanSearch },
  { id: 'osint', title: 'OSINT Research', description: 'OSINT collection and source enrichment are not implemented yet.', icon: Globe2 },
  { id: 'findings', title: 'Findings', description: 'Finding storage, review, and severity data are not implemented yet.', icon: ShieldAlert },
  { id: 'reports', title: 'Reports', description: 'Report generation and exports are not implemented yet.', icon: FileText },
  { id: 'tools', title: 'Installed Tools', description: 'Tool inventory and verification are not implemented yet.', icon: Wrench },
  { id: 'settings', title: 'Diagnostics', description: 'Live status for the local API dependencies and available AI models.', icon: Gauge },
];
const conversationKey = 'firebox-conversation-id';

export default function App() {
  const [health, setHealth] = useState<Health | null>(null);
  const [models, setModels] = useState<Model[]>([]);
  const [model, setModel] = useState('qwen3:4b');
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(() => localStorage.getItem(conversationKey));
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState('');
  const [showScope, setShowScope] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [notice, setNotice] = useState('');
  const [route, setRoute] = useState(() => (location.hash.slice(1) || 'chat'));
  const [modelsError, setModelsError] = useState('');
  const [assessmentNotice, setAssessmentNotice] = useState('');
  const [pageData, setPageData] = useState<any>(null);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    const onHash = () => setRoute(location.hash.slice(1) || 'chat');
    window.addEventListener('hashchange', onHash);
    if (!location.hash) location.hash = '#chat';
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  async function refresh() {
    try {
      const [h, m] = await Promise.all([fetch(`${API}/api/health`), fetch(`${API}/api/models`)]);
      if (h.ok) setHealth(await h.json()); else setHealth(null);
      if (m.ok) { const data = await m.json(); setModels(data.models || []); if (data.selected) setModel(data.selected); setModelsError(''); }
      else { const data = await m.json().catch(() => ({})); setModels([]); setModelsError(data.detail || `Models endpoint returned ${m.status}.`); }
    } catch { setHealth(null); setModels([]); setModelsError('Cannot reach the local API.'); }
  }
  useEffect(() => { void refresh(); const timer = window.setInterval(() => void refresh(), 30000); return () => window.clearInterval(timer); }, []);
  useEffect(() => {
    const endpoint: Record<string, string> = { assessments: '/api/assessments', findings: '/api/findings', reports: '/api/reports', tools: '/api/tools', settings: '/api/diagnostics' };
    const path = endpoint[route];
    setPageData(null); setPageError('');
    if (!path) return;
    let active = true;
    fetch(`${API}${path}`).then(async response => { const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.detail || `Request failed (${response.status})`); return data; })
      .then(data => { if (active) setPageData(data); }).catch(error => { if (active) setPageError(error instanceof Error ? error.message : 'Local API request failed.'); });
    return () => { active = false; };
  }, [route]);
  useEffect(() => { if (conversationId) localStorage.setItem(conversationKey, conversationId); else localStorage.removeItem(conversationKey); }, [conversationId]);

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
    if (!target.trim() || !authorized) return;
    setAssessmentNotice('Creating scoped assessment…');
    try {
      const response = await fetch(`${API}/api/assessments`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ domain: target.trim(), authorization_confirmed: authorized }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not create assessment.');
      setAssessmentNotice(`Scope created for ${data.domain} (ID ${data.id}, status: ${data.status}). No tests have been run.`); setShowScope(false);
    } catch (error) { setAssessmentNotice(error instanceof Error ? error.message : 'Could not reach local API.'); }
  }

  const current = pages.find(page => page.id === route) || pages[0];
  const PageIcon = current.icon;
  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Shield size={20} strokeWidth={2.4}/><span/></div><div><b>FIREBOX</b><small>LOCAL AI WORKSTATION</small></div><button className="icon-button close-nav" aria-label="Close menu"><X size={18}/></button></div>
      <button className="new-chat" onClick={() => { setMessages([]); setConversationId(null); setNotice(''); location.hash = '#chat'; }}><Plus size={16}/> New conversation <kbd>⌘ K</kbd></button>
      <div className="nav-label">WORKSPACE</div>
      <nav className="nav-list">{pages.slice(0, 6).map(page => { const Icon = page.icon; return <a key={page.id} className={route === page.id ? 'active' : ''} href={`#${page.id}`} aria-current={route === page.id ? 'page' : undefined}><Icon/><span>{page.title}</span>{route === page.id && <span className="nav-hot"/>}</a>; })}</nav>
      <div className="nav-label tools-label">SYSTEM</div>
      <nav className="nav-list">{pages.slice(6).map(page => { const Icon = page.icon; return <a key={page.id} className={route === page.id ? 'active' : ''} href={`#${page.id}`} aria-current={route === page.id ? 'page' : undefined}><Icon/><span>{page.title}</span></a>; })}</nav>
      <div className="side-bottom"><div className="local-card"><div className="local-top"><span className="live-dot"/> LOCAL RUNTIME <span className="local-state">{health?.status === 'ok' ? 'READY' : health?.status === 'degraded' ? 'DEGRADED' : 'UNAVAILABLE'}</span></div><div className="runtime-row"><span>Ollama</span><b className={health?.ollama ? 'up' : 'down'}>{health?.ollama ? 'READY' : 'OFFLINE'}</b></div><div className="runtime-row"><span>MongoDB</span><b className={health?.mongodb ? 'up' : 'down'}>{health?.mongodb ? 'READY' : 'OFFLINE'}</b></div></div><div className="profile"><div className="avatar">FB</div><div><b>Local workspace</b><small>Private · This device</small></div><ChevronDown size={15}/></div></div>
    </aside>

    <main className="main">
      <header className="topbar"><button className="icon-button mobile-menu" aria-label="Open navigation"><Menu size={18}/></button><div className="breadcrumbs"><span>Workspace</span><span className="slash">/</span><b>{current.title}</b></div><div className="top-actions"><div className="privacy-tag"><span/> LOCAL ONLY</div><span className="help-button"><CircleHelp size={16}/> Help</span></div></header>
      <div className="content">
        {route === 'chat' ? <>
          <div className="page-heading"><div><div className="eyebrow"><span className="orange-line"/> FIREBOX CONSOLE <span className="dot-sep">/</span> SESSION</div><h1>Security, with context.</h1><p>Investigate authorized targets with your local AI and a transparent toolchain.</p></div><span className="history-button"><TerminalSquare size={14}/> Conversation ID: {conversationId ? conversationId.slice(0, 8) : 'not started'}</span></div>
          <div className="workbench"><section className="chat-panel">
            <div className="chat-head"><div className="ai-symbol"><Bot size={19}/></div><div className="model-control"><span className="model-name">{model}</span><span className="model-state"><i/> {models.some(item => item.name === model) ? 'LOCAL MODEL' : 'MODEL UNAVAILABLE'}</span><select aria-label="Select Ollama model" value={model} onChange={e => setModel(e.target.value)}>{models.length === 0 && <option value={model}>{model} · unavailable</option>}{models.filter(item => item.name !== model).map(item => <option key={item.name} value={item.name}>{item.name}</option>)}</select></div><span className="secure-label"><Shield size={13}/> PRIVATE SESSION</span></div>
            <div className="messages">{messages.length === 0 ? <div className="welcome"><div className="welcome-mark"><Shield size={34}/><span/></div><div className="welcome-kicker">LOCAL AI / SESSION READY</div><h2>Your investigation<br/>starts with a question.</h2><p>Ask your local model a question, or define an authorized scope. Assessment creation does not run tests.</p><div className="suggestions"><button onClick={() => location.hash = '#settings'}>Check local runtime <ArrowUpRight size={14}/></button><button onClick={() => setShowScope(true)}>Scope an authorized target <ArrowUpRight size={14}/></button></div></div> : <div className="message-list">{messages.map((item, i) => <div key={`${i}-${item.role}`} className={`message ${item.role}`}><div className="message-avatar">{item.role === 'assistant' ? <Bot size={15}/> : 'YOU'}</div><div><span className="message-role">{item.role === 'assistant' ? 'FIREBOX AI' : 'YOU'}</span><p>{item.content}</p></div></div>)}{busy && <div className="working"><span className="live-dot"/> Waiting for local model…</div>}</div>}</div>
            {notice && <div className="notice" role="status">{notice}</div>}
            <div className="composer"><div className="composer-wrap"><textarea aria-label="Message Firebox AI" value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }} placeholder="Ask Firebox anything…" rows={2}/><div className="composer-tools"><span><Command size={12}/> Enter to send <span className="muted">· Shift + Enter for new line</span></span><div className="composer-buttons"><button className="send-button" disabled={!draft.trim() || busy || !models.some(item => item.name === model)} onClick={() => void send()} aria-label="Send message">{busy ? <span className="spinner"/> : <ArrowUpRight size={17}/>}</button></div></div></div><div className="composer-foot"><span><span className="live-dot"/> Inference stays on this machine</span><span>Responses depend on your installed model</span></div></div>
          </section><aside className="context-panel"><div className="context-title"><span>ENGAGEMENT CONTEXT</span></div><div className="target-card"><div className="target-icon"><Globe2 size={17}/></div><span className="field-label">ACTIVE TARGET</span><div className="target-name">{target || 'No target selected'}</div><div className="target-sub">{target ? 'Scope not assessed' : 'Assessment scope required'}</div><button className="scope-button" onClick={() => setShowScope(true)}><Plus size={14}/> Define scope</button></div><div className="context-section"><div className="section-title">ASSESSMENT STATUS <span className="idle-badge"><i/> NOT RUNNING</span></div><div className="empty-state"><div className="empty-glyph"><Activity size={18}/></div><span>No assessment activity</span><small>Only scope creation is currently available.</small></div></div><div className="context-section"><div className="section-title">FINDINGS</div><div className="empty-state"><span>No findings data available</span><small>Finding collection is not implemented.</small></div></div><div className="scope-note"><Shield size={14}/><span>Only test systems you own or have written authorization to assess.</span></div></aside></div>
        </> : <>
          <div className="page-heading"><div><div className="eyebrow"><span className="orange-line"/> FIREBOX CONSOLE <span className="dot-sep">/</span> {current.title.toUpperCase()}</div><h1>{current.title}</h1><p>{current.description}</p></div></div>
          {['settings','assessments','findings','reports','tools'].includes(route) ? <section className="route-card"><div className="route-card-head"><div className="target-icon"><PageIcon size={17}/></div><div><h2>{current.title}</h2><p>{current.description}</p></div>{route === 'assessments' && <button className="scope-button refresh-button" onClick={() => setShowScope(true)}><Plus size={14}/> Create scope</button>}</div>{pageError && <div className="notice" role="status">{pageError}</div>}{assessmentNotice && route === 'assessments' && <div className="notice" role="status">{assessmentNotice}</div>}{pageData ? route === 'settings' ? <><div className="diagnostic-grid"><div><span>Operating system</span><b>{pageData.os?.system || 'Unavailable'} {pageData.os?.release || ''}</b></div><div><span>Python</span><b>{pageData.python?.version || 'Unavailable'}</b></div><div><span>Node.js</span><b>{pageData.node?.version || 'Not detected'}</b></div><div><span>MongoDB</span><b className={pageData.services?.mongodb ? 'up' : 'down'}>{pageData.services?.mongodb ? 'Ready' : 'Offline'}</b></div><div><span>Ollama</span><b className={pageData.services?.ollama ? 'up' : 'down'}>{pageData.services?.ollama ? 'Ready' : 'Offline'}</b></div><div><span>Disk free</span><b>{pageData.disk?.free_bytes ? `${(pageData.disk.free_bytes / 1073741824).toFixed(1)} GB` : 'Unavailable'}</b></div></div><h3>Installed local models</h3>{models.length ? <ul className="model-list">{models.map(item => <li key={item.name}>{item.name}{item.name === model && <span>SELECTED</span>}</li>)}</ul> : <div className="empty-state"><span>{modelsError || 'No Ollama models detected.'}</span></div>}</> : route === 'tools' ? <ul className="model-list">{(pageData.items || []).map((item: any) => <li key={item.name}>{item.name}<span className={item.available ? 'up' : 'down'}>{item.available ? 'INSTALLED' : 'NOT FOUND'}</span></li>)}</ul> : <><p className="data-total">{pageData.total} records</p>{pageData.items?.length ? <ul className="model-list">{pageData.items.map((item: any) => <li key={item.id}>{item.domain || item.title || item.name || item.id}<span>{item.status || item.severity || item.created_at || ''}</span></li>)}</ul> : <div className="empty-state"><span>No {route} records found.</span><small>This result came from the local database.</small></div>}</> : !pageError && <div className="empty-state"><span>Loading live data…</span></div>}</section> : <section className="route-card unavailable-card"><div className="route-card-head"><div className="target-icon"><PageIcon size={17}/></div><div><h2>{current.title}: unavailable</h2><p>{current.description}</p></div></div><div className="unavailable-callout"><span className="status-label">NOT IMPLEMENTED</span><p>This section has no working backend endpoint. No placeholder data or actions are shown.</p></div></section>}
        </>}
        <footer className="page-foot"><span><span className="live-dot"/> LOCAL ENVIRONMENT</span><span>FIREBOX LOCAL AI <span className="foot-version">v0.1.0</span></span><span>Authorized testing only</span></footer>
      </div>
    </main>
    {showScope && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setShowScope(false); }}><section className="scope-modal" role="dialog" aria-modal="true" aria-labelledby="scope-title"><div className="modal-top"><div className="target-icon"><Globe2 size={17}/></div><button className="icon-button" onClick={() => setShowScope(false)} aria-label="Close"><X size={18}/></button></div><div className="eyebrow">ASSESSMENT SETUP</div><h2 id="scope-title">Define your target.</h2><p>Only continue with a website you own or are explicitly authorized to test. Starting here creates a scoped assessment—it does not launch scans.</p><label className="field-label" htmlFor="target-domain">TARGET DOMAIN</label><input id="target-domain" placeholder="example.com" value={target} onChange={e => setTarget(e.target.value)}/><label className="check-row"><input type="checkbox" checked={authorized} onChange={e => setAuthorized(e.target.checked)}/><span>I own this target or have written authorization to assess it.</span></label><button className="scope-submit" onClick={() => void startAssessment()} disabled={!target.trim() || !authorized}>Create scoped assessment <ArrowDown size={15}/></button><small className="scope-footnote"><Shield size={12}/> No tests are performed until a later, explicit action.</small></section></div>}
  </div>;
}
