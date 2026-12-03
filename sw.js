// Fase 04.1: registro inicial, sem interceptação de rede ou cache.
// Offline e atualização de cache serão implementados nas fases seguintes.
self.addEventListener('install', () => {});
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});
