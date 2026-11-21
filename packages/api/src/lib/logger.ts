/** Writes structured diagnostic errors without logging request bodies or credentials. */
export function logError(code: string, message: string): void {
  process.stderr.write(
    `${JSON.stringify({ level: 'error', code, message, timestamp: new Date().toISOString() })}\n`,
  );
}
/** Logs lifecycle events without sensitive request details. */
export function logInfo(message: string): void {
  process.stdout.write(`${JSON.stringify({ level: 'info', message })}\n`);
}
