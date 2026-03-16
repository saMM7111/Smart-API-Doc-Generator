function App() {
  const [spec, setSpec] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);
  const [inputMode, setInputMode] = React.useState('local');
  const [serverUrl, setServerUrl] = React.useState('http://localhost:3001');
  const [publicSpecUrl, setPublicSpecUrl] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [activeTag, setActiveTag] = React.useState('__overview__');
  const [proxyTarget, setProxyTarget] = React.useState('http://localhost:8080');
  const [proxyPort, setProxyPort] = React.useState('3002');
  const [proxyRunning, setProxyRunning] = React.useState(false);
  const [proxyStatus, setProxyStatus] = React.useState(null);

  React.useEffect(() => {
    setSpec(DEMO_SPEC);
  }, []);

  const loadLocalSpec = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${serverUrl}/_docs/openapi.json`);
      if (!res.ok) throw new Error(`HTTP ${res.status} — is your server running at ${serverUrl}?`);
      const data = await res.json();
      setSpec(data);
      setActiveTag('__overview__');
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  }, [serverUrl]);

  const loadPublicSpec = React.useCallback(async (overrideUrl) => {
    const url = overrideUrl || publicSpecUrl;
    if (!url.trim()) { setError('Please enter a spec URL'); return; }
    setLoading(true);
    setError(null);
    try {
      let res;
      try {
        res = await fetch(url);
        if (!res.ok) throw new Error('direct fetch failed');
      } catch {
        res = await fetch(`https://corsproxy.io/?${encodeURIComponent(url)}`);
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data.openapi && !data.swagger) throw new Error('Not a valid OpenAPI spec');
      setSpec(data);
      setActiveTag('__overview__');
    } catch (e) {
      setError(`Failed: ${e.message}`);
    }
    setLoading(false);
  }, [publicSpecUrl]);

  const startProxy = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${serverUrl}/_proxy/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUrl: proxyTarget,
          proxyPort: parseInt(proxyPort, 10),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to start proxy');
      setProxyRunning(true);
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  }, [serverUrl, proxyTarget, proxyPort]);

  const stopProxy = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await fetch(`${serverUrl}/_proxy/stop`, { method: 'POST' });
      setProxyRunning(false);
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  }, [serverUrl]);

  const clearProxy = React.useCallback(async () => {
    setError(null);
    try {
      await fetch(`${serverUrl}/_proxy/clear`, { method: 'POST' });
      setSpec(null);
      setProxyStatus(null);
    } catch (e) {
      setError(e.message);
    }
  }, [serverUrl]);

  const loadProxySpec = React.useCallback(async () => {
    try {
      const statusRes = await fetch(`${serverUrl}/_proxy/status`);
      const statusData = await statusRes.json();
      setProxyStatus(statusData);

      const specRes = await fetch(`${serverUrl}/_proxy/spec`);
      const specData = await specRes.json();

      if (specData.paths && Object.keys(specData.paths).length > 0) {
        setSpec(specData);
      }
    } catch (err) {
      return;
    }
  }, [serverUrl]);

  React.useEffect(() => {
    if (!proxyRunning || inputMode !== 'proxy') return;
    loadProxySpec();
    const interval = setInterval(loadProxySpec, 3000);
    return () => clearInterval(interval);
  }, [proxyRunning, inputMode, loadProxySpec]);

  const loadSpec = inputMode === 'local'
    ? loadLocalSpec
    : inputMode === 'public'
      ? loadPublicSpec
      : loadProxySpec;

  const allEndpoints = React.useMemo(() => {
    if (!spec?.paths) return [];
    const HTTP_METHODS = ['get','post','put','patch','delete','head','options','trace'];
    return Object.entries(spec.paths)
      .flatMap(([path, pathItem]) => {
        const pathParams = pathItem.parameters || [];
        return Object.entries(pathItem)
          .filter(([method]) => HTTP_METHODS.includes(method))
          .map(([method, op]) => {
            const opParams = op.parameters || [];
            const merged = [...pathParams];
            opParams.forEach(opP => {
              const key = (opP.name || opP.$ref) + '|' + opP.in;
              const idx = merged.findIndex(p => (p.name || p.$ref) + '|' + p.in === key);
              if (idx >= 0) merged[idx] = opP;
              else merged.push(opP);
            });
            return { method: method.toUpperCase(), path, ...op, parameters: merged };
          });
      })
      .sort(methodSort);
  }, [spec]);

  const tags = React.useMemo(() => {
    const declared = (spec?.tags || []).map(t => t.name);
    const fromOps = [];
    allEndpoints.forEach(ep => (ep.tags || []).forEach(t => {
      if (!fromOps.includes(t)) fromOps.push(t);
    }));
    const merged = [...declared];
    fromOps.forEach(t => { if (!merged.includes(t)) merged.push(t); });
    return merged;
  }, [spec, allEndpoints]);

  const tagCounts = React.useMemo(() => {
    const counts = {};
    allEndpoints.forEach(ep =>
      (ep.tags || []).forEach(t => { counts[t] = (counts[t] || 0) + 1; })
    );
    return counts;
  }, [allEndpoints]);

  const filteredEndpoints = React.useMemo(() => {
    let eps = allEndpoints;
    if (activeTag !== '__overview__') {
      eps = eps.filter(ep => (ep.tags || []).includes(activeTag));
    }
    if (search) {
      const q = search.toLowerCase();
      eps = eps.filter(ep =>
        ep.path.toLowerCase().includes(q) ||
        ep.summary?.toLowerCase().includes(q) ||
        ep.method.toLowerCase().includes(q)
      );
    }
    return eps;
  }, [allEndpoints, activeTag, search]);

  const baseUrl = spec?.servers?.[0]?.url || serverUrl;
  const showOverview = activeTag === '__overview__' && !search;

  return (
    <div className="layout">
      <Sidebar
        spec={spec}
        allEndpoints={allEndpoints}
        tags={tags}
        tagCounts={tagCounts}
        activeTag={activeTag}
        search={search}
        serverUrl={serverUrl}
        onServerUrlChange={setServerUrl}
        onLoadLocal={loadLocalSpec}
        publicSpecUrl={publicSpecUrl}
        onPublicSpecUrlChange={setPublicSpecUrl}
        onLoadPublic={loadPublicSpec}
        proxyTarget={proxyTarget}
        onProxyTargetChange={setProxyTarget}
        proxyPort={proxyPort}
        onProxyPortChange={setProxyPort}
        proxyRunning={proxyRunning}
        proxyStatus={proxyStatus}
        onStartProxy={startProxy}
        onStopProxy={stopProxy}
        onClearProxy={clearProxy}
        inputMode={inputMode}
        onInputModeChange={mode => { setInputMode(mode); setError(null); }}
        loading={loading}
        error={error}
        onSearch={setSearch}
        onTagSelect={tag => { setActiveTag(tag); setSearch(''); }}
        filteredEndpoints={filteredEndpoints}
      />

      <main className="main">
        <Topbar
          spec={spec}
          activeTag={activeTag}
          loading={loading}
          onRefresh={loadSpec}
          proxyRunning={proxyRunning}
          proxyStatus={proxyStatus}
          inputMode={inputMode}
        />

        <div className="content">
          {!spec && !loading && (
            <div className="empty">
              <div className="empty-icon">⚡</div>
              <h3>Connect to your API server</h3>
              <p>Enter your Express server URL, pick a public spec, or start a proxy to capture any localhost app.</p>
            </div>
          )}

          {spec && showOverview && <Overview spec={spec} />}

          {spec && search && filteredEndpoints.length === 0 && (
            <div className="empty">
              <div className="empty-icon">⌕</div>
              <h3>No results for "{search}"</h3>
              <p>Try a different search term.</p>
            </div>
          )}

          {filteredEndpoints.map((ep, i) => (
            <EndpointCard
              key={ep.method + ep.path}
              endpoint={ep}
              baseUrl={baseUrl}
              spec={spec}
              defaultOpen={i === 0 && search !== ''}
            />
          ))}
        </div>
      </main>
    </div>
  );
}
