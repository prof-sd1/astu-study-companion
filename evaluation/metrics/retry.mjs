import { setTimeout as sleep } from "node:timers/promises";

const RETRYABLE_STATUS = new Set([
  429,
  500,
  502,
  503,
  504,
]);

export function isRetryableProviderError(error) {
  const directStatus = Number(
    error?.status ??
    error?.statusCode ??
    error?.code
  );

  if (RETRYABLE_STATUS.has(directStatus)) {
    return true;
  }

  try {
    const parsed = JSON.parse(error?.message ?? "");

    return RETRYABLE_STATUS.has(
      Number(parsed?.error?.code)
    );
  } catch {
    return false;
  }
}

export async function withProviderRetry(
  operation,
  {
    maxAttempts = 4,
    baseDelayMs = 5000,
    maxDelayMs = 30000,
    wait = sleep,
    random = Math.random,
    onRetry = () => {},
  } = {}
) {
  if (
    !Number.isInteger(maxAttempts) ||
    maxAttempts < 1
  ) {
    throw new Error("Invalid retry attempt limit.");
  }

  for (
    let attempt = 1;
    attempt <= maxAttempts;
    attempt++
  ) {
    try {
      return await operation();
    } catch (error) {
      if (
        attempt === maxAttempts ||
        !isRetryableProviderError(error)
      ) {
        throw error;
      }

      const delay = Math.min(
        maxDelayMs,
        baseDelayMs * 2 ** (attempt - 1) +
          Math.floor(random() * 1000)
      );

      onRetry({
        attempt,
        nextAttempt: attempt + 1,
        delayMs: delay,
      });

      await wait(delay);
    }
  }
}
