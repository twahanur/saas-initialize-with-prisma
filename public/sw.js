// Service Worker for Push Notifications
// OptiluxBD CRM - Notification System

const CACHE_NAME = 'optilux-crm-v1';
const NOTIFICATION_ICON = '/icon-192x192.png';
const NOTIFICATION_BADGE = '/badge-72x72.png';

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing...');
  self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating...');
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  return self.clients.claim();
});

// Push event - show notification
self.addEventListener('push', (event) => {
  console.log('[Service Worker] Push received:', event);

  if (!event.data) {
    console.log('[Service Worker] Push event but no data');
    return;
  }

  try {
    const data = event.data.json();
    console.log('[Service Worker] Push data:', data);

    const title = data.title || 'OptiluxBD CRM';
    const options = {
      body: data.body || data.message || 'You have a new notification',
      icon: data.icon || NOTIFICATION_ICON,
      badge: data.badge || NOTIFICATION_BADGE,
      data: data.data || {},
      vibrate: [200, 100, 200],
      tag: data.data?.notificationId?.toString() || `notification-${Date.now()}`,
      requireInteraction: data.priority === 'URGENT' || data.priority === 'HIGH',
      actions: data.data?.actionUrl ? [
        {
          action: 'open',
          title: data.data.actionLabel || 'View',
        },
        {
          action: 'close',
          title: 'Dismiss',
        }
      ] : [],
    };

    event.waitUntil(
      self.registration.showNotification(title, options)
    );
  } catch (error) {
    console.error('[Service Worker] Error parsing push data:', error);
  }
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('[Service Worker] Notification clicked:', event);

  event.notification.close();

  const data = event.notification.data;
  const actionUrl = data?.actionUrl || '/';
  
  // Determine the URL to open
  let urlToOpen = actionUrl;
  
  // Handle different action types
  if (event.action === 'close') {
    return; // Just close the notification
  }
  
  if (event.action === 'open' || !event.action) {
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true })
        .then((clientList) => {
          // Check if there's already a window open
          for (const client of clientList) {
            if (client.url.includes(self.location.origin) && 'focus' in client) {
              // Focus existing window and navigate
              client.focus();
              return client.navigate(urlToOpen);
            }
          }
          // No window open, open a new one
          if (clients.openWindow) {
            return clients.openWindow(urlToOpen);
          }
        })
    );
  }
});

// Notification close event
self.addEventListener('notificationclose', (event) => {
  console.log('[Service Worker] Notification closed:', event);
  // Optional: Track notification dismissals
});

// Message event - handle messages from client
self.addEventListener('message', (event) => {
  console.log('[Service Worker] Message received:', event.data);

  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Fetch event - handle network requests (optional caching)
self.addEventListener('fetch', (event) => {
  // You can add caching strategies here if needed
  // For now, just pass through to network
  event.respondWith(fetch(event.request));
});
