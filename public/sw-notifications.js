/* Service worker fallback handler for Noi Doi phone notifications & Web Push */
self.addEventListener('push', function (event) {
  var payload = {
    title: 'Noi Doi',
    body: 'Partenerul tău a trimis ceva nou în aplicație.',
    tag: 'noi-doi-push-' + Date.now(),
    url: '/',
  };

  if (event.data) {
    try {
      var parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        if (parsed.title) payload.title = String(parsed.title);
        if (parsed.body) payload.body = String(parsed.body);
        if (parsed.tag) payload.tag = String(parsed.tag);
        if (parsed.url) payload.url = String(parsed.url);
      }
    } catch (_err) {
      try {
        var text = event.data.text();
        if (text) payload.body = text;
      } catch (_ignored) {}
    }
  }

  event.waitUntil(
    self.registration
      .showNotification(payload.title, {
        body: payload.body,
        icon: '/pwa-192x192.png',
        badge: '/pwa-192x192.png',
        tag: payload.tag,
        renotify: true,
        vibrate: [180, 80, 180],
        data: {url: payload.url},
      })
      .catch(function () {
        return self.registration.showNotification(payload.title, {
          body: payload.body,
          tag: payload.tag,
          data: {url: payload.url},
        });
      })
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var targetUrl =
    (event.notification && event.notification.data && event.notification.data.url) ||
    '/';

  event.waitUntil(
    self.clients
      .matchAll({type: 'window', includeUncontrolled: true})
      .then(function (clientList) {
        for (var i = 0; i < clientList.length; i++) {
          var client = clientList[i];
          if ('focus' in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
