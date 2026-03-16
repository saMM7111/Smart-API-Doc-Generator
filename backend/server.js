const express = require('express');
const cors = require('cors');
const path = require('path');
const bodyParser = require('body-parser');
const { autoDocMiddleware } = require('./routeExtractor');
const { usersRouter, authRouter, productsRouter, ordersRouter } = require('./routes');
const { ProxyManager } = require('./proxyServer');

process.on('uncaughtException', (err) => {
  console.error('[Uncaught Exception]', err.message);
});
process.on('unhandledRejection', (err) => {
  console.error('[Unhandled Rejection]', err.message || err);
});

const app = express();
const PORT = process.env.PORT || 3001;
const proxyManager = new ProxyManager();

app.use(cors());
app.use(bodyParser.json());

app.use('/api/users', usersRouter);
app.use('/api/auth', authRouter);
app.use('/api/products', productsRouter);
app.use('/api/orders', ordersRouter);

app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.use('/_docs', autoDocMiddleware(app, {
  title: 'E-Commerce API',
  version: '2.1.0',
  description: 'Full-featured e-commerce REST API with authentication, user management, product catalog, and order processing.',
  serverUrl: `http://localhost:${PORT}`,
  components: {
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'usr_01HXYZ' },
          name: { type: 'string', example: 'Alice Smith' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['admin', 'user', 'moderator'] },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string', example: 'Wireless Headphones' },
          description: { type: 'string' },
          price: { type: 'number', example: 99.99 },
          category: { type: 'string' },
          stock: { type: 'integer' },
          images: { type: 'array', items: { type: 'string', format: 'uri' } },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Address: {
        type: 'object',
        required: ['street', 'city', 'country'],
        properties: {
          street: { type: 'string', example: '123 Main St' },
          city: { type: 'string', example: 'New York' },
          state: { type: 'string', example: 'NY' },
          zipCode: { type: 'string', example: '10001' },
          country: { type: 'string', example: 'US' },
        },
      },
      Pagination: {
        type: 'object',
        properties: {
          page: { type: 'integer' },
          limit: { type: 'integer' },
          total: { type: 'integer' },
          pages: { type: 'integer' },
        },
      },
    },
  },
}));

app.post('/_proxy/start', async (req, res) => {
  try {
    const { targetUrl, proxyPort = 3002 } = req.body;
    if (!targetUrl) {
      return res.status(400).json({ error: 'targetUrl is required' });
    }
    const result = await proxyManager.start(targetUrl, proxyPort);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/_proxy/stop', async (req, res) => {
  try {
    const result = await proxyManager.stop();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/_proxy/status', (req, res) => {
  res.json(proxyManager.getStatus());
});

app.get('/_proxy/spec', (req, res) => {
  const config = {
    title: req.query.title || 'Captured API',
    version: req.query.version || '1.0.0',
    description: req.query.description || 'Auto-generated from captured HTTP traffic via proxy.',
  };
  res.json(proxyManager.getSpec(config));
});

app.post('/_proxy/clear', (req, res) => {
  proxyManager.clearTraffic();
  res.json({ message: 'Traffic data cleared.' });
});

app.use('/frontend', express.static(path.join(__dirname, '..', 'frontend')));

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Frontend: http://localhost:${PORT}/frontend/index.html`);
  console.log(`OpenAPI spec: http://localhost:${PORT}/_docs/openapi.json`);
  console.log(`Routes list: http://localhost:${PORT}/_docs/routes`);
});

module.exports = app;