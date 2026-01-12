/**
 * Remote session detection and port configuration
 *
 * Environment variables:
 *   PLANNOTATOR_REMOTE - Set to "1" or "true" to force remote mode (preferred)
 *   PLANNOTATOR_PORT   - Fixed port to use (default: random locally, 19432 for remote)
 *   PLANNOTATOR_HOST   - Host/IP to bind to (default: localhost, or 0.0.0.0 for all interfaces)
 *
 * Legacy (still supported): SSH_TTY, SSH_CONNECTION
 */

const DEFAULT_REMOTE_PORT = 19432;
const DEFAULT_HOST = "localhost";

/**
 * Check if running in a remote session (SSH, devcontainer, etc.)
 */
export function isRemoteSession(): boolean {
  // New preferred env var
  const remote = process.env.PLANNOTATOR_REMOTE;
  if (remote === "1" || remote?.toLowerCase() === "true") {
    return true;
  }

  // Legacy: SSH_TTY/SSH_CONNECTION (deprecated, silent)
  if (process.env.SSH_TTY || process.env.SSH_CONNECTION) {
    return true;
  }

  return false;
}

/**
 * Get the server port to use
 */
export function getServerPort(): number {
  // Explicit port from environment takes precedence
  const envPort = process.env.PLANNOTATOR_PORT;
  if (envPort) {
    const parsed = parseInt(envPort, 10);
    if (!isNaN(parsed) && parsed > 0 && parsed < 65536) {
      return parsed;
    }
    console.error(
      `[Plannotator] Warning: Invalid PLANNOTATOR_PORT "${envPort}", using default`
    );
  }

  // Remote sessions use fixed port for port forwarding; local uses random
  return isRemoteSession() ? DEFAULT_REMOTE_PORT : 0;
}

/**
 * Get the server host/IP to bind to
 */
export function getServerHost(): string {
  const envHost = process.env.PLANNOTATOR_HOST;
  if (envHost) {
    return envHost;
  }
  return DEFAULT_HOST;
}

/**
 * Get the host to use in URLs (for display/browser opening)
 * When binding to 0.0.0.0, URLs should use localhost for local access
 */
export function getUrlHost(): string {
  const host = getServerHost();
  // 0.0.0.0 means "all interfaces" - use localhost for URLs
  if (host === "0.0.0.0") {
    return "localhost";
  }
  return host;
}
