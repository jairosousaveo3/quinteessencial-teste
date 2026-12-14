// Platform-neutral error reporting used by React error boundaries.
// Logs to the console only. To plug in an external monitoring service
// (Sentry, Logtail, etc.), forward `error`/`context` from here.
export function reportAppError(error: unknown, context: Record<string, unknown> = {}) {
  const message =
    error instanceof Response
      ? `Response ${error.status}${error.url ? ` at ${error.url}` : ""}`
      : error instanceof Error
        ? error.message
        : String(error);

  const route = typeof window === "undefined" ? undefined : window.location.pathname;

  console.error("[AppError]", message, {
    route,
    stack: error instanceof Error ? error.stack : undefined,
    ...context,
  });
}
