function EndpointCard({ endpoint, baseUrl, spec, defaultOpen }) {
  const [open, setOpen] = React.useState(defaultOpen || false);
  const [tab, setTab] = React.useState('params');

  const params = React.useMemo(
    () => resolveParams(endpoint.parameters, spec),
    [endpoint.parameters, spec]
  );

  const rb = React.useMemo(
    () => resolveObj(endpoint.requestBody, spec),
    [endpoint.requestBody, spec]
  );

  const rbSchema = React.useMemo(() => {
    const raw = rb?.content?.['application/json']?.schema
      || rb?.content?.['application/x-www-form-urlencoded']?.schema
      || rb?.content?.['multipart/form-data']?.schema;
    return resolveObj(raw, spec);
  }, [rb, spec]);

  const responses = endpoint.responses || {};
  const visibleTabs = ['params', rbSchema && 'body', 'responses', 'try'].filter(Boolean);

  const TAB_LABELS = {
    params:    `Parameters${params.length ? ` (${params.length})` : ''}`,
    body:      'Request Body',
    responses: `Responses (${Object.keys(responses).length})`,
    try:       'Try It ⚡',
  };

  function renderParam(p) {
    const schema = resolveObj(p.schema, spec) || {};
    const enumVals = schema.enum || schema.items?.enum;
    return (
      <tr key={(p.name || '') + (p.in || '')}>
        <td><span className="param-name">{p.name}</span></td>
        <td><span className="param-in">{p.in}</span></td>
        <td>
          <span className="param-type">
            {schema.type || (schema.$ref ? schema.$ref.split('/').pop() : 'any')}
            {schema.format ? ` (${schema.format})` : ''}
          </span>
          {schema.default !== undefined && (
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
              default: {JSON.stringify(schema.default)}
            </div>
          )}
          {enumVals && (
            <div className="enum-pills">
              {enumVals.map(e => <span key={e} className="enum-pill">{e}</span>)}
            </div>
          )}
        </td>
        <td>
          {p.required
            ? <span className="param-required">yes</span>
            : <span style={{ color: 'var(--text-muted)' }}>no</span>}
        </td>
        <td><span className="param-desc" dangerouslySetInnerHTML={{ __html: p.description || '' }} /></td>
      </tr>
    );
  }

  function renderResponse(code, resp) {
    const resolved = resolveObj(resp, spec) || {};
    const schema = resolved.content?.['application/json']?.schema;
    const resolvedSchema = resolveObj(schema, spec);
    return (
      <div key={code} className="response-item">
        <div>
          <span className={`response-code ${getStatusClass(code)}`}>{code}</span>
          <span className="response-desc">{resolved.description}</span>
        </div>
        {resolvedSchema && (
          <div className="schema-block" style={{ marginTop: 8 }}>
            <SchemaView schema={resolvedSchema} spec={spec} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`endpoint-card ${open ? 'expanded' : ''}`}>
      <div className="endpoint-header" onClick={() => setOpen(o => !o)}>
        <span className={`method-badge ${endpoint.method}`}>{endpoint.method}</span>
        <div className="endpoint-info">
          <div className="endpoint-title">{endpoint.summary || endpoint.path}</div>
          <div className="endpoint-path">{endpoint.path}</div>
        </div>
        <div className="endpoint-meta">
          {(endpoint.security || []).length > 0 && (
            <span className="secure-icon" title="Requires authentication">🔒</span>
          )}
          {endpoint.deprecated && (
            <span className="deprecated-badge">deprecated</span>
          )}
          <div className="tag-pills">
            {(endpoint.tags || []).map(t => (
              <span key={t} className="tag-pill">{t}</span>
            ))}
          </div>
        </div>
        <span className={`chevron ${open ? 'open' : ''}`}>▶</span>
      </div>

      {open && (
        <div className="endpoint-body">
          {endpoint.description && (
            <div
              style={{ padding: '12px 20px', color: 'var(--text-muted)', fontSize: 13, borderBottom: '1px solid var(--border)', lineHeight: 1.6 }}
              dangerouslySetInnerHTML={{ __html: endpoint.description }}
            />
          )}

          <div className="tabs">
            {visibleTabs.map(t => (
              <div key={t} className={`tab ${tab === t ? 'active' : ''}`} onClick={() => setTab(t)}>
                {TAB_LABELS[t]}
              </div>
            ))}
          </div>

          <div className="tab-content">
            {tab === 'params' && (
              params.length === 0
                ? <div className="no-params">No parameters for this endpoint.</div>
                : <table className="param-table">
                    <thead>
                      <tr>
                        <th>Name</th><th>In</th><th>Type</th><th>Required</th><th>Description</th>
                      </tr>
                    </thead>
                    <tbody>{params.map(renderParam)}</tbody>
                  </table>
            )}

            {tab === 'body' && rbSchema && (
              <div>
                {rb?.description && (
                  <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 12 }}>{rb.description}</p>
                )}
                <div className="section-title">Schema</div>
                <div className="schema-block">
                  <SchemaView schema={rbSchema} spec={spec} />
                </div>
              </div>
            )}

            {tab === 'responses' && (
              <div>
                {Object.entries(responses).map(([code, resp]) => renderResponse(code, resp))}
              </div>
            )}

            {tab === 'try' && (
              <TryIt endpoint={{ ...endpoint, parameters: params }} baseUrl={baseUrl} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
