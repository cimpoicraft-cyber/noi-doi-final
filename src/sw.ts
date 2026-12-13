/// <reference lib="es2022" />

interface ManifestEntry {
  url: string;
  revision?: string | null;
}

interface SwWindowClient {
  url?: string;
  focus?: () => Promise<SwWindowClient>;
  navigate?: (url: string) => Promise<SwWindowClient | null>;
  postMessage?: (message: unknown) => void;
}

interface SwClients {
  claim: () => Promise<void>;
  matchAll: (options?: {
    type?: string;
    includeUncontrolled?: boolean;
  }) => Promise<SwWindowClient[]>;
  openWindow?: (url: string) => Promise<SwWindowClient | null>;
}

interface SwPushManager {
  subscribe: (options: {
    userVisibleOnly: boolean;
    applicationServerKey: BufferSource;
  }) => Promise<{toJSON: () => Record<string, unknown>}>;
}

interface SwRegistration {
  showNotification: (
    title: string,
    options?: Record<string, unknown>
  ) => Promise<void>;
  pushManager?: SwPushManager;
}

interface SwExtendableEvent extends Event {
  waitUntil: (promise: Promise<unknown>) => void;
}

interface SwFetchEvent extends SwExtendableEvent {
  request: Request;
  respondWith: (response: Promise<Response> | Response) => void;
}

interface SwPushEvent extends SwExtendableEvent {
  data?: {
    json: () => unknown;
    text: () => string;
  } | null;
}

interface SwNotificationEvent extends SwExtendableEvent {
  notification: {
    close: () => void;
    data?: {url?: string};
  };
}

interface SwPushSubChangeEvent extends SwExtendableEvent {
  oldSubscription?: {endpoint?: string} | null;
}

interface SwGlobalScope {
  skipWaiting: () => Promise<void>;
  clients: SwClients;
  registration: SwRegistration;
  location: Location;
  __WB_MANIFEST?: Array<string | ManifestEntry>;
  addEventListener: (
    type: string,
    listener: (event: Event) => void
  ) => void;
}

const sw = self as unknown as SwGlobalScope;
const CACHE_NAME = 'noi-doi-shell-v3';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

// Keep literal self.__WB_MANIFEST so vite-plugin-pwa injectManifest injects precache entries
const wbEntries: Array<string | ManifestEntry> = (() => {
  try {
    // @ts-expect-error __WB_MANIFEST is injected by vite-plugin-pwa at build time
    const entries = self.__WB_MANIFEST as unknown;
    return Array.isArray(entries) ? (entries as Array<string | ManifestEntry>) : [];
  } catch {
    return [];
  }
})();

const precacheUrls = Array.from(
  new Set([
    '/',
    '/index.html',
    '/pwa-192x192.png',
    '/icon.svg',
    '/discreet-icon.svg',
    ...wbEntries.map((entry) => (typeof entry === 'string' ? entry : entry.url)),
  ])
);

// Synchronous top-level listeners so Chrome/iOS Safari wake the SW reliably when app is closed
sw.addEventListener('install', (rawEvent) => {
  const event = rawEvent as SwExtendableEvent;
  const tasks: Promise<unknown>[] = [sw.skipWaiting()];
  if (typeof caches !== 'undefined') {
    tasks.push(
      caches
        .open(CACHE_NAME)
        .then((cache) =>
          Promise.allSettled(precacheUrls.map((url) => cache.add(url)))
        )
        .catch(() => undefined)
    );
  }
  event.waitUntil(Promise.allSettled(tasks));
});

sw.addEventListener('activate', (rawEvent) => {
  const event = rawEvent as SwExtendableEvent;
  event.waitUntil(
    (async () => {
      if (typeof caches !== 'undefined') {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((key) => key.startsWith('noi-doi-shell-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        );
      }
      await sw.clients.claim();
    })().catch(() => undefined)
  );
});

sw.addEventListener('message', (rawEvent) => {
  const event = rawEvent as MessageEvent<{type?: string}>;
  if (event.data && event.data.type === 'SKIP_WAITING') {
    void sw.skipWaiting();
  }
});

sw.addEventListener('fetch', (rawEvent) => {
  const event = rawEvent as SwFetchEvent;
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== sw.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Network-first for navigation so updates & live sessions load cleanly, with offline shell fallback
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => {
        if (typeof caches === 'undefined') return Response.error();
        const cached =
          (await caches.match('/index.html')) || (await caches.match('/'));
        return cached || Response.error();
      })
    );
    return;
  }

  // Only serve cached fallback in production (when precache entries exist)
  if (wbEntries.length === 0) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          if (typeof caches !== 'undefined') {
            void caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
          }
        }
        return res;
      })
      .catch(async () => {
        if (typeof caches === 'undefined') return Response.error();
        const cached = await caches.match(req);
        return cached || Response.error();
      })
  );
});

sw.addEventListener('push', (rawEvent) => {
  const event = rawEvent as SwPushEvent;
  const payload = {
    title: 'Notițe',
    body: 'Ai un memento nou.',
    tag: `noi-doi-push-${Date.now()}`,
    url: '/',
    icon: '/discreet-icon.svg',
    badge: '/discreet-icon.svg',
  };

  if (event.data) {
    try {
      const parsed = event.data.json() as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.title === 'string' && parsed.title) {
          payload.title = parsed.title;
        }
        if (typeof parsed.body === 'string' && parsed.body) {
          payload.body = parsed.body;
        }
        if (typeof parsed.tag === 'string' && parsed.tag) {
          payload.tag = parsed.tag;
        }
        if (typeof parsed.url === 'string' && parsed.url) {
          payload.url = parsed.url;
        }
        if (typeof parsed.icon === 'string' && parsed.icon) {
          payload.icon = parsed.icon;
        }
        if (typeof parsed.badge === 'string' && parsed.badge) {
          payload.badge = parsed.badge;
        }
      }
    } catch {
      try {
        const text = event.data.text();
        if (text) payload.body = text;
      } catch {
        // Ignore raw text parse errors
      }
    }
  }

  event.waitUntil(
    sw.registration
      .showNotification(payload.title, {
        body: payload.body,
        icon: payload.icon,
        badge: payload.badge,
        tag: payload.tag,
        renotify: true,
        vibrate: [180, 80, 180],
        data: {url: payload.url},
      })
      .catch(() =>
        sw.registration.showNotification(payload.title, {
          body: payload.body,
          tag: payload.tag,
          data: {url: payload.url},
        })
      )
  );
});

sw.addEventListener('notificationclick', (rawEvent) => {
  const event = rawEvent as SwNotificationEvent;
  event.notification.close();
  const targetUrl =
    (event.notification?.data && event.notification.data.url) || '/';

  event.waitUntil(
    sw.clients
      .matchAll({type: 'window', includeUncontrolled: true})
      .then(async (clientList) => {
        for (const client of clientList) {
          if (client.focus) {
            await client.focus();
            try {
              client.postMessage?.({type: 'NOI_DOI_NAVIGATE', url: targetUrl});
            } catch {
              // Ignore postMessage failure
            }
            if (
              client.navigate &&
              targetUrl &&
              !client.postMessage &&
              !client.url?.endsWith(targetUrl)
            ) {
              try {
                await client.navigate(targetUrl);
              } catch {
                // Ignore navigate errors on focused clients
              }
            }
            return;
          }
        }
        if (sw.clients.openWindow) {
          await sw.clients.openWindow(targetUrl);
        }
      })
  );
});

sw.addEventListener('pushsubscriptionchange', (rawEvent) => {
  const event = rawEvent as SwPushSubChangeEvent;
  if (!sw.registration.pushManager) return;

  event.waitUntil(
    (async () => {
      try {
        const keyRes = await fetch('/api/push/vapid-public-key');
        if (!keyRes.ok) return;
        const {publicKey} = (await keyRes.json()) as {publicKey?: string};
        if (!publicKey) return;

        const applicationServerKey = urlBase64ToUint8Array(publicKey);
        const newSub = await sw.registration.pushManager!.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey as unknown as BufferSource,
        });
        await fetch('/api/push/refresh', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            oldEndpoint: event.oldSubscription?.endpoint || '',
            subscription: newSub.toJSON(),
          }),
        });
      } catch {
        // Ignore background refresh error; foreground sync handles recovery
      }
    })()
  );
});

export {};
