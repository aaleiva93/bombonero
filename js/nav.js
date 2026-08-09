(function () {
  "use strict";

  var VERSION_APP = "v18";
  console.info("Bombonas app " + VERSION_APP);

  var S = 'stroke="currentColor"';
  var ICONOS = {
    inicio: '<svg viewBox="0 0 24 24" fill="none" ' + S + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/></svg>',
    pedidos: '<svg viewBox="0 0 24 24" fill="none" ' + S + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4a2 2 0 0 1 6 0"/><path d="M9 10h6M9 14h6M9 18h4"/></svg>',
    clientes: '<svg viewBox="0 0 24 24" fill="none" ' + S + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>',
    inventario: '<svg viewBox="0 0 24 24" fill="none" ' + S + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5"/><path d="M12 13v8"/></svg>',
    rutas: '<svg viewBox="0 0 24 24" fill="none" ' + S + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="3"/><circle cx="18" cy="5" r="3"/><path d="M9 19h6a3 3 0 0 0 0-6h-6a3 3 0 0 1 0-6h6"/></svg>',
    repartidores: '<svg viewBox="0 0 24 24" fill="none" ' + S + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="3"/><path d="M6.5 20c0-3 2.5-4.5 5.5-4.5s5.5 1.5 5.5 4.5"/></svg>',
    historial: '<svg viewBox="0 0 24 24" fill="none" ' + S + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
    reportes: '<svg viewBox="0 0 24 24" fill="none" ' + S + ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16"/><rect x="6" y="11" width="3" height="8" rx="1"/><rect x="10.5" y="6" width="3" height="13" rx="1"/><rect x="15" y="13" width="3" height="6" rx="1"/></svg>'
  };

  var PAGINAS = [
    { href: "index.html", label: "Inicio", key: "index", icono: "inicio" },
    { href: "pedidos.html", label: "Pedidos", key: "pedidos", icono: "pedidos" },
    { href: "clientes.html", label: "Clientes", key: "clientes", icono: "clientes" },
    { href: "inventario.html", label: "Inventario", key: "inventario", icono: "inventario" },
    { href: "rutas.html", label: "Rutas", key: "rutas", icono: "rutas" },
    { href: "repartidores.html", label: "Repartidores", key: "repartidores", icono: "repartidores" },
    { href: "historial.html", label: "Historial", key: "historial", icono: "historial" },
    { href: "reportes.html", label: "Reportes", key: "reportes", icono: "reportes" }
  ];

  function paginaActual() {
    var archivo = location.pathname.split("/").pop() || "index.html";
    if (archivo === "pedir.html" || archivo === "pedir-entrada.html") return "pedir";
    for (var i = 0; i < PAGINAS.length; i++) {
      if (PAGINAS[i].href === archivo) return PAGINAS[i].key;
    }
    return "index";
  }

  var header = document.getElementById("app-header");
  if (header) {
    header.innerHTML = '<div class="container header-inner">' +
      '<a class="brand" href="index.html">Bombonas de Butano</a></div>';
  }

  var nav = document.createElement("nav");
  nav.className = "bottom-nav";
  nav.setAttribute("aria-label", "Navegación principal");

  PAGINAS.forEach(function (p) {
    var enlace = document.createElement("a");
    enlace.className = paginaActual() === p.key ? "nav-item active" : "nav-item";
    enlace.href = p.href;
    enlace.innerHTML = ICONOS[p.icono] + "<span>" + p.label + "</span>";
    nav.appendChild(enlace);
  });

  document.body.appendChild(nav);

  function actualizarEstado() {
    pill.textContent = navigator.onLine ? "En línea" : "Sin conexión";
    pill.className = "online-pill " + (navigator.onLine ? "on" : "off");
  }

  var pill = document.createElement("div");
  pill.setAttribute("role", "status");
  pill.title = "Bombonas " + VERSION_APP;
  pill.setAttribute("data-version", VERSION_APP);
  document.body.appendChild(pill);
  actualizarEstado();
  window.addEventListener("online", actualizarEstado);
  window.addEventListener("offline", actualizarEstado);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").then(
        function () {},
        function (error) {
          console.warn("No se pudo registrar el service worker:", error);
        }
      );
    });
  }

  function avisoErrorNavegacion(mensaje) {
    var aviso = document.getElementById("ui-error-nav");
    if (!aviso) {
      aviso = document.createElement("div");
      aviso.id = "ui-error-nav";
      aviso.className = "ui-error-nav";
      document.body.appendChild(aviso);
    }
    aviso.textContent = "Navegación no permitida en este visor: " + mensaje;
    aviso.style.display = "block";
  }

  function navegarAHref(destino) {
    try {
      window.location.assign(destino);
      return true;
    } catch (e1) {
      try {
        window.history.pushState({}, "", destino);
        return true;
      } catch (e2) {
        try {
          window.location.href = destino;
          return true;
        } catch (e3) {
          avisoErrorNavegacion(destino);
          return false;
        }
      }
    }
  }

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var nodo = e.target;
    while (nodo && nodo !== document) {
      if (nodo.tagName === "A") {
        if (nodo.hasAttribute("download")) return;
        var destino = nodo.getAttribute("href");
        if (!destino || destino.charAt(0) === "#") return;
        if (nodo.target && nodo.target !== "_self") return;
        e.preventDefault();
        if (navegarAHref(nodo.href)) return;
        return;
      }
      nodo = nodo.parentNode;
    }
  });

  window.addEventListener("error", function (evento) {
    try {
      console.error("Error de la app:", evento.message || evento.type);
    } catch (e) {
    }
  });
})();
