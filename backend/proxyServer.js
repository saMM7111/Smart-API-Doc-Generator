const http = require('http');
const httpProxy = require('http-proxy');
const { TrafficStore } = require('./trafficStore');

class ProxyManager {
  constructor() {
    this.proxy = null;
    this.server = null;
    this.store = new TrafficStore();
    this.targetUrl = null;
    this.proxyPort = null;
    this.running = false;
  }

  start(targetUrl, proxyPort = 3002) {
    return new Promise((resolve, reject) => {
      if (this.running) {
        reject(new Error('Proxy is already running. Stop it first.'));
        return;
      }

      this.targetUrl = targetUrl;
      this.proxyPort = proxyPort;

      this.proxy = httpProxy.createProxyServer({
        target: targetUrl,
        changeOrigin: true,
        selfHandleResponse: true,
      });

     
      this.proxy.on('proxyRes', (proxyRes, req, res) => {
        const chunks = [];

        proxyRes.on('data', chunk => chunks.push(chunk));

        proxyRes.on('end', () => {
          const rawBody = Buffer.concat(chunks);

          let resBody = null;
          const contentType = proxyRes.headers['content-type'] || '';
          if (contentType.includes('application/json')) {
            try {
              resBody = JSON.parse(rawBody.toString('utf-8'));
            } catch {}
          }

          let reqBody = null;
          if (req._capturedBody) {
            try {
              reqBody = JSON.parse(req._capturedBody);
            } catch {}
          }

          this.store.record({
            method: req.method,
            path: req.url, 
            reqHeaders: req.headers,
            reqBody,
            statusCode: proxyRes.statusCode,
            resHeaders: proxyRes.headers,
            resBody,
          });


          res.writeHead(proxyRes.statusCode, proxyRes.headers);
          res.end(rawBody);
        });
      });

      this.proxy.on('error', (err, req, res) => {
        console.error(`[Proxy Error] ${err.message}`);
        if (res && !res.headersSent) {
          res.writeHead(502, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            error: 'Proxy Error',
            message: `Could not reach target: ${err.message}`,
          }));
        }
      });

      this.server = http.createServer((req, res) => {
        if (['POST', 'PUT', 'PATCH'].includes(req.method)) {
          const bodyChunks = [];
          req.on('data', chunk => bodyChunks.push(chunk));
          req.on('end', () => {
            req._capturedBody = Buffer.concat(bodyChunks).toString('utf-8');
            this.proxy.web(req, res);
          });
        } else {
          this.proxy.web(req, res);
        }
      });

      this.server.on('error', err => {
        this.running = false;
        reject(new Error(`Failed to start proxy: ${err.message}`));
      });

      this.server.listen(proxyPort, () => {
        this.running = true;
        console.log(`[Proxy] Listening on http://localhost:${proxyPort} → ${targetUrl}`);
        resolve({
          proxyPort,
          targetUrl,
          message: `Proxy running on port ${proxyPort}, forwarding to ${targetUrl}`,
        });
      });
    });
  }

 
  stop() {
    return new Promise((resolve) => {
      if (!this.running) {
        resolve({ message: 'Proxy was not running.' });
        return;
      }

      this.server.close(() => {
        if (this.proxy) this.proxy.close();
        this.running = false;
        console.log('[Proxy] Stopped.');
        resolve({ message: 'Proxy stopped.' });
      });


      setTimeout(() => {
        this.running = false;
        resolve({ message: 'Proxy force-stopped.' });
      }, 3000);
    });
  }

  
  getStatus() {
    const stats = this.store.getStats();
    return {
      running: this.running,
      targetUrl: this.targetUrl,
      proxyPort: this.proxyPort,
      endpointCount: stats.endpointCount,
      totalRequests: stats.totalRequests,
      endpoints: stats.endpoints,
    };
  }

  
  getSpec(config = {}) {
    return this.store.buildSpec({
      ...config,
      serverUrl: this.targetUrl || config.serverUrl,
    });
  }

  
  clearTraffic() {
    this.store.clear();
  }
}

module.exports = { ProxyManager };
