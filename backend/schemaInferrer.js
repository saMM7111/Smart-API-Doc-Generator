const FORMAT_PATTERNS = [
  { name: 'date-time', re: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/ },
  { name: 'date',      re: /^\d{4}-\d{2}-\d{2}$/ },
  { name: 'email',     re: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  { name: 'uri',       re: /^https?:\/\/.+/ },
  { name: 'uuid',      re: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i },
  { name: 'ipv4',      re: /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/ },
];

function detectFormat(value) {
  if (typeof value !== 'string') return undefined;
  for (const { name, re } of FORMAT_PATTERNS) {
    if (re.test(value)) return name;
  }
  return undefined;
}

function inferSchema(value) {
  if (value === null || value === undefined) {
    return { type: 'string', nullable: true };
  }
  if (Array.isArray(value)) {
    return {
      type: 'array',
      items: value.length > 0 ? inferSchema(value[0]) : { type: 'string' },
    };
  }
  if (typeof value === 'object') {
    const properties = {};
    for (const [k, v] of Object.entries(value)) {
      properties[k] = inferSchema(v);
    }
    return { type: 'object', properties };
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? { type: 'integer' } : { type: 'number' };
  }
  if (typeof value === 'boolean') {
    return { type: 'boolean' };
  }
  const schema = { type: 'string' };
  const fmt = detectFormat(value);
  if (fmt) schema.format = fmt;
  return schema;
}

function mergeSchemas(existing, incoming) {
  if (!existing) return incoming;
  if (!incoming) return existing;

  if (existing.type !== incoming.type) {
    if (incoming.type === 'object') return incoming;
    return existing;
  }

  if (existing.type === 'object') {
    const merged = { type: 'object', properties: { ...existing.properties } };
    if (incoming.properties) {
      for (const [k, v] of Object.entries(incoming.properties)) {
        merged.properties[k] = mergeSchemas(merged.properties[k], v);
      }
    }
    return merged;
  }

  if (existing.type === 'array') {
    return {
      type: 'array',
      items: mergeSchemas(existing.items, incoming.items),
    };
  }

  const result = { type: existing.type };
  if (existing.format && existing.format === incoming.format) {
    result.format = existing.format;
  }
  return result;
}

module.exports = { inferSchema, mergeSchemas, detectFormat };
