// Basic Service Worker for PWA Installation
const CACHE_NAME = 'attendance-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Pass through for now as we have an Express backend
  event.respondWith(fetch(event.request));
});
