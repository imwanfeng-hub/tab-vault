/**
 * TabVault License Verification Proxy (Cloudflare Worker)
 *
 * Aligned with X-Vault's production license proxy architecture.
 * Keeps your Creem API Key strictly server-side inside Cloudflare Worker Secrets
 * so the browser extension never embeds any secret credentials.
 *
 * Endpoints:
 *   GET  /health                  -> service & mode health check
 *   POST /api/license/activate    -> proxies to Creem /v1/licenses/activate
 *   POST /api/license/validate    -> proxies to Creem /v1/licenses/validate
 *   POST /api/license/deactivate  -> proxies to Creem /v1/licenses/deactivate
 *
 * Required Secret:
 *   wrangler secret put CREEM_API_KEY
 *
 * Optional Vars (wrangler.toml):
 *   CREEM_MODE       = "live" | "test"   (default: "live")
 *   CREEM_PRODUCT_ID = "prod_..."        (optional extra product match guard)
 */

const CREEM_BASE_URLS = {
  live: 'https://api.creem.io/v1',
  test: 'https://test-api.creem.io/v1',
};

const MAX_KEY_LENGTH = 128;
const MAX_INSTANCE_NAME_LENGTH = 100;
const MAX_INSTANCE_ID_LENGTH = 128;

function buildCorsHeaders(request) {
  const origin = request.headers.get('Origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(request, payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...buildCorsHeaders(request),
    },
  });
}

function getCreemMode(env) {
  return env.CREEM_MODE === 'test' ? 'test' : 'live';
}

function getCreemBaseUrl(env) {
  return CREEM_BASE_URLS[getCreemMode(env)];
}

function extractCreemErrorMessage(data, fallback) {
  if (!data || typeof data !== 'object') return fallback;
  if (typeof data.message === 'string' && data.message.trim()) return data.message.trim();
  if (Array.isArray(data.message) && data.message.length > 0) {
    return data.message.map(String).join('; ');
  }
  if (typeof data.error === 'string' && data.error.trim()) return data.error.trim();
  return fallback;
}

function extractProductId(data) {
  if (!data || typeof data !== 'object') return null;
  if (typeof data.product_id === 'string') return data.product_id;
  if (typeof data.product === 'string') return data.product;
  if (data.product && typeof data.product === 'object' && typeof data.product.id === 'string') {
    return data.product.id;
  }
  return null;
}

async function parseJsonBody(request) {
  try {
    const body = await request.json();
    return body && typeof body === 'object' ? body : null;
  } catch {
    return null;
  }
}

async function callCreemApi(env, path, payload) {
  if (!env.CREEM_API_KEY) {
    return {
      ok: false,
      status: 503,
      data: null,
      error: 'License proxy is missing CREEM_API_KEY secret.',
    };
  }

  const url = `${getCreemBaseUrl(env)}${path}`;
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': env.CREEM_API_KEY,
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    return {
      ok: false,
      status: 502,
      data: null,
      error: `Upstream Creem API unreachable: ${err instanceof Error ? err.message : 'network error'}`,
    };
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      data,
      error: extractCreemErrorMessage(data, `Creem rejected request (HTTP ${response.status}).`),
    };
  }

  return {
    ok: true,
    status: response.status,
    data,
    error: null,
  };
}

function normalizeLicenseResult(data, fallbackKey, fallbackInstanceId = null) {
  const instance = data && typeof data.instance === 'object' ? data.instance : null;
  return {
    status: typeof data?.status === 'string' ? data.status : 'unknown',
    key: typeof data?.key === 'string' ? data.key : fallbackKey,
    instance_id:
      (typeof instance?.id === 'string' && instance.id) ||
      (typeof data?.instance_id === 'string' && data.instance_id) ||
      fallbackInstanceId,
    instance_status: typeof instance?.status === 'string' ? instance.status : null,
    activation: typeof data?.activation === 'number' ? data.activation : null,
    activation_limit: typeof data?.activation_limit === 'number' ? data.activation_limit : null,
    expires_at: data?.expires_at ?? null,
  };
}

async function handleActivate(request, env) {
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse(request, { ok: false, message: 'Invalid JSON request body.' }, 400);
  }

  const key = typeof body.key === 'string' ? body.key.trim() : '';
  const rawInstanceName =
    typeof body.instance_name === 'string' && body.instance_name.trim()
      ? body.instance_name.trim()
      : 'TabVault Browser Extension';
  const instanceName = rawInstanceName.slice(0, MAX_INSTANCE_NAME_LENGTH);

  if (!key || key.length > MAX_KEY_LENGTH) {
    return jsonResponse(request, { ok: false, message: 'Please enter a valid license key.' }, 400);
  }

  const upstream = await callCreemApi(env, '/licenses/activate', {
    key,
    instance_name: instanceName,
  });

  if (!upstream.ok) {
    const clientStatus = upstream.status >= 500 ? 502 : upstream.status;
    return jsonResponse(
      request,
      {
        ok: false,
        status: 'invalid',
        message: upstream.error,
      },
      clientStatus
    );
  }

  // Optional guard: make sure license belongs to TabVault if CREEM_PRODUCT_ID is configured
  const expectedProductId = typeof env.CREEM_PRODUCT_ID === 'string' ? env.CREEM_PRODUCT_ID.trim() : '';
  if (expectedProductId) {
    const actualProductId = extractProductId(upstream.data);
    if (actualProductId && actualProductId !== expectedProductId) {
      return jsonResponse(
        request,
        {
          ok: false,
          status: 'wrong_product',
          message: 'This license key does not belong to TabVault Pro.',
        },
        403
      );
    }
  }

  const normalized = normalizeLicenseResult(upstream.data, key);
  const isActive =
    normalized.status === 'active' &&
    (!normalized.instance_status || normalized.instance_status === 'active');

  if (!isActive) {
    return jsonResponse(
      request,
      {
        ok: false,
        ...normalized,
        message: `License key status is "${normalized.status}". Please contact support.`,
      },
      403
    );
  }

  return jsonResponse(request, {
    ok: true,
    ...normalized,
    message: 'TabVault Pro Lifetime license verified and activated!',
  });
}

async function handleValidate(request, env) {
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse(request, { ok: false, message: 'Invalid JSON request body.' }, 400);
  }

  const key = typeof body.key === 'string' ? body.key.trim() : '';
  const instanceId = typeof body.instance_id === 'string' ? body.instance_id.trim() : '';

  if (!key || key.length > MAX_KEY_LENGTH) {
    return jsonResponse(request, { ok: false, message: 'Missing or invalid license key.' }, 400);
  }
  if (!instanceId || instanceId.length > MAX_INSTANCE_ID_LENGTH) {
    return jsonResponse(request, { ok: false, message: 'Missing or invalid instance_id.' }, 400);
  }

  const upstream = await callCreemApi(env, '/licenses/validate', {
    key,
    instance_id: instanceId,
  });

  if (!upstream.ok) {
    const clientStatus = upstream.status >= 500 ? 502 : upstream.status;
    return jsonResponse(
      request,
      {
        ok: false,
        status: 'invalid',
        message: upstream.error,
      },
      clientStatus
    );
  }

  const normalized = normalizeLicenseResult(upstream.data, key, instanceId);
  const isActive =
    normalized.status === 'active' &&
    (!normalized.instance_status || normalized.instance_status === 'active');

  return jsonResponse(
    request,
    {
      ok: isActive,
      ...normalized,
      message: isActive
        ? 'License is active.'
        : `License status is "${normalized.status}".`,
    },
    isActive ? 200 : 403
  );
}

async function handleDeactivate(request, env) {
  const body = await parseJsonBody(request);
  if (!body) {
    return jsonResponse(request, { ok: false, message: 'Invalid JSON request body.' }, 400);
  }

  const key = typeof body.key === 'string' ? body.key.trim() : '';
  const instanceId = typeof body.instance_id === 'string' ? body.instance_id.trim() : '';

  if (!key || key.length > MAX_KEY_LENGTH || !instanceId || instanceId.length > MAX_INSTANCE_ID_LENGTH) {
    return jsonResponse(
      request,
      { ok: false, message: 'Both key and instance_id are required to deactivate.' },
      400
    );
  }

  const upstream = await callCreemApi(env, '/licenses/deactivate', {
    key,
    instance_id: instanceId,
  });

  if (!upstream.ok) {
    const clientStatus = upstream.status >= 500 ? 502 : upstream.status;
    return jsonResponse(
      request,
      {
        ok: false,
        message: upstream.error,
      },
      clientStatus
    );
  }

  return jsonResponse(request, {
    ok: true,
    message: 'License instance deactivated and seat released.',
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(request),
      });
    }

    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    if (request.method === 'GET' && (pathname === '/' || pathname === '/health')) {
      return jsonResponse(request, {
        ok: true,
        service: 'tab-vault-license-proxy',
        mode: getCreemMode(env),
        configured: Boolean(env.CREEM_API_KEY),
      });
    }

    if (request.method === 'POST') {
      if (pathname === '/api/license/activate') {
        return handleActivate(request, env);
      }
      if (pathname === '/api/license/validate') {
        return handleValidate(request, env);
      }
      if (pathname === '/api/license/deactivate') {
        return handleDeactivate(request, env);
      }
    }

    return jsonResponse(request, { ok: false, message: 'Not Found' }, 404);
  },
};
