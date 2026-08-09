var CACHE = "bombonas-v18";

var RECURSOS = [
  "./",
  "index.html",
  "pedir.html",
  "pedir-entrada.html",
  "pedidos.html",
  "clientes.html",
  "inventario.html",
  "rutas.html",
  "historial.html",
  "reportes.html",
  "repartidores.html",
  "css/styles.css",
  "lib/leaflet/leaflet.css",
  "lib/leaflet/leaflet.js",
  "js/data.js",
  "js/nav.js",
  "js/pedir.js",
  "js/dashboard.js",
  "js/pedidos.js",
  "js/clientes.js",
  "js/inventario.js",
  "js/rutas.js",
  "js/historial.js",
  "js/reportes.js",
  "js/repartidores.js",
  "manifest.json",
  "icono.svg",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png"
];

function cachear(peticion, respuesta) {
  if (respuesta && respuesta.status === 200 && respuesta.type === "basic") {
    var copia = respuesta.clone();
    caches.open(CACHE).then(function (c) { c.put(peticion, copia); });
  }
  return respuesta;
}

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(RECURSOS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys()
      .then(function (claves) {
        return Promise.all(
          claves
            .filter(function (k) { return k !== CACHE; })
            .map(function (k) { return caches["delete"](k); })
        );
      })
      .then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;

  e.respondWith(
    fetch(e.request).then(
      function (resp) { return cachear(e.request, resp); },
      function () {
        return caches.match(e.request).then(function (resp) {
          if (resp) return resp;
          if (e.request.mode === "navigate") {
            return caches.match("./").then(function (inicio) {
              return inicio || caches.match("index.html");
            });
          }
        });
      }
    )
  );
});