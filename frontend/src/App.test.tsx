import { afterEach, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import App from './App';

let root: Root | undefined;
afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

it('provides navigable requested sections and clearly labels unimplemented pages', async () => {
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => new Response(
    String(input).endsWith('/api/health')
      ? JSON.stringify({ status: 'ok', ollama: false, mongodb: false })
      : JSON.stringify({ models: [], selected: 'qwen3:4b' }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  )));
  const container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  await act(async () => { root?.render(<App />); await Promise.resolve(); });

  const routes = ['chat', 'assessments', 'recon', 'osint', 'findings', 'reports', 'tools', 'settings'];
  for (const route of routes) expect(container.querySelector(`a[href="#${route}"]`)).not.toBeNull();
  await act(async () => { window.location.hash = '#recon'; window.dispatchEvent(new HashChangeEvent('hashchange')); });
  expect(container.textContent).toContain('Reconnaissance: unavailable');
  expect(container.textContent).toContain('NOT IMPLEMENTED');
});
