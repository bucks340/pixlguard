// Cloudflare Worker entry for the PixlGuard website.
//
// /api/* requests are handled by this Worker (Litecoin checkout + license
// activation, backed by D1). Everything else is served from the static assets
// in ./public via the ASSETS binding. Only /api/* is routed here because
// wrangler.jsonc sets `assets.run_worker_first` to ["/api/*"].

import {
  handleActivate,
  handleAndroidUpdate,
  handleCreateOrder,
  handleMacosUpdate,
  handleWindowsUpdate,
  handleDeactivate,
  handleDevices,
  handleGetOrder,
  handleStatus,
  handleSubmitTx,
  handleValidate,
} from './api.js';
import { ApiError, errorResponse, json } from './util.js';

function methodNotAllowed(allowed) {
  return new ApiError(405, 'METHOD_NOT_ALLOWED', `Use ${allowed} for this endpoint.`);
}

async function route(request, env) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  if (path === '/api/status') {
    if (method !== 'GET') throw methodNotAllowed('GET');
    return { status: 200, body: await handleStatus(env) };
  }

  if (path === '/api/updates/android') {
    if (method !== 'GET') throw methodNotAllowed('GET');
    return { status: 200, body: await handleAndroidUpdate(env) };
  }

  if (path === '/api/updates/windows') {
    if (method !== 'GET') throw methodNotAllowed('GET');
    return { status: 200, body: await handleWindowsUpdate(env) };
  }

  if (path === '/api/updates/macos') {
    if (method !== 'GET') throw methodNotAllowed('GET');
    return { status: 200, body: await handleMacosUpdate(env) };
  }

  if (path === '/api/orders') {
    if (method !== 'POST') throw methodNotAllowed('POST');
    return { status: 201, body: await handleCreateOrder(request, env) };
  }

  let match = path.match(/^\/api\/orders\/([^/]+)$/);
  if (match) {
    if (method !== 'GET') throw methodNotAllowed('GET');
    return { status: 200, body: await handleGetOrder(env, match[1]) };
  }

  match = path.match(/^\/api\/orders\/([^/]+)\/tx$/);
  if (match) {
    if (method !== 'POST') throw methodNotAllowed('POST');
    return { status: 200, body: await handleSubmitTx(request, env, match[1]) };
  }

  if (path === '/api/license/activate') {
    if (method !== 'POST') throw methodNotAllowed('POST');
    return { status: 200, body: await handleActivate(request, env) };
  }

  if (path === '/api/license/validate') {
    if (method !== 'POST') throw methodNotAllowed('POST');
    return { status: 200, body: await handleValidate(request, env) };
  }

  if (path === '/api/license/devices') {
    if (method !== 'POST') throw methodNotAllowed('POST');
    return { status: 200, body: await handleDevices(request, env) };
  }

  if (path === '/api/license/deactivate') {
    if (method !== 'POST') throw methodNotAllowed('POST');
    return { status: 200, body: await handleDeactivate(request, env) };
  }

  throw new ApiError(404, 'NOT_FOUND', 'Unknown API route.');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) {
      if (env.ASSETS && typeof env.ASSETS.fetch === 'function') return env.ASSETS.fetch(request);
      return new Response('Not found', { status: 404 });
    }
    try {
      const result = await route(request, env);
      return json(result.body, result.status);
    } catch (err) {
      return errorResponse(err);
    }
  },
};
