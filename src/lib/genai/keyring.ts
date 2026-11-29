/**
 * Memory-only GenAI.mil key store. The key never touches localStorage or
 * sessionStorage: web storage is readable by any script on the origin, and
 * the API key is the one real secret this feature holds. A reload forgets
 * the key and the user enters it again. Closing the tab clears it.
 */

let memoryKey: string | null = null;

export function setKey(key: string): void {
  memoryKey = key.trim().length > 0 ? key.trim() : null;
}

export function getKey(): string | null {
  return memoryKey;
}

export function hasKey(): boolean {
  return memoryKey !== null;
}

export function clearKey(): void {
  memoryKey = null;
}
