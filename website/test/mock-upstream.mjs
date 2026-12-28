// Tiny local mock for the upstream services used by the licensing Worker:
//   - EUR/LTC rate sources (Kraken / Coinbase / Bitstamp shaped responses)
//   - Esplora-style Litecoin API (/api/tx/:txid, /api/blocks/tip/height)
//   - /control/* endpoints to set the mocked rate, tip height and transactions
//
// Used only by the local end-to-end test (test/e2e.mjs). No dependencies.
// Usage: node test/mock-upstream.mjs [port]

import http from 'node:http';

const port = Number(process.argv[2] || 8788);
const state = {
  rate: 50,
  tip: 1_000_000,
  txs: new Map(),
};

function send(res, status, body, type = 'application/json') {
  const payload = type === 'application/json' ? JSON.stringify(body) : String(body);
  res.writeHead(status, { 'content-type': type, 'content-length': Buffer.byteLength(payload) });
  res.end(payload);
}

async function readBody(req) {
  let text = '';
  for await (const chunk of req) text += chunk;
  if (!text) return {};
  return JSON.parse(text);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${port}`);
    const path = url.pathname;

    if (path === '/kraken' && req.method === 'GET') {
      return send(res, 200, { error: [], result: { XLTCZEUR: { c: [String(state.rate), '1', '1'] } } });
    }
    if (path === '/coinbase' && req.method === 'GET') {
      return send(res, 200, { data: { amount: String(state.rate), base: 'LTC', currency: 'EUR' } });
    }
    if (path === '/bitstamp' && req.method === 'GET') {
      return send(res, 200, { last: String(state.rate) });
    }
    if (path === '/api/blocks/tip/height' && req.method === 'GET') {
      return send(res, 200, String(state.tip), 'text/plain');
    }
    const txMatch = path.match(/^\/api\/tx\/([0-9a-f]{64})$/);
    if (txMatch && req.method === 'GET') {
      const tx = state.txs.get(txMatch[1]);
      if (!tx) return send(res, 404, { error: 'Transaction not found' });
      return send(res, 200, tx);
    }

    if (path === '/control/reset' && req.method === 'POST') {
      const body = await readBody(req);
      state.rate = Number(body.rate ?? 50);
      state.tip = Number(body.tip ?? 1_000_000);
      state.txs.clear();
      return send(res, 200, { ok: true, rate: state.rate, tip: state.tip });
    }
    if (path === '/control/state' && req.method === 'GET') {
      return send(res, 200, { rate: state.rate, tip: state.tip, txids: [...state.txs.keys()] });
    }
    if (path === '/control/tip' && req.method === 'POST') {
      const body = await readBody(req);
      state.tip = Number(body.tip);
      return send(res, 200, { ok: true, tip: state.tip });
    }
    if (path === '/control/rate' && req.method === 'POST') {
      const body = await readBody(req);
      state.rate = Number(body.rate);
      return send(res, 200, { ok: true, rate: state.rate });
    }
    if (path === '/control/tx' && req.method === 'POST') {
      const body = await readBody(req);
      if (!/^[0-9a-f]{64}$/.test(body.txid || '')) return send(res, 400, { error: 'bad txid' });
      const confirmed = body.confirmed === true;
      const tx = {
        txid: body.txid,
        status: confirmed
          ? {
              confirmed: true,
              block_height: body.block_height,
              block_time: body.block_time ?? 1_798_500_000,
            }
          : { confirmed: false },
        vout: (body.outputs || []).map((out) => ({
          scriptpubkey_address: out.address,
          value: out.value,
        })),
      };
      state.txs.set(body.txid, tx);
      return send(res, 200, { ok: true });
    }

    return send(res, 404, { error: 'mock route not found' });
  } catch (err) {
    return send(res, 400, { error: String(err && err.message ? err.message : err) });
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`mock upstream listening on http://127.0.0.1:${port}`);
});
