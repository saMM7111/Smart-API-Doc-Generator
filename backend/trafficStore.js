const { inferSchema, mergeSchemas } = require('./schemaInferrer');

const ID_PATTERNS = [
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  /^[0-9a-f]{24}$/i,
  /^\d+$/,
  /^[A-Za-z0-9_-]{20,}$/,
];

function normalizePath(urlPath) {
  const segments = urlPath.split('/').filter(Boolean);
  let paramCounter = 0;
  const normalized = segments.map(seg => {
    for (const pattern of ID_PATTERNS) {
      if (pattern.test(seg)) {
        paramCounter++;
        return `{id${paramCounter > 1 ? paramCounter : ''}}`;
      }
    }
    return seg;
  });
  return '/' + normalized.join('/');
}

class TrafficStore {
  constructor() {
    this.endpoints = new Map();
    this.totalRequests = 0;
  }

  record({ method, path, reqHeaders, reqBody, statusCode, resHeaders, resBody }) {
    this.totalRequests++;
    const normalizedPath = normalizePath(path);
    const key = `${method.toUpperCase()} ${normalizedPath}`;

    const existing = this.endpoints.get(key);
    const reqSchema = reqBody ? inferSchema(reqBody) : null;
    const resSchema = resBody ? inferSchema(resBody) : null;
    const queryParams = this._extractQueryParams(path);

    if (!existing) {
      this.endpoints.set(key, {
        method: method.toUpperCase(),
        path: normalizedPath,
        summary: this._generateSummary(method, normalizedPath),
        tags: [this._extractTag(normalizedPath)],
        requestBodySchema: reqSchema,
        responseCodes: statusCode ? { [statusCode]: resSchema } : {},
        queryParams,
        hitCount: 1,
        lastSeen: new Date().toISOString(),
      });
    } else {
      existing.hitCount++;
      existing.lastSeen = new Date().toISOString();

      if (reqSchema) {
        existing.requestBodySchema = mergeSchemas(existing.requestBodySchema, reqSchema);
      }
      if (statusCode && resSchema) {
        existing.responseCodes[statusCode] = mergeSchemas(
          existing.responseCodes[statusCode],
          resSchema
        );
      }
      for (const [k, v] of Object.entries(queryParams)) {
        if (!existing.queryParams[k]) existing.queryParams[k] = v;
      }
    }
  }

  buildSpec(config = {}) {
    const {
      title = 'Captured API',
      version = '1.0.0',
      description = 'Auto-generated from captured HTTP traffic.',
      serverUrl = 'http://localhost',
    } = config;

    const paths = {};
    const tagSet = new Set();

    for (const ep of this.endpoints.values()) {
      ep.tags.forEach(t => tagSet.add(t));

      if (!paths[ep.path]) paths[ep.path] = {};

      const operation = {
        summary: ep.summary,
        tags: ep.tags,
        parameters: this._buildParameters(ep),
        responses: {},
      };

      if (ep.requestBodySchema && ['POST', 'PUT', 'PATCH'].includes(ep.method)) {
        operation.requestBody = {
          content: {
            'application/json': {
              schema: ep.requestBodySchema,
            },
          },
        };
      }

      const codes = Object.keys(ep.responseCodes);
      if (codes.length === 0) {
        operation.responses['200'] = { description: 'Successful response' };
      } else {
        for (const [code, schema] of Object.entries(ep.responseCodes)) {
          operation.responses[code] = {
            description: this._statusDescription(code),
          };
          if (schema) {
            operation.responses[code].content = {
              'application/json': { schema },
            };
          }
        }
      }

      paths[ep.path][ep.method.toLowerCase()] = operation;
    }

    return {
      openapi: '3.0.3',
      info: { title, version, description },
      servers: [{ url: serverUrl }],
      tags: [...tagSet].map(name => ({ name, description: `${name} operations` })),
      paths,
      components: { schemas: {} },
    };
  }

  getStats() {
    return {
      endpointCount: this.endpoints.size,
      totalRequests: this.totalRequests,
      endpoints: [...this.endpoints.values()].map(ep => ({
        method: ep.method,
        path: ep.path,
        summary: ep.summary,
        tags: ep.tags,
        hitCount: ep.hitCount,
        lastSeen: ep.lastSeen,
      })),
    };
  }

  clear() {
    this.endpoints.clear();
    this.totalRequests = 0;
  }

  _extractQueryParams(fullPath) {
    const qIdx = fullPath.indexOf('?');
    if (qIdx === -1) return {};
    const params = {};
    const search = new URLSearchParams(fullPath.slice(qIdx + 1));
    for (const [key] of search) {
      params[key] = { type: 'string' };
    }
    return params;
  }

  _buildParameters(ep) {
    const params = [];

    const pathParams = ep.path.match(/\{([^}]+)\}/g) || [];
    pathParams.forEach(p => {
      const name = p.replace(/[{}]/g, '');
      params.push({
        name,
        in: 'path',
        required: true,
        schema: { type: 'string' },
        description: `The ${name} identifier`,
      });
    });

    for (const [name, schema] of Object.entries(ep.queryParams || {})) {
      params.push({
        name,
        in: 'query',
        schema,
        description: `Query parameter: ${name}`,
      });
    }

    return params;
  }

  _extractTag(path) {
    const parts = path.replace(/^\//, '').split('/');
    const tag = parts[0] === 'api' ? parts[1] : parts[0];
    return tag || 'default';
  }

  _generateSummary(method, path) {
    const resource = path
      .split('/')
      .filter(Boolean)
      .filter(s => !s.startsWith('{'))
      .pop() || 'resource';
    const clean = resource.replace(/-/g, ' ');
    const summaries = {
      GET: `Get ${clean}`,
      POST: `Create ${clean}`,
      PUT: `Update ${clean}`,
      PATCH: `Partially update ${clean}`,
      DELETE: `Delete ${clean}`,
    };
    return summaries[method.toUpperCase()] || `${method} ${clean}`;
  }

  _statusDescription(code) {
    const descriptions = {
      '200': 'Successful response',
      '201': 'Created',
      '204': 'No content',
      '301': 'Moved permanently',
      '302': 'Found (redirect)',
      '304': 'Not modified',
      '400': 'Bad request',
      '401': 'Unauthorized',
      '403': 'Forbidden',
      '404': 'Not found',
      '409': 'Conflict',
      '422': 'Unprocessable entity',
      '429': 'Too many requests',
      '500': 'Internal server error',
      '502': 'Bad gateway',
      '503': 'Service unavailable',
    };
    return descriptions[String(code)] || `HTTP ${code}`;
  }
}

module.exports = { TrafficStore, normalizePath };
