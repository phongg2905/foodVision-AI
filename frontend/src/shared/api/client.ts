import { ErrorResponse } from './types';

const DEFAULT_BASE_URL = '/api/v1';

export type AccessTokenGetter = () => string | null;

let registeredTokenGetter: AccessTokenGetter | null = null;
let unauthorizedHandler: ((token: string) => void) | null = null;

export function registerUnauthorizedHandler(handler: ((token: string) => void) | null): void {
  unauthorizedHandler = handler;
}

function reportUnauthorized(error: ApiClientError, headers?: HeadersInit): void {
  if (error.status !== 401) return;
  const authorization = new Headers(headers).get('Authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : null;
  // A delayed 401 from user A must never expire user B's newer session.
  if (token && token === getRegisteredAccessToken()) unauthorizedHandler?.(token);
}

/**
 * Đăng ký hàm lấy access_token hiện hành từ AuthProvider (F6.1).
 * Mọi lời gọi API đều tự động đính kèm Authorization: Bearer <token> khi có phiên đăng nhập.
 */
export function registerAccessTokenGetter(
  getter: AccessTokenGetter | null
): void {
  registeredTokenGetter = getter;
}

export function getRegisteredAccessToken(): string | null {
  try {
    const token = registeredTokenGetter ? registeredTokenGetter() : null;
    return token && token.trim().length > 0 ? token.trim() : null;
  } catch {
    return null;
  }
}

function buildHeadersWithAuth(
  baseHeaders: Record<string, string>
): Record<string, string> {
  const token = getRegisteredAccessToken();
  if (!token) {
    return { ...baseHeaders };
  }
  return {
    ...baseHeaders,
    Authorization: `Bearer ${token}`,
  };
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env?.VITE_API_BASE_URL;
  return typeof configured === 'string' && configured.trim().length > 0
    ? configured.replace(/\/+$/, '')
    : DEFAULT_BASE_URL;
}

export function isForceMockMode(): boolean {
  const mode = import.meta.env?.VITE_API_MOCK_MODE;
  return mode === 'true';
}

export function isFallbackAllowed(): boolean {
  const mode = import.meta.env?.VITE_API_MOCK_MODE;
  return mode === 'true';
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly traceId?: string;

  constructor(status: number, code: string, message: string, traceId?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.traceId = traceId;
  }
}

function isAbortError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  return (err as { name?: string }).name === 'AbortError';
}

function parseErrorEnvelope(
  status: number,
  body: Partial<ErrorResponse> | null
): ApiClientError {
  const code = body?.code ?? body?.error?.code ?? 'HTTP_ERROR';
  const message = status === 401
    ? 'Phiên đăng nhập cần được xác thực lại. Đăng nhập để tiếp tục; thao tác chưa được tự động gửi lại.'
    : body?.message ?? body?.error?.message ?? `Lỗi HTTP ${status}`;
  const traceId = body?.request_id ?? body?.error?.trace_id;
  return new ApiClientError(status, code, message, traceId);
}

async function executeJsonRequestWithFallback<T>(
  url: string,
  init: RequestInit,
  fallbackFn: () => T | Promise<T>
): Promise<T> {
  if (isForceMockMode()) {
    return await fallbackFn();
  }

  try {
    const response = await fetch(url, init);
    const contentType = response.headers.get('content-type') ?? '';

    if (!contentType.includes('application/json')) {
      throw new ApiClientError(
        response.status,
        'NON_JSON_RESPONSE',
        'Phản hồi từ máy chủ không đúng định dạng JSON.'
      );
    }

    if (!response.ok) {
      const errorBody = (await response.json()) as Partial<ErrorResponse>;
      // Chỉ dùng dữ liệu mẫu khi người dùng cấu hình chế độ demo rõ ràng.
      throw parseErrorEnvelope(response.status, errorBody);
    }

    return (await response.json()) as T;
  } catch (err) {
    if (isAbortError(err)) {
      throw err;
    }
    if (err instanceof ApiClientError) {
      reportUnauthorized(err, init.headers);
      throw err;
    }
    if (err instanceof TypeError && isFallbackAllowed()) {
      return await fallbackFn();
    }
    throw err;
  }
}

/**
 * Thực thi GET request tới Backend API (hỗ trợ AbortSignal & tự động đính Bearer token).
 */
export async function apiGetWithFallback<T>(
  path: string,
  queryParams: Record<string, string | number | boolean | undefined | null>,
  fallbackFn: () => T | Promise<T>,
  signal?: AbortSignal
): Promise<T> {
  const searchParams = new URLSearchParams();
  Object.entries(queryParams).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });

  const queryString = searchParams.toString();
  const url = `${getApiBaseUrl()}${path}${queryString ? `?${queryString}` : ''}`;

  return executeJsonRequestWithFallback<T>(
    url,
    {
      method: 'GET',
      headers: buildHeadersWithAuth({
        Accept: 'application/json',
      }),
      signal,
    },
    fallbackFn
  );
}

/**
 * Thực thi POST request JSON tới Backend API (hỗ trợ AbortSignal & tự động đính Bearer token).
 */
export async function apiPostWithFallback<TBody, TRes>(
  path: string,
  body: TBody,
  fallbackFn: () => TRes | Promise<TRes>,
  signal?: AbortSignal
): Promise<TRes> {
  const url = `${getApiBaseUrl()}${path}`;

  return executeJsonRequestWithFallback<TRes>(
    url,
    {
      method: 'POST',
      headers: buildHeadersWithAuth({
        Accept: 'application/json',
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify(body),
      signal,
    },
    fallbackFn
  );
}

/**
 * Thực thi PUT request JSON tới Backend API (hỗ trợ AbortSignal & tự động đính Bearer token).
 */
export async function apiPutWithFallback<TBody, TRes>(
  path: string,
  body: TBody,
  fallbackFn: () => TRes | Promise<TRes>,
  signal?: AbortSignal
): Promise<TRes> {
  const url = `${getApiBaseUrl()}${path}`;

  return executeJsonRequestWithFallback<TRes>(
    url,
    {
      method: 'PUT',
      headers: buildHeadersWithAuth({
        Accept: 'application/json',
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify(body),
      signal,
    },
    fallbackFn
  );
}

/**
 * Thực thi PATCH request JSON tới Backend API (hỗ trợ AbortSignal & tự động đính Bearer token).
 */
export async function apiPatchWithFallback<TBody, TRes>(
  path: string,
  body: TBody,
  fallbackFn: () => TRes | Promise<TRes>,
  signal?: AbortSignal
): Promise<TRes> {
  const url = `${getApiBaseUrl()}${path}`;

  return executeJsonRequestWithFallback<TRes>(
    url,
    {
      method: 'PATCH',
      headers: buildHeadersWithAuth({
        Accept: 'application/json',
        'Content-Type': 'application/json',
      }),
      body: JSON.stringify(body),
      signal,
    },
    fallbackFn
  );
}

/**
 * Thực thi DELETE request (hỗ trợ chuẩn phản hồi 204 No Content & lỗi JSON có cấu trúc).
 */
export async function apiDeleteWithFallback(
  path: string,
  fallbackFn: () => void | Promise<void>,
  signal?: AbortSignal
): Promise<void> {
  if (isForceMockMode()) {
    await fallbackFn();
    return;
  }

  const url = `${getApiBaseUrl()}${path}`;
  const headers = buildHeadersWithAuth({ Accept: 'application/json' });

  try {
    const response = await fetch(url, {
      method: 'DELETE',
      headers,
      signal,
    });

    if (response.status === 204) {
      return;
    }

    if (!response.ok) {
      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        const errorBody = (await response.json()) as Partial<ErrorResponse>;
        throw parseErrorEnvelope(response.status, errorBody);
      }
      throw new ApiClientError(
        response.status,
        'HTTP_ERROR',
        `Yêu cầu xóa không thành công (HTTP ${response.status}).`
      );
    }
  } catch (err) {
    if (isAbortError(err)) {
      throw err;
    }
    if (err instanceof ApiClientError) {
      reportUnauthorized(err, headers);
      throw err;
    }
    if (err instanceof TypeError && isFallbackAllowed()) {
      await fallbackFn();
      return;
    }
    throw err;
  }
}

/**
 * Thực thi POST multipart/form-data (VD: POST /api/v1/ai/detect).
 * Bảo toàn 100% các mã lỗi nghiệp vụ có cấu trúc từ Backend (401, 413, 415, 422, 429, 500, 503, 504)
 * và tự động đính kèm Authorization: Bearer <token> khi lưu lịch sử quét (save_history=true).
 */
export async function apiPostMultipartWithFallback<TRes>(
  path: string,
  formData: FormData,
  fallbackFn: () => TRes | Promise<TRes>,
  signal?: AbortSignal
): Promise<TRes> {
  if (isForceMockMode()) {
    return await fallbackFn();
  }

  const url = `${getApiBaseUrl()}${path}`;
  const headers = buildHeadersWithAuth({ Accept: 'application/json' });

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
      signal,
    });

    const contentType = response.headers.get('content-type') ?? '';

    if (!contentType.includes('application/json')) {
      throw new ApiClientError(
        response.status,
        'NON_JSON_RESPONSE',
        'Phản hồi từ dịch vụ nhận diện ảnh không đúng định dạng JSON.'
      );
    }

    if (!response.ok) {
      const errorBody = (await response.json()) as Partial<ErrorResponse>;
      throw parseErrorEnvelope(response.status, errorBody);
    }

    return (await response.json()) as TRes;
  } catch (err) {
    if (isAbortError(err)) {
      throw err;
    }
    if (err instanceof ApiClientError) {
      reportUnauthorized(err, headers);
      throw err;
    }
    if (err instanceof TypeError && isFallbackAllowed()) {
      return await fallbackFn();
    }
    throw err;
  }
}
