function Topbar({ spec, activeTag, loading, onRefresh, proxyRunning, proxyStatus, inputMode }) {
  return (
    <div className="topbar">
      <div className="topbar-title" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {spec
          ? <>
              <span>{spec.info?.title}</span>
              {' · '}
              {activeTag === '__overview__' ? 'Overview' : activeTag}
            </>
          : 'No spec loaded — enter a server URL or pick a public spec'}

        {inputMode === 'proxy' && proxyRunning && proxyStatus && (
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            background: 'rgba(255, 95, 109, 0.12)', border: '1px solid var(--red)',
            borderRadius: 20, padding: '3px 10px',
            fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--red)',
            animation: 'pulse 2s infinite',
          }}>
            <span style={{
              display: 'inline-block', width: 6, height: 6,
              borderRadius: '50%', background: 'var(--red)',
            }} />
            Recording · {proxyStatus.endpointCount} endpoints
          </span>
        )}
      </div>
      <div className="topbar-actions">
        {spec && <CopyBtn text={JSON.stringify(spec, null, 2)} label="Export JSON" />}
        <button className="btn btn-outline" onClick={onRefresh} disabled={loading}>
          {loading ? '...' : 'Refresh'}
        </button>
      </div>
    </div>
  );
}
