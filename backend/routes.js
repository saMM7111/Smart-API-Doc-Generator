const express = require('express');
const { attachMeta } = require('./routeExtractor');

const usersRouter = express.Router();

usersRouter.get('/', attachMeta({
  summary: 'List all users',
  description: 'Returns a paginated list of all users in the system.',
  tags: ['Users'],
  parameters: [
    { name: 'page', in: 'query', schema: { type: 'integer', default: 1 }, description: 'Page number' },
    { name: 'limit', in: 'query', schema: { type: 'integer', default: 20, maximum: 100 }, description: 'Items per page' },
    { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search by name or email' },
    { name: 'role', in: 'query', schema: { type: 'string', enum: ['admin', 'user', 'moderator'] }, description: 'Filter by role' },
  ],
  responses: {
    '200': {
      description: 'Paginated user list',
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              data: { type: 'array', items: { $ref: '#/components/schemas/User' } },
              pagination: { $ref: '#/components/schemas/Pagination' },
            },
          },
          example: {
            data: [{ id: '1', name: 'Alice', email: 'alice@example.com', role: 'admin' }],
            pagination: { page: 1, limit: 20, total: 100, pages: 5 },
          },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
}), (req, res) => {
  res.json({ data: [], pagination: { page: 1, limit: 20, total: 0, pages: 0 } });
});

usersRouter.post('/', attachMeta({
  summary: 'Create a new user',
  description: 'Creates a new user account. Returns the created user object.',
  tags: ['Users'],
  requestBody: {
    required: true,
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name: { type: 'string', minLength: 2, maxLength: 100, example: 'Alice Smith' },
            email: { type: 'string', format: 'email', example: 'alice@example.com' },
            password: { type: 'string', format: 'password', minLength: 8, example: 'SecurePass123!' },
            role: { type: 'string', enum: ['admin', 'user', 'moderator'], default: 'user' },
            avatar: { type: 'string', format: 'uri', description: 'Profile image URL' },
          },
        },
      },
    },
  },
  responses: {
    '201': {
      description: 'User created successfully',
      content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } },
    },
    '409': { description: 'Email already in use' },
  },
}), (req, res) => {
  res.status(201).json({ id: '123', ...req.body });
});

usersRouter.get('/:id', attachMeta({
  summary: 'Get user by ID',
  tags: ['Users'],
  responses: {
    '200': { description: 'User found', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
    '404': { description: 'User not found' },
  },
  security: [{ bearerAuth: [] }],
}), (req, res) => {
  res.json({ id: req.params.id, name: 'Alice', email: 'alice@example.com' });
});

usersRouter.put('/:id', attachMeta({
  summary: 'Update user',
  description: 'Full update of a user record.',
  tags: ['Users'],
  requestBody: {
    required: true,
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['admin', 'user', 'moderator'] },
          },
        },
      },
    },
  },
  responses: {
    '200': { description: 'User updated', content: { 'application/json': { schema: { $ref: '#/components/schemas/User' } } } },
    '404': { description: 'User not found' },
  },
  security: [{ bearerAuth: [] }],
}), (req, res) => {
  res.json({ id: req.params.id, ...req.body });
});

usersRouter.delete('/:id', attachMeta({
  summary: 'Delete user',
  tags: ['Users'],
  responses: {
    '204': { description: 'User deleted' },
    '404': { description: 'User not found' },
  },
  security: [{ bearerAuth: [] }],
}), (req, res) => {
  res.status(204).send();
});

const authRouter = express.Router();

authRouter.post('/login', attachMeta({
  summary: 'User login',
  description: 'Authenticates a user and returns a JWT access token.',
  tags: ['Auth'],
  requestBody: {
    required: true,
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'alice@example.com' },
            password: { type: 'string', format: 'password', example: 'SecurePass123!' },
          },
        },
      },
    },
  },
  responses: {
    '200': {
      description: 'Login successful',
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              token: { type: 'string', description: 'JWT access token' },
              refreshToken: { type: 'string' },
              expiresIn: { type: 'integer', example: 3600 },
            },
          },
        },
      },
    },
    '401': { description: 'Invalid credentials' },
  },
}), (req, res) => {
  res.json({ token: 'eyJhbGci...', refreshToken: 'eyJhbGci...', expiresIn: 3600 });
});

authRouter.post('/logout', attachMeta({
  summary: 'User logout',
  description: 'Invalidates the current session token.',
  tags: ['Auth'],
  security: [{ bearerAuth: [] }],
  responses: { '204': { description: 'Logged out successfully' } },
}), (req, res) => res.status(204).send());

authRouter.post('/refresh', attachMeta({
  summary: 'Refresh access token',
  tags: ['Auth'],
  requestBody: {
    required: true,
    content: { 'application/json': { schema: { type: 'object', required: ['refreshToken'], properties: { refreshToken: { type: 'string' } } } } },
  },
  responses: {
    '200': { description: 'New token issued', content: { 'application/json': { schema: { type: 'object', properties: { token: { type: 'string' }, expiresIn: { type: 'integer' } } } } } },
    '401': { description: 'Invalid or expired refresh token' },
  },
}), (req, res) => res.json({ token: 'eyJhbGci...', expiresIn: 3600 }));

authRouter.post('/forgot-password', attachMeta({
  summary: 'Request password reset',
  tags: ['Auth'],
  requestBody: {
    required: true,
    content: { 'application/json': { schema: { type: 'object', required: ['email'], properties: { email: { type: 'string', format: 'email' } } } } },
  },
  responses: { '200': { description: 'Reset email sent (if email exists)' } },
}), (req, res) => res.json({ message: 'If this email exists, a reset link has been sent.' }));

const productsRouter = express.Router();

productsRouter.get('/', attachMeta({
  summary: 'List products',
  tags: ['Products'],
  parameters: [
    { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Filter by category' },
    { name: 'minPrice', in: 'query', schema: { type: 'number' } },
    { name: 'maxPrice', in: 'query', schema: { type: 'number' } },
    { name: 'inStock', in: 'query', schema: { type: 'boolean' } },
    { name: 'sort', in: 'query', schema: { type: 'string', enum: ['price_asc', 'price_desc', 'newest', 'rating'] } },
  ],
  responses: {
    '200': {
      description: 'Product list',
      content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Product' } } } },
    },
  },
}), (req, res) => res.json([]));

productsRouter.post('/', attachMeta({
  summary: 'Create product',
  tags: ['Products'],
  requestBody: {
    required: true,
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: ['name', 'price', 'category'],
          properties: {
            name: { type: 'string', example: 'Wireless Headphones' },
            description: { type: 'string' },
            price: { type: 'number', format: 'float', minimum: 0, example: 99.99 },
            category: { type: 'string', example: 'Electronics' },
            stock: { type: 'integer', minimum: 0, default: 0 },
            images: { type: 'array', items: { type: 'string', format: 'uri' } },
            tags: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
  },
  responses: { '201': { description: 'Product created', content: { 'application/json': { schema: { $ref: '#/components/schemas/Product' } } } } },
  security: [{ bearerAuth: [] }],
}), (req, res) => res.status(201).json({ id: '456', ...req.body }));

productsRouter.get('/:id', attachMeta({
  summary: 'Get product by ID',
  tags: ['Products'],
  responses: {
    '200': { description: 'Product details', content: { 'application/json': { schema: { $ref: '#/components/schemas/Product' } } } },
    '404': { description: 'Product not found' },
  },
}), (req, res) => res.json({ id: req.params.id }));

productsRouter.patch('/:id', attachMeta({
  summary: 'Partial update product',
  tags: ['Products'],
  requestBody: {
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            price: { type: 'number' },
            stock: { type: 'integer' },
          },
        },
      },
    },
  },
  responses: {
    '200': { description: 'Updated product' },
    '404': { description: 'Not found' },
  },
  security: [{ bearerAuth: [] }],
}), (req, res) => res.json({ id: req.params.id, ...req.body }));

productsRouter.delete('/:id', attachMeta({
  summary: 'Delete product',
  tags: ['Products'],
  security: [{ bearerAuth: [] }],
  responses: { '204': { description: 'Deleted' }, '404': { description: 'Not found' } },
}), (req, res) => res.status(204).send());

const ordersRouter = express.Router();

ordersRouter.get('/', attachMeta({
  summary: 'List orders',
  tags: ['Orders'],
  parameters: [
    { name: 'status', in: 'query', schema: { type: 'string', enum: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'] } },
    { name: 'userId', in: 'query', schema: { type: 'string' } },
  ],
  security: [{ bearerAuth: [] }],
  responses: { '200': { description: 'Order list' } },
}), (req, res) => res.json([]));

ordersRouter.post('/', attachMeta({
  summary: 'Create order',
  tags: ['Orders'],
  requestBody: {
    required: true,
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: ['items', 'shippingAddress'],
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  productId: { type: 'string' },
                  quantity: { type: 'integer', minimum: 1 },
                },
              },
            },
            shippingAddress: { $ref: '#/components/schemas/Address' },
            couponCode: { type: 'string' },
          },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  responses: { '201': { description: 'Order placed' }, '400': { description: 'Out of stock or invalid items' } },
}), (req, res) => res.status(201).json({ id: '789', status: 'pending', ...req.body }));

ordersRouter.get('/:id', attachMeta({
  summary: 'Get order by ID',
  tags: ['Orders'],
  security: [{ bearerAuth: [] }],
  responses: { '200': { description: 'Order details' }, '404': { description: 'Not found' } },
}), (req, res) => res.json({ id: req.params.id }));

ordersRouter.patch('/:id/status', attachMeta({
  summary: 'Update order status',
  tags: ['Orders'],
  requestBody: {
    required: true,
    content: {
      'application/json': {
        schema: {
          type: 'object',
          required: ['status'],
          properties: {
            status: { type: 'string', enum: ['processing', 'shipped', 'delivered', 'cancelled'] },
            trackingNumber: { type: 'string' },
          },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  responses: { '200': { description: 'Status updated' } },
}), (req, res) => res.json({ id: req.params.id, ...req.body }));

module.exports = { usersRouter, authRouter, productsRouter, ordersRouter };