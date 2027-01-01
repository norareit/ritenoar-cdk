const hostName = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/;

/** Throws an error that names `input` when `value` is not a host name. */
export function checkHostName(input: string, value: string): void {
  if (!hostName.test(value)) {
    throw new Error(`${input} must be a host name such as example.com, got "${value}"`);
  }
}
