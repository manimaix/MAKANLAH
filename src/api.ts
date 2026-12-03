import { useCallback, useEffect, useRef, useState } from "react";
import { appPath, staticPreview } from "./paths";
const base = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}
export function mediaUrl(url: string) {
  if (/^\/(assets\/|licenses\/|ASSET-CREDITS\.md)/.test(url)) return appPath(url);
  return url.startsWith("/api/") ? base + url : url;
}
let catalog: Promise<import("./preview-catalog").PreviewCatalog> | undefined;
type ApiOptions = RequestInit & { timeoutMs?: number };
export async function api<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  if (staticPreview) {
    if ((options.method || "GET").toUpperCase() !== "GET")
      throw new ApiError("Accounts, uploads and ordering are not enabled on this preview.", 503);
    if (path === "/session") return { user: null } as T;
    catalog ??= fetch(appPath("preview/catalog.json"))
      .then((response) => {
        if (!response.ok) throw new Error("The food catalogue could not be loaded. Reload the page.");
        return response.json();
      }).catch((error) => { catalog = undefined; throw error; });
    const { queryPreview } = await import("./preview-catalog");
    try {
      return queryPreview(await catalog, path) as T;
    } catch (error) {
      throw new ApiError((error as Error).message, (error as { status?: number }).status || 503);
    }
  }
  const { timeoutMs, signal, ...request } = options;
  const deadline = timeoutMs ?? ((request.method || "GET").toUpperCase() === "GET" ? 15000 : null);
  const controller = deadline ? new AbortController() : null;
  const abort = () => controller?.abort(signal?.reason);
  if (controller && signal) {
    if (signal.aborted) abort();
    else signal.addEventListener("abort", abort, { once: true });
  }
  const timer = controller && deadline ? setTimeout(() => controller.abort(), deadline) : null;
  const headers = new Headers(request.headers);
  if (typeof request.body === "string" && !headers.has("Content-Type"))
    headers.set("Content-Type", "application/json");
  try {
    const response = await fetch(base + "/api" + path, {
      credentials: "include",
      ...request,
      headers,
      signal: controller?.signal || signal,
    });
    const data = await response.json().catch((error) => {
      if (controller?.signal.aborted || signal?.aborted) throw error;
      throw new ApiError("Makanlah could not complete the request. Try again.", response.status);
    });
    if (!response.ok)
      throw new ApiError(data.error || "Something went wrong.", response.status, data.code);
    return data as T;
  } catch (error) {
    if (error instanceof ApiError || signal?.aborted) throw error;
    if (controller?.signal.aborted)
      throw new ApiError("Makanlah is taking too long to respond. Try again.", 408);
    throw new ApiError("Cannot connect to Makanlah. Check your connection and try again.", 0);
  } finally {
    if (timer !== null) clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
export const send = <T>(path: string, body: unknown, method = "POST") =>
  api<T>(path, { method, body: JSON.stringify(body) });
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [revision, setRevision] = useState(0);
  const latest = useRef(0);
  useEffect(() => {
    const request = ++latest.current;
    if (!path) {
      setData(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal })
      .then((v) => {
        if (latest.current === request) setData(v);
      })
      .catch((e) => {
        if (latest.current === request) setError(e.message);
      })
      .finally(() => {
        if (latest.current === request) setLoading(false);
      });
    return () => {
      latest.current++;
      controller.abort();
    };
  }, [path, revision]);
  const reload = useCallback(() => setRevision((n) => n + 1), []);
  return { data, setData, error, loading, reload };
}
export const money = (value: number) =>
  new Intl.NumberFormat("en-MY", {
    style: "currency",
    currency: "MYR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
export const date = (value: string) =>
  new Intl.DateTimeFormat("en-MY", { day: "numeric", month: "short" }).format(
    new Date(value),
  );
export const initials = (value = "Makanlah") =>
  value
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
