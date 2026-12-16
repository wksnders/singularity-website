export const pad = (n: number): string => String(n).padStart(2, '0');

export const kb = (bytes: number): string => `${Math.round(bytes / 1024)} KB`;
