const METHOD_ORDER = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

function resolveRef(ref, spec) {
  if (!ref || !spec || !ref.startsWith('#/')) return null;
  const parts = ref.slice(2).split('/');
  let node = spec;
  for (const part of parts) {
    if (node == null) return null;
    node = node[part.replace(/~1/g, '/').replace(/~0/g, '~')];
  }
  return node || null;
}

function resolveObj(obj, spec) {
  if (!obj) return null;
  if (obj.$ref) return resolveRef(obj.$ref, spec);
  return obj;
}

function resolveParams(params, spec) {
  if (!params || !params.length) return [];
  return params
    .map(p => (p && p.$ref ? resolveRef(p.$ref, spec) : p))
    .filter(Boolean);
}

function methodSort(a, b) {
  return METHOD_ORDER.indexOf(a.method) - METHOD_ORDER.indexOf(b.method);
}

function getStatusClass(code) {
  const n = parseInt(code);
  if (n >= 200 && n < 300) return 'rc-200';
  if (n >= 400 && n < 500) return `rc-${code}`;
  if (n >= 500) return 'rc-500';
  return '';
}

function syntaxHighlight(json) {
  if (typeof json !== 'string') json = JSON.stringify(json, null, 2);
  return json
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
      match => {
        if (/^"/.test(match)) {
          if (/:$/.test(match)) return `<span class="json-key">${match}</span>`;
          return `<span class="json-string">${match}</span>`;
        }
        if (/true|false/.test(match)) return `<span class="json-bool">${match}</span>`;
        if (/null/.test(match)) return `<span class="json-null">${match}</span>`;
        return `<span class="json-number">${match}</span>`;
      }
    );
}

function buildExampleBody(schema) {
  if (!schema?.properties) return '{\n  \n}';
  const obj = {};
  Object.entries(schema.properties).forEach(([k, v]) => {
    if (v.example !== undefined) obj[k] = v.example;
    else if (v.type === 'string') obj[k] = '';
    else if (v.type === 'number' || v.type === 'integer') obj[k] = 0;
    else if (v.type === 'boolean') obj[k] = false;
    else if (v.type === 'array') obj[k] = [];
    else obj[k] = {};
  });
  return JSON.stringify(obj, null, 2);
}
