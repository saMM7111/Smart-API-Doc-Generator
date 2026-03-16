function SchemaView({ schema, spec, indent }) {
  indent = indent || 0;
  if (!schema) return null;

  const resolved = schema.$ref ? resolveRef(schema.$ref, spec) : schema;
  if (!resolved) {
    return <span style={{ color: 'var(--purple)' }}>{schema.$ref?.split('/').pop() || '?'}</span>;
  }

  const composite = resolved.allOf || resolved.oneOf || resolved.anyOf;
  if (composite) {
    return (
      <div>
        {composite.map((branch, i) => (
          <SchemaView key={i} schema={branch} spec={spec} indent={indent} />
        ))}
      </div>
    );
  }

  if ((resolved.type === 'object' || resolved.properties) && resolved.properties) {
    return (
      <div style={{ paddingLeft: indent ? 16 : 0 }}>
        {Object.entries(resolved.properties).map(([key, val]) => {
          const resolvedVal = resolveObj(val, spec) || val;
          const enumVals = resolvedVal.enum || resolvedVal.items?.enum;
          return (
            <div key={key} className="schema-prop">
              <span className="schema-key">
                {(resolved.required || []).includes(key) && (
                  <span className="schema-required-mark">* </span>
                )}
                {key}:
              </span>
              <span className="schema-type">
                {resolvedVal.type || (resolvedVal.$ref ? resolvedVal.$ref.split('/').pop() : '?')}
                {resolvedVal.format ? ` (${resolvedVal.format})` : ''}
              </span>
              {enumVals && (
                <div className="enum-pills">
                  {enumVals.map(e => <span key={e} className="enum-pill">{e}</span>)}
                </div>
              )}
              {resolvedVal.example !== undefined && (
                <span className="schema-detail"> e.g. {JSON.stringify(resolvedVal.example)}</span>
              )}
              {resolvedVal.description && (
                <span className="schema-detail" dangerouslySetInnerHTML={{ __html: ` — ${resolvedVal.description}` }} />
              )}
              {(resolvedVal.type === 'object' || resolvedVal.properties) && (
                <SchemaView schema={resolvedVal} spec={spec} indent={indent + 1} />
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (resolved.type === 'array') {
    const items = resolveObj(resolved.items, spec);
    return (
      <span className="schema-type">
        array&lt;<SchemaView schema={items || resolved.items} spec={spec} />&gt;
      </span>
    );
  }

  return (
    <span className="schema-type">
      {resolved.type || 'any'}
      {resolved.format ? ` (${resolved.format})` : ''}
    </span>
  );
}
