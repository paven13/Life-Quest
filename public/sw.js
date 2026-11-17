// LifeQuest RPG Service Worker - Notifications & Background Event Handling
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Handle notification click: focus app window or open it
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          if (client.url.includes(self.location.origin)) {
            return client.focus();
          }
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

// Handle incoming Web Push events (for future cloud server push)
self.addEventListener('push', (event) => {
  let data = {
    title: 'LifeQuest Notification',
    body: 'A quest milestone or deadline has been reached!',
    icon: '/window.svg',
    badge: '/window.svg',
    data: { url: '/' },
  };

  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch (e) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: data.icon || '/window.svg',
    badge: data.badge || '/window.svg',
    vibrate: [200, 100, 200],
    data: data.data || { url: '/' },
    requireInteraction: true,
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});
