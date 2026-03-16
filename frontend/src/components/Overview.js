function Overview({ spec }) {
  if (!spec) return null;

  const routes = Object.entries(spec.paths || {}).flatMap(([path, methods]) =>
    Object.entries(methods)
      .filter(([m]) => ['get','post','put','patch','delete','head','options'].includes(m))
      .map(([m, op]) => ({ method: m.toUpperCase(), path, tags: op.tags || [] }))
  );

  const methodCounts = routes.reduce((acc, r) => {
    acc[r.method] = (acc[r.method] || 0) + 1;
    return acc;
  }, {});

  const derivedTags = [...new Set(routes.flatMap(r => r.tags))];
  const tagCount = derivedTags.length ||
    new Set(routes.map(r => r.path.split('/').filter(Boolean)[1] || r.path.split('/').filter(Boolean)[0] || 'root')).size;

  const schemaCount = Object.keys(spec.components?.schemas || {}).length;
  const authSchemes = Object.entries(spec.components?.securitySchemes || {});

  const tagBreakdown = Object.entries(
    routes.reduce((acc, r) => {
      const tag = r.tags[0] ||
        r.path.split('/').filter(Boolean)[1] ||
        r.path.split('/').filter(Boolean)[0] || 'other';
      acc[tag] = (acc[tag] || 0) + 1;
      return acc;
    }, {})
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const maxCount = tagBreakdown[0]?.[1] || 1;

  return (
    <div>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: -1, marginBottom: 8 }}>
          {spec.info?.title}
        </h1>
        {spec.info?.description && (
          <p style={{ color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.6, maxWidth: 600 }}>
            {spec.info.description.slice(0, 300)}{spec.info.description.length > 300 ? '…' : ''}
          </p>
        )}
        <div style={{ display: 'flex', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
          <span className="api-info-pill">v{spec.info?.version}</span>
          <span className="api-info-pill">OpenAPI {spec.openapi || spec.swagger || '3.0'}</span>
          {spec.servers?.[0] && (
            <span className="api-info-pill" style={{ fontFamily: 'var(--mono)' }}>
              {spec.servers[0].url}
            </span>
          )}
        </div>
      </div>

      <div className="overview-grid">
        <div className="stat-card">
          <div className="stat-label">Endpoints</div>
          <div className="stat-value">{routes.length}</div>
          <div className="stat-sub">{tagCount} resource groups</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">HTTP Methods</div>
          <div className="stat-value">{Object.keys(methodCounts).length}</div>
          <div className="stat-sub" style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
            {Object.entries(methodCounts).map(([m, n]) => (
              <span key={m} className={`method-badge ${m}`} style={{ fontSize: 9, padding: '1px 6px' }}>
                {m} {n}
              </span>
            ))}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Schemas</div>
          <div className="stat-value">{schemaCount}</div>
          <div className="stat-sub">{authSchemes.length} auth scheme{authSchemes.length !== 1 ? 's' : ''}</div>
        </div>
      </div>

      {tagBreakdown.length > 0 && (
        <>
          <div className="section-title" style={{ marginBottom: 16 }}>Top Resource Groups</div>
          <div className="stat-card" style={{ marginBottom: 32, padding: '20px 24px' }}>
            {tagBreakdown.map(([tag, count]) => (
              <div key={tag} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--text)' }}>{tag}</span>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-muted)' }}>{count} endpoints</span>
                </div>
                <div style={{ background: 'var(--surface3)', borderRadius: 4, height: 6, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%',
                    width: `${(count / maxCount) * 100}%`,
                    background: 'linear-gradient(90deg, var(--accent), var(--purple))',
                    borderRadius: 4,
                  }} />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {authSchemes.length > 0 && (
        <>
          <div className="section-title">Authentication</div>
          <div style={{ display: 'flex', gap: 12, marginBottom: 32, flexWrap: 'wrap' }}>
            {authSchemes.map(([key, scheme]) => (
              <div key={key} className="stat-card" style={{ flex: '0 0 auto', padding: '14px 18px' }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{key}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--mono)' }}>
                  {scheme.type}{scheme.scheme ? ` · ${scheme.scheme}` : ''}{scheme.in ? ` · in ${scheme.in}` : ''}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
