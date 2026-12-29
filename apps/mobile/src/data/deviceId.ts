const KEY = 'crumbs-device-id';

type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

/** A random id for this install. It says nothing about the person or the phone. */
export async function getDeviceId(storage: Storage): Promise<string> {
  try {
    const known = await storage.getItem(KEY);
    if (known) return known;
    const id = newDeviceId();
    await storage.setItem(KEY, id);
    return id;
  } catch (error) {
    // Good for this run only, so the phone may switch version on the next start.
    console.warn('Could not keep a device id', error);
    return newDeviceId();
  }
}

/** A version 4 UUID. It isn't a secret, so Math.random is enough and needs no native module. */
export function newDeviceId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (slot) => {
    const digit = Math.floor(Math.random() * 16);
    return (slot === 'x' ? digit : (digit % 4) + 8).toString(16);
  });
}
