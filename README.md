# App Doc Tool

Universal API documentation viewer and traffic capture utility for any local HTTP server. It ships with a demo e-commerce API spec, an Express backend that auto-docs its routes, a proxy that turns captured traffic into OpenAPI, and a React-based viewer.

## Features
- Auto-generates OpenAPI from Express routes via lightweight metadata.
- Proxy mode captures HTTP traffic from any local app and converts it to OpenAPI on the fly.
- Load specs from your running server, any public OpenAPI URL, or the built-in demo.
- Clean reader with tag filters, search, endpoint cards, and "try it" style previews.
- Health check and proxy management endpoints for quick diagnostics.

## Quick Start
1. **Install**
   ```bash
   npm install
   ```
2. **Run server**
   ```bash
   npm start
   ```
   - Backend: http://localhost:3001
   - Frontend: http://localhost:3001/frontend/index.html
   - OpenAPI (auto): http://localhost:3001/_docs/openapi.json
   - Routes list: http://localhost:3001/_docs/routes
3. **Use the viewer** in your browser and pick a mode:
   - **Local**: fetch OpenAPI from your Express server (`/_docs/openapi.json`).
   - **Public**: load any public OpenAPI JSON URL (petstore, GitHub, Stripe, NASA presets included).
   - **Proxy**: start the proxy to watch another local server and auto-build a spec from observed requests.

## Proxy Mode
1. Start your target API locally (e.g., http://localhost:8080).
2. In the viewer, switch to **Proxy**, set target URL and proxy port (default 3002), then **Start Proxy**.
3. Point your API client (Postman, app, curl) at the proxy port to generate traffic.
4. The viewer polls `/_proxy/status` and `/_proxy/spec` to surface captured endpoints; clear with `/_proxy/clear`.

## Backend Endpoints
- API routers: `/api/users`, `/api/auth`, `/api/products`, `/api/orders` (with rich OpenAPI metadata).
- Docs: `/_docs/openapi.json`, `/_docs/routes`.
- Proxy control: `/_proxy/start`, `/_proxy/stop`, `/_proxy/status`, `/_proxy/spec`, `/_proxy/clear`.
- Health: `/health`.

## Project Structure
- Backend Express app with auto-doc + proxy: see backend files.
- React viewer (vanilla React via script tags) in frontend/src with components for sidebar, cards, overview, and proxy controls.
- Demo + public spec presets under frontend/src/data.

## Development Notes
- Node scripts: `npm start` runs backend/server.js; frontend is served statically from `/frontend`.
- Dependencies: express, cors, body-parser, http-proxy; puppeteer is a devDependency (optional).
- Adjust default server URL or proxy ports in frontend/src/components/App.js if needed.

## Status
License not specified.
