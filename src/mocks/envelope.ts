/**
 * Helpers for MSW handlers.
 *
 * Wraps payloads in the `{ data, meta }` envelope from src/types/api.ts so
 * the api-client's response interceptor can unwrap them uniformly.
 */

import { HttpResponse } from "msw";

let requestCounter = 0;

function nextMeta(requestId?: string) {
  return {
    requestId: requestId ?? `mock_${++requestCounter}`,
    serverTime: new Date().toISOString(),
  };
}

/** Wrap `data` in the success envelope and return a 200 (or chosen status). */
export function envelope<T>(data: T, init?: { status?: number; requestId?: string }) {
  return HttpResponse.json(
    { data, meta: nextMeta(init?.requestId) },
    { status: init?.status ?? 200 },
  );
}

/** Empty 204-style success — uses `null` data because 204 cannot have a JSON body. */
export function envelopeNoContent() {
  return new HttpResponse(null, { status: 204 });
}

/** Standard error envelope. */
export function envelopeError(opts: {
  code: string;
  message: string;
  retryable?: boolean;
  status?: number;
}) {
  return HttpResponse.json(
    {
      error: {
        code: opts.code,
        message: opts.message,
        retryable: opts.retryable ?? false,
      },
      meta: nextMeta(),
    },
    { status: opts.status ?? 400 },
  );
}
