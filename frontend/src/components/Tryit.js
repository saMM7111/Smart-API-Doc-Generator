function TryIt({ endpoint, baseUrl }) {
  const [paramValues, setParamValues] = React.useState({});
  const [bodyValue, setBodyValue] = React.useState('');
  const [authToken, setAuthToken] = React.useState('');
  const [result, setResult] = React.useState(null);
  const [loading, setLoading] = React.useState(false);

  const pathParams  = (endpoint.parameters || []).filter(p => p.in === 'path');
  const queryParams = (endpoint.parameters || []).filter(p => p.in === 'query');
  const hasBody     = ['POST', 'PUT', 'PATCH'].includes(endpoint.method);
  const hasAuth     = (endpoint.security || []).length > 0;

  const builtUrl = React.useMemo(() => {
    let url = baseUrl + endpoint.path;
    pathParams.forEach(p => {
      const val = paramValues[`path_${p.name}`] || `{${p.name}}`;
      url = url.replace(`{${p.name}}`, encodeURIComponent(val));
    });
    const qparts = queryParams
      .filter(p => paramValues[`query_${p.name}`])
      .map(p => `${p.name}=${encodeURIComponent(paramValues[`query_${p.name}`])}`);
    if (qparts.length) url += '?' + qparts.join('&');
    return url;
  }, [paramValues, endpoint, baseUrl]);

  const exampleBody = React.useMemo(
    () => buildExampleBody(endpoint.requestBody?.content?.['application/json']?.schema),
    [endpoint]
  );

  async function execute() {
    setLoading(true);
    setResult(null);
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (authToken) headers['Authorization'] = `Bearer ${authToken}`;
      const opts = { method: endpoint.method, headers };
      if (hasBody && bodyValue.trim()) {
        try { opts.body = JSON.stringify(JSON.parse(bodyValue)); }
        catch { opts.body = bodyValue; }
      }
      const t0  = Date.now();
      const res = await fetch(builtUrl, opts);
      const ms  = Date.now() - t0;
      let body;
      try { body = await res.json(); }
      catch { body = await res.text(); }
      setResult({ status: res.status, ok: res.ok, body, ms });
    } catch (e) {
      setResult({ status: 0, ok: false, body: { error: e.message }, ms: 0 });
    }
    setLoading(false);
  }

  function setParam(key, val) {
    setParamValues(prev => ({ ...prev, [key]: val }));
  }

  return (
    <div className="try-it">
      {hasAuth && (
        <div className="try-field">
          <div className="try-label">🔑 Bearer Token</div>
          <input
            className="try-input"
            placeholder="eyJhbGci..."
            value={authToken}
            onChange={e => setAuthToken(e.target.value)}
          />
        </div>
      )}

      {pathParams.length > 0 && (
        <>
          <div className="section-title">Path Parameters</div>
          {pathParams.map(p => (
            <div key={p.name} className="try-field">
              <div className="try-label">
                {p.name} <span className="req">*</span>
              </div>
              <input
                className="try-input"
                placeholder={`Enter ${p.name}...`}
                value={paramValues[`path_${p.name}`] || ''}
                onChange={e => setParam(`path_${p.name}`, e.target.value)}
              />
            </div>
          ))}
        </>
      )}

      {queryParams.length > 0 && (
        <>
          <div className="section-title">Query Parameters</div>
          {queryParams.map(p => (
            <div key={p.name} className="try-field">
              <div className="try-label">
                {p.name}
                {p.required && <span className="req"> *</span>}
                {p.schema?.enum && (
                  <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                    {' '}({p.schema.enum.join(' | ')})
                  </span>
                )}
              </div>
              <input
                className="try-input"
                placeholder={p.description || `Enter ${p.name}...`}
                value={paramValues[`query_${p.name}`] || ''}
                onChange={e => setParam(`query_${p.name}`, e.target.value)}
              />
            </div>
          ))}
        </>
      )}

      {hasBody && (
        <div className="try-field">
          <div className="try-label" style={{ justifyContent: 'space-between' }}>
            <span>Request Body (JSON)</span>
            <button className="copy-btn" onClick={() => setBodyValue(exampleBody)}>
              use example
            </button>
          </div>
          <textarea
            className="try-input try-textarea"
            placeholder={exampleBody}
            value={bodyValue}
            onChange={e => setBodyValue(e.target.value)}
          />
        </div>
      )}

      <div className="url-bar">
        <span style={{ color: 'var(--text-muted)', marginRight: 8 }}>{endpoint.method}</span>
        <span>{builtUrl}</span>
      </div>

      <button className="execute-btn" onClick={execute} disabled={loading}>
        {loading
          ? <><div className="spinner" /><span>Executing...</span></>
          : <><span>▶</span><span>Execute</span></>}
      </button>

      {result && (
        <div className="response-box">
          <div className="response-header">
            <span
              className={`response-code method-badge ${result.ok ? 'GET' : 'DELETE'}`}
              style={{ borderRadius: 6 }}
            >
              {result.status || 'ERR'}
            </span>
            <span style={{ color: 'var(--text-muted)' }}>{result.ms}ms</span>
            <CopyBtn text={JSON.stringify(result.body, null, 2)} />
          </div>
          <div
            className="response-body"
            dangerouslySetInnerHTML={{ __html: syntaxHighlight(result.body) }}
          />
        </div>
      )}
    </div>
  );
}
