const DEMO_SPEC = {
  openapi: '3.0.3',
  info: {
    title: 'E-Commerce API',
    version: '2.1.0',
    description: 'Full-featured e-commerce REST API with authentication, user management, product catalog, and order processing. Connect to your Express server to load a live spec.',
  },
  servers: [{ url: 'http://localhost:3001' }],
  tags: [
    { name: 'Auth',     description: 'Authentication operations'    },
    { name: 'Users',    description: 'User management operations'   },
    { name: 'Products', description: 'Product catalog operations'   },
    { name: 'Orders',   description: 'Order processing operations'  },
  ],
  paths: {
    '/api/auth/login': { post: { summary: 'User login', description: 'Authenticates a user and returns a JWT access token.', tags: ['Auth'], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email','password'], properties: { email: { type: 'string', format: 'email', example: 'alice@example.com' }, password: { type: 'string', format: 'password', example: 'SecurePass123!' } } } } } }, responses: { '200': { description: 'Login successful', content: { 'application/json': { schema: { type: 'object', properties: { token: { type: 'string' }, refreshToken: { type: 'string' }, expiresIn: { type: 'integer', example: 3600 } } } } } }, '401': { description: 'Invalid credentials' } } } },
    '/api/auth/logout': { post: { summary: 'User logout', tags: ['Auth'], security: [{ bearerAuth: [] }], responses: { '204': { description: 'Logged out' } } } },
    '/api/auth/refresh': { post: { summary: 'Refresh access token', tags: ['Auth'], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['refreshToken'], properties: { refreshToken: { type: 'string' } } } } } }, responses: { '200': { description: 'New token' }, '401': { description: 'Invalid token' } } } },
    '/api/auth/forgot-password': { post: { summary: 'Request password reset', tags: ['Auth'], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email'], properties: { email: { type: 'string', format: 'email' } } } } } }, responses: { '200': { description: 'Reset email sent' } } } },
    '/api/users': {
      get: { summary: 'List all users', description: 'Returns a paginated list of all users.', tags: ['Users'], parameters: [{ name: 'page', in: 'query', schema: { type: 'integer', default: 1 }, description: 'Page number' }, { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 }, description: 'Items per page' }, { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Search by name or email' }, { name: 'role', in: 'query', schema: { type: 'string', enum: ['admin', 'user', 'moderator'] } }], security: [{ bearerAuth: [] }], responses: { '200': { description: 'User list' } } },
      post: { summary: 'Create a new user', tags: ['Users'], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['name','email','password'], properties: { name: { type: 'string', example: 'Alice Smith' }, email: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password', minLength: 8 }, role: { type: 'string', enum: ['admin','user','moderator'], default: 'user' } } } } } }, responses: { '201': { description: 'Created' }, '409': { description: 'Email in use' } } },
    },
    '/api/users/{id}': {
      get:    { summary: 'Get user by ID', tags: ['Users'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' }, description: 'User ID' }], security: [{ bearerAuth: [] }], responses: { '200': { description: 'User found' }, '404': { description: 'Not found' } } },
      put:    { summary: 'Update user',    tags: ['Users'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { name: { type: 'string' }, email: { type: 'string' }, role: { type: 'string' } } } } } }, security: [{ bearerAuth: [] }], responses: { '200': { description: 'Updated' }, '404': { description: 'Not found' } } },
      delete: { summary: 'Delete user',    tags: ['Users'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], security: [{ bearerAuth: [] }], responses: { '204': { description: 'Deleted' }, '404': { description: 'Not found' } } },
    },
    '/api/products': {
      get:  { summary: 'List products',   tags: ['Products'], parameters: [{ name: 'category', in: 'query', schema: { type: 'string' } }, { name: 'minPrice', in: 'query', schema: { type: 'number' } }, { name: 'maxPrice', in: 'query', schema: { type: 'number' } }, { name: 'inStock', in: 'query', schema: { type: 'boolean' } }, { name: 'sort', in: 'query', schema: { type: 'string', enum: ['price_asc','price_desc','newest','rating'] } }], responses: { '200': { description: 'Product list' } } },
      post: { summary: 'Create product',  tags: ['Products'], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['name','price','category'], properties: { name: { type: 'string', example: 'Wireless Headphones' }, description: { type: 'string' }, price: { type: 'number', example: 99.99 }, category: { type: 'string' }, stock: { type: 'integer', default: 0 }, tags: { type: 'array', items: { type: 'string' } } } } } } }, security: [{ bearerAuth: [] }], responses: { '201': { description: 'Created' } } },
    },
    '/api/products/{id}': {
      get:    { summary: 'Get product by ID',       tags: ['Products'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Found' }, '404': { description: 'Not found' } } },
      patch:  { summary: 'Partial update product',  tags: ['Products'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { content: { 'application/json': { schema: { type: 'object', properties: { name: { type: 'string' }, price: { type: 'number' }, stock: { type: 'integer' } } } } } }, security: [{ bearerAuth: [] }], responses: { '200': { description: 'Updated' } } },
      delete: { summary: 'Delete product',          tags: ['Products'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], security: [{ bearerAuth: [] }], responses: { '204': { description: 'Deleted' } } },
    },
    '/api/orders': {
      get:  { summary: 'List orders',  tags: ['Orders'], parameters: [{ name: 'status', in: 'query', schema: { type: 'string', enum: ['pending','processing','shipped','delivered','cancelled'] } }, { name: 'userId', in: 'query', schema: { type: 'string' } }], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Order list' } } },
      post: { summary: 'Create order', tags: ['Orders'], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['items','shippingAddress'], properties: { items: { type: 'array', items: { type: 'object', properties: { productId: { type: 'string' }, quantity: { type: 'integer', minimum: 1 } } } }, shippingAddress: { $ref: '#/components/schemas/Address' }, couponCode: { type: 'string' } } } } } }, security: [{ bearerAuth: [] }], responses: { '201': { description: 'Order placed' }, '400': { description: 'Out of stock' } } },
    },
    '/api/orders/{id}': {
      get: { summary: 'Get order by ID', tags: ['Orders'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], security: [{ bearerAuth: [] }], responses: { '200': { description: 'Found' }, '404': { description: 'Not found' } } },
    },
    '/api/orders/{id}/status': {
      patch: { summary: 'Update order status', tags: ['Orders'], parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['processing','shipped','delivered','cancelled'] }, trackingNumber: { type: 'string' } } } } } }, security: [{ bearerAuth: [] }], responses: { '200': { description: 'Updated' } } },
    },
  },
  components: {
    schemas: {
      User:       { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string', format: 'email' }, role: { type: 'string', enum: ['admin','user','moderator'] }, createdAt: { type: 'string', format: 'date-time' } } },
      Product:    { type: 'object', properties: { id: { type: 'string' }, name: { type: 'string' }, price: { type: 'number' }, category: { type: 'string' }, stock: { type: 'integer' } } },
      Address:    { type: 'object', required: ['street','city','country'], properties: { street: { type: 'string' }, city: { type: 'string' }, state: { type: 'string' }, zipCode: { type: 'string' }, country: { type: 'string' } } },
      Pagination: { type: 'object', properties: { page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, pages: { type: 'integer' } } },
      Error:      { type: 'object', properties: { error: { type: 'string' }, message: { type: 'string' } } },
    },
    securitySchemes: {
      bearerAuth: { type: 'http',   scheme: 'bearer', bearerFormat: 'JWT' },
      apiKey:     { type: 'apiKey', in: 'header',     name: 'X-API-Key'   },
    },
  },
};