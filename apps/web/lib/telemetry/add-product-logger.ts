import * as Sentry from '@sentry/nextjs';
import { API_URL, COOKIE_SESSION_SENTINEL } from '@/lib/api/index';

export type AddProductSurface =
  | 'add_page'
  | 'batch_upload'
  | 'website_import'
  | 'whatsapp_import'
  | 'single_form';

export type AddProductLogLevel = 'info' | 'warn' | 'error';

interface BaseLogOptions {
  token?: string | null;
  surface: AddProductSurface;
  action: string;
  message?: string;
  metadata?: Record<string, unknown>;
}

interface ErrorLogOptions extends BaseLogOptions {
  error: unknown;
  errorCode?: string;
  httpStatus?: number;
}

function extractErrorDetails(err: unknown): {
  message: string;
  code?: string;
  status?: number;
} {
  if (err && typeof err === 'object') {
    const obj = err as {
      message?: unknown;
      code?: unknown;
      status?: unknown;
      statusCode?: unknown;
    };
    const msg =
      typeof obj.message === 'string' && obj.message.trim()
        ? obj.message.trim()
        : err instanceof Error
          ? err.message
          : String(err);
    const code = typeof obj.code === 'string' ? obj.code : undefined;
    const status =
      typeof obj.status === 'number'
        ? obj.status
        : typeof obj.statusCode === 'number'
          ? obj.statusCode
          : undefined;
    return { message: msg, code, status };
  }
  return { message: String(err || 'Unknown error') };
}

function relayToBackend(
  token: string | null | undefined,
  payload: {
    action: string;
    surface: AddProductSurface;
    level: AddProductLogLevel;
    message?: string;
    errorCode?: string;
    httpStatus?: number;
    online?: boolean;
    metadata?: Record<string, unknown>;
  },
) {
  if (typeof window === 'undefined' || !token) return;
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token !== COOKIE_SESSION_SENTINEL) {
      headers.Authorization = `Bearer ${token}`;
    }
    void fetch(`${API_URL}/products/activity-log`, {
      method: 'POST',
      credentials: 'include',
      keepalive: true,
      headers,
      body: JSON.stringify(payload),
    }).catch(() => {
      // Telemetry must never interrupt seller workflows
    });
  } catch {
    // ignore serialization / browser errors
  }
}

/**
 * Records a seller activity on `/dashboard/products/add` as a Sentry breadcrumb
 * and relays it to backend logs (`POST /products/activity-log`).
 */
export function logAddProductActivity(opts: BaseLogOptions) {
  const online = typeof navigator !== 'undefined' ? navigator.onLine : undefined;

  try {
    Sentry.addBreadcrumb({
      category: 'add_product',
      type: 'user',
      level: 'info',
      message: `${opts.surface}:${opts.action}${opts.message ? ` — ${opts.message}` : ''}`,
      data: {
        surface: opts.surface,
        action: opts.action,
        ...(typeof online === 'boolean' ? { online } : {}),
        ...(opts.metadata || {}),
      },
    });
  } catch {
    // ignore if Sentry isn't initialized
  }

  relayToBackend(opts.token, {
    action: opts.action.slice(0, 80),
    surface: opts.surface,
    level: 'info',
    message: opts.message?.slice(0, 500),
    online,
    metadata: opts.metadata,
  });
}

/**
 * Records a warning event (e.g. validation block, oversized video, partial photo skip)
 * as a Sentry warning breadcrumb and in backend logs.
 */
export function logAddProductWarning(opts: BaseLogOptions) {
  const online = typeof navigator !== 'undefined' ? navigator.onLine : undefined;

  try {
    Sentry.addBreadcrumb({
      category: 'add_product',
      level: 'warning',
      message: `${opts.surface}:${opts.action}${opts.message ? ` — ${opts.message}` : ''}`,
      data: {
        surface: opts.surface,
        action: opts.action,
        ...(typeof online === 'boolean' ? { online } : {}),
        ...(opts.metadata || {}),
      },
    });
  } catch {
    // ignore
  }

  relayToBackend(opts.token, {
    action: opts.action.slice(0, 80),
    surface: opts.surface,
    level: 'warn',
    message: opts.message?.slice(0, 500),
    online,
    metadata: opts.metadata,
  });
}

/**
 * Captures ANY add-product / product-upload error in BOTH:
 *   1. Client Sentry (with `upload_failure: 'true'` so `beforeSend` never drops network/fetch errors)
 *   2. Backend logs AND Backend Sentry via `POST /products/activity-log` (so even ad-blocked clients or pre-request errors are visible)
 */
export function logAddProductError(opts: ErrorLogOptions) {
  const extracted = extractErrorDetails(opts.error);
  const message = opts.message || extracted.message;
  const errorCode = opts.errorCode || extracted.code;
  const httpStatus = opts.httpStatus ?? extracted.status;
  const online = typeof navigator !== 'undefined' ? navigator.onLine : undefined;

  try {
    Sentry.withScope((scope) => {
      scope.setTag('upload_failure', 'true');
      scope.setTag('product_upload_error', 'true');
      scope.setTag('add_product.surface', opts.surface);
      scope.setTag('add_product.action', opts.action);
      if (typeof httpStatus === 'number') {
        scope.setTag('http.status_code', String(httpStatus));
      }
      if (errorCode) {
        scope.setTag('upload.error_code', errorCode);
      }
      scope.setContext('add_product', {
        surface: opts.surface,
        action: opts.action,
        online: online ?? null,
        errorCode: errorCode ?? null,
        httpStatus: httpStatus ?? null,
        rawMessage: extracted.message,
        ...(opts.metadata || {}),
      });
      const wrapped = new Error(`AddProductError[${opts.surface}:${opts.action}]: ${message}`, {
        cause: opts.error,
      });
      Sentry.captureException(wrapped);
    });
  } catch {
    // ignore if Sentry isn't initialized
  }

  relayToBackend(opts.token, {
    action: opts.action.slice(0, 80),
    surface: opts.surface,
    level: 'error',
    message:
      `${message}${extracted.message && extracted.message !== message ? ` (${extracted.message})` : ''}`.slice(
        0,
        500,
      ),
    errorCode: errorCode?.slice(0, 80),
    httpStatus,
    online,
    metadata: opts.metadata,
  });
}
