function Sidebar({
  spec,
  allEndpoints,
  tags,
  tagCounts,
  activeTag,
  search,
  serverUrl,
  onServerUrlChange,
  onLoadLocal,
  publicSpecUrl,
  onPublicSpecUrlChange,
  onLoadPublic,
  proxyTarget,
  onProxyTargetChange,
  proxyPort,
  onProxyPortChange,
  proxyRunning,
  proxyStatus,
  onStartProxy,
  onStopProxy,
  onClearProxy,
  inputMode,
  onInputModeChange,
  loading,
  error,
  onSearch,
  onTagSelect,
  filteredEndpoints,
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="logo">
          <div className="logo-icon">⚡</div>
          <span className="logo-text">API Docs</span>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div className="api-info-pill">
            <div className="dot" />
            {spec ? `v${spec.info?.version}` : 'not loaded'}
          </div>
          {spec && (
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>
              {allEndpoints.length} routes
            </span>
          )}
        </div>
      </div>

      <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)' }}>
        <div style={{
          display: 'flex', gap: 0, marginBottom: 10,
          background: 'var(--surface2)', borderRadius: 8, padding: 3,
        }}>
          {['local', 'public', 'proxy'].map(mode => (
            <button
              key={mode}
              onClick={() => { onInputModeChange(mode); }}
              style={{
                flex: 1, padding: '5px 0', border: 'none', borderRadius: 6,
                cursor: 'pointer', fontSize: 10, fontFamily: 'var(--mono)',
                background: inputMode === mode ? 'var(--accent)' : 'transparent',
                color:      inputMode === mode ? '#fff'          : 'var(--text-muted)',
                transition: 'all .2s',
              }}
            >
              {mode === 'local' ? '⚙ Local' : mode === 'public' ? '🌐 Public' : '🔀 Proxy'}
            </button>
          ))}
        </div>

        {inputMode === 'local' ? (
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              className="try-input"
              style={{ flex: 1, fontSize: 11 }}
              placeholder="http://localhost:3001"
              value={serverUrl}
              onChange={e => onServerUrlChange(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && onLoadLocal()}
            />
            <button className="btn btn-primary" onClick={onLoadLocal} disabled={loading}>
              {loading ? '...' : '↻'}
            </button>
          </div>
        ) : inputMode === 'public' ? (
          <div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <input
                className="try-input"
                style={{ flex: 1, fontSize: 11 }}
                placeholder="https://...openapi.json"
                value={publicSpecUrl}
                onChange={e => onPublicSpecUrlChange(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && onLoadPublic()}
              />
              <button className="btn btn-primary" onClick={onLoadPublic} disabled={loading}>
                {loading ? '...' : '→'}
              </button>
            </div>

            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 5, fontFamily: 'var(--mono)' }}>
              POPULAR APIS
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {PUBLIC_SPECS.map(ps => (
                <button
                  key={ps.url}
                  onClick={() => { onPublicSpecUrlChange(ps.url); onLoadPublic(ps.url); }}
                  style={{
                    background: 'var(--surface2)', border: '1px solid var(--border)',
                    borderRadius: 6, padding: '5px 10px', color: 'var(--text-muted)',
                    fontFamily: 'var(--mono)', fontSize: 10,
                    cursor: 'pointer', textAlign: 'left', transition: 'all .15s',
                  }}
                  onMouseEnter={e => { e.target.style.borderColor = 'var(--accent)'; e.target.style.color = 'var(--accent)'; }}
                  onMouseLeave={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.color = 'var(--text-muted)'; }}
                >
                  ⚡ {ps.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: 8 }}>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4, fontFamily: 'var(--mono)' }}>
                TARGET APP URL
              </div>
              <input
                className="try-input"
                style={{ fontSize: 11, width: '100%' }}
                placeholder="http://localhost:8080"
                value={proxyTarget}
                onChange={e => onProxyTargetChange(e.target.value)}
                disabled={proxyRunning}
              />
            </div>

            <div style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 4, fontFamily: 'var(--mono)' }}>
                PROXY PORT
              </div>
              <input
                className="try-input"
                style={{ fontSize: 11, width: '100%' }}
                placeholder="3002"
                value={proxyPort}
                onChange={e => onProxyPortChange(e.target.value)}
                disabled={proxyRunning}
              />
            </div>

            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
              {proxyRunning ? (
                <button
                  className="btn"
                  style={{
                    flex: 1, background: 'var(--red-bg)', color: 'var(--red)',
                    border: '1px solid var(--red)',
                  }}
                  onClick={onStopProxy}
                  disabled={loading}
                >
                  {loading ? '...' : '■ Stop Proxy'}
                </button>
              ) : (
                <button
                  className="btn"
                  style={{
                    flex: 1,
                    background: 'linear-gradient(135deg, var(--green), #2ab07a)',
                    color: '#fff', border: 'none',
                  }}
                  onClick={onStartProxy}
                  disabled={loading}
                >
                  {loading ? '...' : '▶ Start Proxy'}
                </button>
              )}
              <button
                className="btn btn-outline"
                onClick={onClearProxy}
                title="Clear captured traffic"
                disabled={loading}
              >
                ✕
              </button>
            </div>

            {proxyRunning && proxyStatus && (
              <div style={{
                background: 'var(--green-bg)', border: '1px solid var(--green)',
                borderRadius: 8, padding: '8px 12px', fontSize: 11,
                fontFamily: 'var(--mono)', color: 'var(--green)',
                display: 'flex', flexDirection: 'column', gap: 4,
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{
                    display: 'inline-block', width: 6, height: 6,
                    borderRadius: '50%', background: 'var(--green)',
                    animation: 'pulse 2s infinite',
                  }} />
                  Recording traffic
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                  {proxyStatus.endpointCount} endpoints · {proxyStatus.totalRequests} requests
                </div>
                <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                  Proxy: localhost:{proxyStatus.proxyPort} → {proxyStatus.targetUrl}
                </div>
              </div>
            )}

            {!proxyRunning && (
              <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--mono)', lineHeight: 1.5 }}>
                Route your API calls through the proxy port.
                Works with any HTTP server — Python, Go, Java, etc.
              </div>
            )}
          </div>
        )}

        {error && (
          <div style={{ color: 'var(--red)', fontSize: 11, marginTop: 8, fontFamily: 'var(--mono)', lineHeight: 1.4 }}>
            {error}
          </div>
        )}
      </div>

      <div className="search-box" style={{ marginBottom: 8 }}>
        <span className="search-icon">⌕</span>
        <input
          placeholder="Search endpoints..."
          value={search}
          onChange={e => onSearch(e.target.value)}
        />
      </div>

      <div className="tag-section">
        <div
          className={`nav-item ${activeTag === '__overview__' && !search ? 'active' : ''}`}
          style={{ padding: '8px 20px' }}
          onClick={() => { onTagSelect('__overview__'); onSearch(''); }}
        >
          <span style={{ fontSize: 14 }}>◈</span>
          <span style={{ fontSize: 13 }}>Overview</span>
        </div>

        {tags.map(tag => (
          <div key={tag}>
            <div className="tag-header">
              <span>{tag}</span>
              <span className="tag-count">{tagCounts[tag]}</span>
            </div>
            {allEndpoints
              .filter(ep => (ep.tags || []).includes(tag))
              .sort(methodSort)
              .map(ep => (
                <div
                  key={ep.method + ep.path}
                  className={`nav-item ${
                    (activeTag === tag && !search) ||
                    (search && filteredEndpoints.includes(ep))
                      ? 'active' : ''
                  }`}
                  onClick={() => { onTagSelect(tag); onSearch(''); }}
                >
                  <span
                    className={`method-badge ${ep.method}`}
                    style={{ fontSize: 8, padding: '1px 5px', minWidth: 38 }}
                  >
                    {ep.method}
                  </span>
                  <span className="nav-path">{ep.path}</span>
                </div>
              ))}
          </div>
        ))}
      </div>
    </aside>
  );
}
