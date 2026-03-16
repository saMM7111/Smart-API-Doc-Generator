const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head'];

function extractRoutes(app) {
  const routes = [];

  function processLayer(layer, prefix = '') {
    if (layer.route) {
      const path = prefix + layer.route.path;
      const methods = Object.keys(layer.route.methods).filter(m => layer.route.methods[m]);

      methods.forEach(method => {
        const meta = layer.route.stack
          .map(l => l.handle?.__docMeta)
          .find(m => m != null) || {};

        routes.push({
          path: normalizePath(path),
          method: method.toUpperCase(),
          summary: meta.summary || generateSummary(method, path),
          description: meta.description || '',
          tags: meta.tags || [extractTag(path)],
          parameters: extractParameters(path, meta),
          requestBody: meta.requestBody || extractRequestBody(method, meta),
          responses: meta.responses || generateDefaultResponses(method),
          security: meta.security || [],
          deprecated: meta.deprecated || false,
        });
      });
    } else if (layer.name === 'router' && layer.handle.stack) {
      const routerPath = prefix + extractRouterPath(layer);
      layer.handle.stack.forEach(l => processLayer(l, routerPath));
    }
  }

  const stack = app._router?.stack || app.stack || [];
  stack.forEach(layer => processLayer(layer));

  return routes;
}

function normalizePath(path) {
  return path.replace(/:([^/]+)/g, '{$1}');
}

function extractRouterPath(layer) {
  if (layer.regexp) {
    const match = layer.regexp.source
      .replace('\\/?', '')
      .replace('(?=\\/|$)', '')
      .replace(/\\\//g, '/')
      .replace(/\^/g, '')
      .replace(/\?.*/, '');
    return match === '/' ? '' : match;
  }
  return '';
}

function extractTag(path) {
  const parts = path.replace(/^\//, '').split('/');
  return parts[0] || 'default';
}

function generateSummary(method, path) {
  const resource = path.split('/').filter(Boolean).pop() || 'resource';
  const clean = resource.replace(/[:{}/]/g, '').replace(/-/g, ' ');
  const summaries = {
    get: `Get ${clean}`,
    post: `Create ${clean}`,
    put: `Update ${clean}`,
    patch: `Partially update ${clean}`,
    delete: `Delete ${clean}`,
  };
  return summaries[method.toLowerCase()] || `${method} ${clean}`;
}

function extractParameters(path, meta) {
  const params = [];

  const pathParams = path.match(/\{([^}]+)\}/g) || [];
  pathParams.forEach(param => {
    const name = param.replace(/[{}]/g, '');
    const metaParam = meta.parameters?.find(p => p.name === name && p.in === 'path');
    params.push(metaParam || {
      name,
      in: 'path',
      required: true,
      schema: { type: 'string' },
      description: `The ${name} identifier`,
    });
  });

  if (meta.parameters) {
    meta.parameters
      .filter(p => p.in !== 'path')
      .forEach(p => params.push(p));
  }

  return params;
}

function extractRequestBody(method, meta) {
  if (!['post', 'put', 'patch'].includes(method.toLowerCase())) return null;
  if (meta.requestBody) return meta.requestBody;

  return {
    content: {
      'application/json': {
        schema: { type: 'object' },
      },
    },
  };
}

function generateDefaultResponses(method) {
  const base = {
    '400': {
      description: 'Bad Request',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' },
        },
      },
    },
    '401': { description: 'Unauthorized' },
    '500': {
      description: 'Internal Server Error',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Error' },
        },
      },
    },
  };

  const successCode = method === 'post' ? '201' : '200';
  base[successCode] = {
    description: method === 'delete' ? 'Successfully deleted' : 'Successful response',
    content: {
      'application/json': {
        schema: { type: 'object' },
      },
    },
  };

  if (method !== 'get' && method !== 'delete') {
    base['422'] = {
      description: 'Unprocessable Entity',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ValidationError' },
        },
      },
    };
  }

  return base;
}

function docMeta(meta) {
  return function (req, res, next) {
    next();
  }.bind({ __docMeta: meta });
}

function attachMeta(meta) {
  const middleware = function (req, res, next) { next(); };
  middleware.__docMeta = meta;
  return middleware;
}

function buildOpenAPISpec(routes, config = {}) {
  const {
    title = 'API Documentation',
    version = '1.0.0',
    description = 'Auto-generated API documentation',
    serverUrl = 'http://localhost:3000',
    components = {},
  } = config;

  const tagSet = new Set();
  routes.forEach(r => r.tags?.forEach(t => tagSet.add(t)));

  const paths = {};
  routes.forEach(route => {
    if (!paths[route.path]) paths[route.path] = {};

    const op = {
      summary: route.summary,
      tags: route.tags,
      parameters: route.parameters,
      responses: route.responses,
    };

    if (route.description) op.description = route.description;
    if (route.requestBody) op.requestBody = route.requestBody;
    if (route.security?.length) op.security = route.security;
    if (route.deprecated) op.deprecated = true;

    paths[route.path][route.method.toLowerCase()] = op;
  });

  return {
    openapi: '3.0.3',
    info: { title, version, description },
    servers: [{ url: serverUrl }],
    tags: [...tagSet].map(name => ({ name, description: `${name} operations` })),
    paths,
    components: {
      schemas: {
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            message: { type: 'string' },
          },
        },
        ValidationError: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            details: {
              type: 'array',
              items: { type: 'object', properties: { field: { type: 'string' }, message: { type: 'string' } } },
            },
          },
        },
        ...components.schemas,
      },
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
        apiKey: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key',
        },
        ...(components.securitySchemes || {}),
      },
    },
  };
}

function autoDocMiddleware(app, config = {}) {
  const router = require('express').Router();

  router.get('/openapi.json', (req, res) => {
    const routes = extractRoutes(app);
    const spec = buildOpenAPISpec(routes, config);
    res.json(spec);
  });

  router.get('/routes', (req, res) => {
    const routes = extractRoutes(app);
    res.json({
      total: routes.length,
      routes: routes.map(r => ({
        method: r.method,
        path: r.path,
        summary: r.summary,
        tags: r.tags,
      })),
    });
  });

  return router;
}

module.exports = { extractRoutes, buildOpenAPISpec, autoDocMiddleware, attachMeta };
