(function () {
  "use strict";

  var CLAVE_SELECCION = "bombonas_repartidor_actual";

  var contenedorSeleccion = document.getElementById("lista-repartidores");
  var contenedorPedidos = document.getElementById("lista-pedidos");
  var vistaSeleccion = document.getElementById("vista-seleccion");
  var vistaRepartidor = document.getElementById("vista-repartidor");
  var vistaRuta = document.getElementById("vista-ruta");
  var tituloRepartidor = document.getElementById("titulo-repartidor");
  var btnCambiar = document.getElementById("btn-cambiar");
  var btnRuta = document.getElementById("btn-ruta");
  var btnCerrarRuta = document.getElementById("btn-cerrar-ruta");
  var btnGmaps = document.getElementById("btn-gmaps");
  var listaRuta = document.getElementById("lista-ruta");
  var mapaRuta = document.getElementById("mapa-ruta");
  var rutaTotal = document.getElementById("ruta-total");
  var rutaSinUbicacion = document.getElementById("ruta-sin-ubicacion");

  var mapaRutaActivo = null;
  var marcadoresRuta = [];
  var paradasRuta = [];

  function repartidorGuardado() {
    try {
      return parseInt(localStorage.getItem(CLAVE_SELECCION), 10) || null;
    } catch (e) {
      return null;
    }
  }

  function guardarSeleccion(id) {
    try {
      localStorage.setItem(CLAVE_SELECCION, String(id));
    } catch (e) {
      return false;
    }
    return true;
  }

  function borrarSeleccion() {
    try {
      localStorage.removeItem(CLAVE_SELECCION);
    } catch (e) {
      return;
    }
  }

  function existeRepartidor(id) {
    var repartidores = Data.getRepartidores();
    for (var i = 0; i < repartidores.length; i++) {
      if (repartidores[i].id === id) return true;
    }
    return false;
  }

  function nombreDe(id) {
    return Data.nombreRepartidor(id);
  }

  function renderSeleccion() {
    var repartidores = Data.getRepartidores();

    if (repartidores.length === 0) {
      contenedorSeleccion.innerHTML =
        '<p class="vacio">Todavía no hay repartidores registrados.<br>' +
        'El administrador puede añadirlos desde la pestaña <b>Rutas</b>.</p>';
      return;
    }

    contenedorSeleccion.innerHTML = "";

    repartidores.forEach(function (r) {
      var boton = document.createElement("button");
      boton.type = "button";
      boton.className = "pedido";
      boton.style.textAlign = "left";
      boton.style.cursor = "pointer";
      boton.style.fontFamily = "inherit";
      boton.style.width = "100%";

      var info = document.createElement("div");
      info.className = "pedido-info";
      var detalle = r.telefono ? "Tel: " + r.telefono : "";
      if (r.vehiculo) detalle = detalle ? detalle + " | " + r.vehiculo : r.vehiculo;
      info.innerHTML = '<h3 class="pedido-nombre">' + Data.escapar(r.nombre) + "</h3>" +
        (detalle ? '<p class="pedido-detalle">' + Data.escapar(detalle) + "</p>" : "");
      boton.appendChild(info);

      var flecha = document.createElement("span");
      flecha.textContent = "Entrar";
      flecha.className = "estado-badge pendiente";
      boton.appendChild(flecha);

      boton.addEventListener("click", function () {
        if (!guardarSeleccion(r.id)) {
          UI.alerta("No se pudo guardar la selección en este navegador.");
          return;
        }
        renderVista(r.id);
      });

      contenedorSeleccion.appendChild(boton);
    });
  }

  function pedidosDelRepartidor(id) {
    return Data.getPedidos().filter(function (p) {
      return p.repartidorId === id &&
        (p.estado === "pendiente" || p.estado === "en_reparto");
    }).sort(function (a, b) {
      if (a.estado !== b.estado) return a.estado === "pendiente" ? -1 : 1;
      var fa = a.fechaEntrega || a.creado || "";
      var fb = b.fechaEntrega || b.creado || "";
      if (fa < fb) return -1;
      if (fa > fb) return 1;
      return b.id - a.id;
    });
  }

  function iconoPunto() {
    return L.divIcon({
      className: "mapa-pin",
      html: '<svg viewBox="0 0 24 24" width="30" height="30"><path fill="#f97316" stroke="#fff" stroke-width="1.5" d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.6" fill="#fff"/></svg>',
      iconSize: [30, 30],
      iconAnchor: [15, 30],
      popupAnchor: [0, -28]
    });
  }

  function dibujarMapa(contenedor, lat, lng, p) {
    var mapa = L.map(contenedor, { center: [lat, lng], zoom: 15 });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(mapa);
    L.marker([lat, lng], { icon: iconoPunto() })
      .addTo(mapa)
      .bindPopup(
        "<b>" + Data.escapar(p.nombre) + "</b><br>" +
        Data.escapar(p.direccion) +
        (p.telefono ? "<br>Tel: " + Data.escapar(p.telefono) : "")
      )
      .openPopup();
    setTimeout(function () { mapa.invalidateSize(); }, 50);
    return mapa;
  }

  function coordChasPedido(p) {
    var cliente = Data.clienteDePedido(p);
    if (cliente && cliente.lat && cliente.lng) {
      return { lat: parseFloat(cliente.lat), lng: parseFloat(cliente.lng) };
    }
    return null;
  }

  function guardarCoordenadas(p, lat, lng) {
    var clientes = Data.getClientes();
    for (var i = 0; i < clientes.length; i++) {
      if (clientes[i].id === p.clienteId) {
        clientes[i].lat = lat;
        clientes[i].lng = lng;
        Data.saveClientes(clientes);
        return;
      }
    }
  }

  function msgeEnContenedor(contenedor, texto) {
    var aviso = document.createElement("p");
    aviso.className = "vacio";
    aviso.textContent = texto;
    contenedor.appendChild(aviso);
  }

  function abrirMapa(contenedor, p, boton) {
    contenedor.innerHTML = "";

    if (typeof L === "undefined") {
      msgeEnContenedor(contenedor, "El mapa no está disponible en este navegador.");
      return;
    }

    if (!navigator.onLine) {
      msgeEnContenedor(contenedor, "Sin conexión: el mapa se cargará cuando tengas internet.");
      return;
    }

    var coords = coordChasPedido(p);
    if (coords) {
      boton._mapa = dibujarMapa(contenedor, coords.lat, coords.lng, p);
      return;
    }

    msgeEnContenedor(contenedor, "Ubicando la dirección…");
    fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" +
      encodeURIComponent(p.direccion + ", Venezuela"))
      .then(function (r) { return r.json(); })
      .then(function (datos) {
        contenedor.innerHTML = "";
        if (datos && datos.length > 0) {
          var lat = parseFloat(datos[0].lat);
          var lng = parseFloat(datos[0].lon);
          guardarCoordenadas(p, lat, lng);
          boton._mapa = dibujarMapa(contenedor, lat, lng, p);
        } else {
          msgeEnContenedor(contenedor, "No se pudo ubicar la dirección.");
        }
      })
      .catch(function () {
        contenedor.innerHTML = "";
        msgeEnContenedor(contenedor, "No se pudo ubicar la dirección.");
      });
  }

  function alternarMapa(articulo, p, boton) {
    var contenedor = articulo.querySelector(".pedido-mapa");
    if (contenedor) {
      if (boton._mapa) boton._mapa.remove();
      contenedor.remove();
      articulo.classList.remove("detalle-abierto");
      boton.textContent = "Ver mapa";
      return;
    }
    contenedor = document.createElement("div");
    contenedor.className = "pedido-mapa";
    articulo.appendChild(contenedor);
    articulo.classList.add("detalle-abierto");
    boton.textContent = "Ocultar mapa";
    abrirMapa(contenedor, p, boton);
  }

  function distanciaKm(a, b) {
    var rad = Math.PI / 180;
    var dLat = (b.lat - a.lat) * rad;
    var dLng = (b.lng - a.lng) * rad;
    var s1 = Math.sin(dLat / 2);
    var s2 = Math.sin(dLng / 2);
    var h = s1 * s1 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * s2 * s2;
    return 2 * 6371 * Math.asin(Math.sqrt(h));
  }

  function fechaPedido(p) {
    return p.fechaEntrega || p.creado || "";
  }

  function armarParadas(id) {
    var paradas = [];
    var sinUbicacion = [];

    pedidosDelRepartidor(id).forEach(function (p) {
      var coords = coordChasPedido(p);
      if (coords) {
        paradas.push({ p: p, lat: coords.lat, lng: coords.lng });
      } else {
        sinUbicacion.push(p);
      }
    });

    return { paradas: paradas, sinUbicacion: sinUbicacion };
  }

  function rutaVecinoCercano(paradas) {
    if (paradas.length < 2) return paradas.slice(0);

    var inicio = 0;
    for (var i = 1; i < paradas.length; i++) {
      if (fechaPedido(paradas[i].p) < fechaPedido(paradas[inicio].p)) inicio = i;
    }

    var resto = [];
    for (var j = 0; j < paradas.length; j++) {
      if (j !== inicio) resto.push(j);
    }

    var orden = [inicio];
    while (resto.length > 0) {
      var ultima = paradas[orden[orden.length - 1]];
      var mejor = 0;
      for (var k = 1; k < resto.length; k++) {
        if (distanciaKm(paradas[resto[k]], ultima) < distanciaKm(paradas[resto[mejor]], ultima)) {
          mejor = k;
        }
      }
      orden.push(resto[mejor]);
      resto.splice(mejor, 1);
    }

    return orden.map(function (idx) { return paradas[idx]; });
  }

  function mejorarRuta2opt(orden) {
    var mejorado = true;
    var iter = 0;
    while (mejorado && iter < 100) {
      mejorado = false;
      iter++;
      for (var i = 1; i < orden.length - 1; i++) {
        for (var j = i + 1; j < orden.length; j++) {
          var antes =
            distanciaKm(orden[i - 1], orden[i]) +
            (j < orden.length - 1 ? distanciaKm(orden[j], orden[j + 1]) : 0);
          var despues =
            distanciaKm(orden[i - 1], orden[j]) +
            (j < orden.length - 1 ? distanciaKm(orden[i], orden[j + 1]) : 0);
          if (despues < antes) {
            var trozo = orden.splice(i, j - i + 1).reverse();
            orden.splice.apply(orden, [i, 0].concat(trozo));
            mejorado = true;
          }
        }
      }
    }
    return orden;
  }

  function rutaOptima(paradas) {
    if (paradas.length === 0) return [];
    if (paradas.length === 1) return paradas.slice(0);
    return mejorarRuta2opt(rutaVecinoCercano(paradas));
  }

  function pinNumero(numero) {
    return L.divIcon({
      className: "ruta-pin",
      html: '<span class="ruta-pin-numero">' + numero + "</span>",
      iconSize: [26, 26],
      iconAnchor: [13, 26],
      popupAnchor: [0, -24]
    });
  }

  function textoParada(parada, ordenado) {
    var p = parada.p;
    var texto =
      "<b>" + Data.escapar(p.nombre) + "</b><br>" +
      Data.escapar(p.direccion) +
      (p.telefono ? "<br>Tel: " + Data.escapar(p.telefono) : "") +
      (p.fechaEntrega ? "<br>Entrega: " + Data.escapar(p.fechaEntrega) : "") +
      "<br>" + p.cantidad + " x " + (Data.TAMANOS[p.tamano] || p.tamano);
    if (ordenado && parada._kmDesde !== undefined) {
      texto +=
        "<br><br><b>Parada " + parada._numero + " de " + parada._total + "</b>" +
        (parada._kmDesde > 0 ? " · desde la anterior: " + parada._kmDesde.toFixed(1) + " km" : "");
    }
    return texto;
  }

  function puntoUrl(parada) {
    return encodeURIComponent(parada.lat + "," + parada.lng);
  }

  function urlGoogleMapsRuta(paradas) {
    if (paradas.length === 0) return null;

    var enviadas = paradas.slice(0, 15);
    var url = "https://www.google.com/maps/dir/?api=1&travelmode=driving";

    if (enviadas.length === 1) {
      return url + "&destination=" + puntoUrl(enviadas[0]);
    }

    url += "&origin=" + puntoUrl(enviadas[0]);
    url += "&destination=" + puntoUrl(enviadas[enviadas.length - 1]);

    var intermedia = [];
    for (var i = 1; i < enviadas.length - 1; i++) {
      intermedia.push(puntoUrl(enviadas[i]));
    }
    if (intermedia.length > 0) {
      url += "&waypoints=" + intermedia.join("|");
    }
    return url;
  }

  function abrirUrlSiSePuede(url, nombreServicio) {
    if (!navigator.onLine) {
      UI.alerta("Estás sin conexión: " + nombreServicio + " necesita internet.");
      return;
    }
    var ventana = null;
    try {
      ventana = window.open(url, "_blank");
    } catch (e) {
      ventana = null;
    }
    if (!ventana) {
      UI.alerta(
        "Tu navegador bloqueó abrir " + nombreServicio + ".\n\nCopia este enlace:\n" + url
      );
    }
  }

  function abrirGoogleMapsRuta() {
    if (paradasRuta.length === 0) {
      UI.alerta("Primero calcula la ruta para poder enviarla a Google Maps.");
      return;
    }
    if (paradasRuta.length > 15) {
      UI.alerta(
        "Google Maps admite hasta 15 paradas por ruta. Se enviarán las primeras 15; el resto síguelas con la lista de la app."
      );
    }
    abrirUrlSiSePuede(urlGoogleMapsRuta(paradasRuta), "Google Maps");
  }

  function abrirGoogleMapsPedido(p) {
    var coords = coordChasPedido(p);
    if (!coords) {
      UI.alerta("Este pedido no tiene ubicación guardada. Abre 'Ver mapa' con internet una vez para guardarla.");
      return;
    }
    abrirUrlSiSePuede(
      "https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=" +
        encodeURIComponent(coords.lat + "," + coords.lng),
      "Google Maps"
    );
  }

  function dibujarRuta(paradas) {
    mapaRuta.innerHTML = "";
    marcadoresRuta = [];

    if (typeof L === "undefined") {
      mapaRuta.innerHTML = '<p class="vacio">El mapa no está disponible en este navegador.</p>';
      return;
    }

    if (paradas.length === 1) {
      mapaRuta.innerHTML = '<p class="vacio">Con una sola entrega no hace falta ruta; abre el mapa desde la tarjeta del pedido.</p>';
      return;
    }

    if (!navigator.onLine) {
      mapaRuta.innerHTML = '<p class="vacio">Sin conexión: el mapa de la ruta se cargará cuando tengas internet.</p>';
      return;
    }

    var primero = { lat: paradas[0].lat, lng: paradas[0].lng };
    mapaRutaActivo = L.map(mapaRuta, { center: [primero.lat, primero.lng], zoom: 13 });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(mapaRutaActivo);

    var pasos = [];
    paradas.forEach(function (parada, i) {
      parada._numero = i + 1;
      parada._total = paradas.length;
      parada._kmDesde = i === 0 ? 0 : distanciaKm(paradas[i - 1], parada);
      pasos.push([parada.lat, parada.lng]);
    });

    L.polyline(pasos, {
      color: "#ff7a00",
      weight: 4,
      opacity: 0.9,
      dashArray: "8 6"
    }).addTo(mapaRutaActivo);

    marcadoresRuta = paradas.map(function (parada) {
      return L.marker([parada.lat, parada.lng], { icon: pinNumero(parada._numero) })
        .addTo(mapaRutaActivo)
        .bindPopup(textoParada(parada, true));
    });

    mapaRutaActivo.fitBounds(L.latLngBounds(pasos), { padding: [30, 30] });

    setTimeout(function () {
      if (mapaRutaActivo) mapaRutaActivo.invalidateSize();
    }, 50);
  }

  function renderRuta(paradas, sinUbicacion) {
    vistaRepartidor.style.display = "none";
    vistaRuta.style.display = "";
    paradasRuta = paradas;

    listaRuta.innerHTML = "";
    rutaSinUbicacion.style.display = "none";
    rutaSinUbicacion.innerHTML = "";

    if (sinUbicacion.length > 0) {
      var encabezado = document.createElement("p");
      encabezado.className = "ruta-aviso-titulo";
      encabezado.textContent = "Sin ubicación guardada (" + sinUbicacion.length + ") — no entran en la ruta:";
      rutaSinUbicacion.appendChild(encabezado);

      sinUbicacion.forEach(function (p) {
        var linea = document.createElement("p");
        linea.textContent = p.nombre + " — " + p.direccion;
        linea.className = "ruta-aviso-linea";
        rutaSinUbicacion.appendChild(linea);
      });

      rutaSinUbicacion.style.display = "";
    }

    if (paradas.length === 0) {
      rutaTotal.textContent = "Ningún pedido tiene coordenadas guardadas.";
      listaRuta.innerHTML = '<li class="vacio">Ningún pedido tiene coordenadas guardadas: abre el mapa de cada pedido una vez con internet para guardarlas.</li>';
      mapaRuta.innerHTML = "";
      btnGmaps.disabled = true;
      return;
    }

    btnGmaps.disabled = false;

    var kmTotal = 0;
    paradas.forEach(function (parada, i) {
      var p = parada.p;
      if (i > 0) kmTotal += distanciaKm(paradas[i - 1], parada);

      var paso = document.createElement("li");
      paso.className = "ruta-paso";

      var numero = document.createElement("span");
      numero.className = "ruta-numero";
      numero.textContent = String(i + 1);
      paso.appendChild(numero);

      var cuerpo = document.createElement("div");
      cuerpo.className = "ruta-paso-cuerpo";

      var encabezado = document.createElement("h4");
      encabezado.textContent = p.nombre +
        (p.fechaEntrega ? " · " + p.fechaEntrega : "");
      cuerpo.appendChild(encabezado);

      var detalle = document.createElement("p");
      detalle.textContent = p.cantidad + " x " + (Data.TAMANOS[p.tamano] || p.tamano) +
        (i > 0 ? " · " + distanciaKm(paradas[i - 1], parada).toFixed(1) + " km hasta aquí" : " · punto de partida");
      cuerpo.appendChild(detalle);

      var direccion = document.createElement("p");
      direccion.className = "ruta-paso-direccion";
      direccion.textContent = p.direccion + (p.telefono ? " · Tel: " + p.telefono : "");
      cuerpo.appendChild(direccion);

      paso.appendChild(cuerpo);

      paso.addEventListener("click", function () {
        if (mapaRutaActivo) {
          mapaRutaActivo.flyTo([parada.lat, parada.lng], 16, { duration: 0.8 });
          marcadoresRuta[i].openPopup();
        }
      });

      listaRuta.appendChild(paso);
    });

    rutaTotal.textContent = paradas.length + " entregas · recorrido estimado " + kmTotal.toFixed(1) + " km" +
      (navigator.onLine ? "" : " · (mapa sin conexión)");

    dibujarRuta(paradas);
  }

  function renderVista(id) {
    vistaSeleccion.style.display = "none";
    vistaRepartidor.style.display = "";

    tituloRepartidor.textContent = nombreDe(id);

    var pedidos = pedidosDelRepartidor(id);
    contenedorPedidos.innerHTML = "";

    if (pedidos.length === 0) {
      contenedorPedidos.innerHTML =
        '<p class="vacio">No tienes pedidos pendientes ni en reparto en este momento.</p>';
      return;
    }

    var lista = document.createElement("div");
    lista.className = "lista";

    pedidos.forEach(function (p) {
      var articulo = document.createElement("article");
      articulo.className = "pedido estado-" + p.estado;

      var info = document.createElement("div");
      info.className = "pedido-info";

      var telefono = p.telefono ? " · Tel: " + p.telefono : "";
      var fecha = p.fechaEntrega ? " · Entrega: " + p.fechaEntrega : "";
      var notas = p.notas ? " · Notas: " + p.notas : "";

      info.innerHTML = '<h3 class="pedido-nombre">' + Data.escapar(p.nombre) + telefono + "</h3>" +
        '<p class="pedido-detalle">' + Data.escapar(p.direccion) + " | " + p.cantidad +
        " x " + (Data.TAMANOS[p.tamano] || p.tamano) + fecha + notas + "</p>";

      articulo.appendChild(info);

      var acciones = document.createElement("div");
      acciones.className = "pedido-actions";

      var estado = document.createElement("span");
      estado.className = "estado-badge " + p.estado;
      estado.textContent = Data.ETIQUETAS_ESTADO[p.estado] || p.estado;
      acciones.appendChild(estado);

      var btnMapa = document.createElement("button");
      btnMapa.type = "button";
      btnMapa.className = "btn btn-info btn-small";
      btnMapa.textContent = "Ver mapa";
      btnMapa.addEventListener("click", function () {
        alternarMapa(articulo, p, btnMapa);
      });
      acciones.appendChild(btnMapa);

      var btnLlegar = document.createElement("button");
      btnLlegar.type = "button";
      btnLlegar.className = "btn btn-primary btn-small";
      btnLlegar.textContent = "Cómo llegar";
      btnLlegar.addEventListener("click", function () {
        abrirGoogleMapsPedido(p);
      });
      acciones.appendChild(btnLlegar);

      articulo.appendChild(acciones);
      lista.appendChild(articulo);
    });

    contenedorPedidos.appendChild(lista);
  }

  function cerrarRuta() {
    if (mapaRutaActivo) {
      mapaRutaActivo.remove();
      mapaRutaActivo = null;
    }
    listaRuta.innerHTML = "";
    mapaRuta.innerHTML = "";
    rutaTotal.textContent = "";
    rutaSinUbicacion.style.display = "none";
    rutaSinUbicacion.innerHTML = "";
    paradasRuta = [];
    btnGmaps.disabled = true;
    vistaRuta.style.display = "none";
    vistaRepartidor.style.display = "";
  }

  function abrirRuta(id) {
    if (pedidosDelRepartidor(id).length === 0) {
      UI.alerta("No tienes pedidos asignados para calcular la ruta.");
      return;
    }
    var datos = armarParadas(id);
    var paradas = rutaOptima(datos.paradas);
    renderRuta(paradas, datos.sinUbicacion);
  }

  function iniciar() {
    btnCambiar.addEventListener("click", function () {
      if (vistaRuta.style.display !== "none") cerrarRuta();
      borrarSeleccion();
      vistaRepartidor.style.display = "none";
      vistaSeleccion.style.display = "";
      renderSeleccion();
    });

    btnRuta.addEventListener("click", function () {
      var id = repartidorGuardado();
      abrirRuta(id);
    });

    btnCerrarRuta.addEventListener("click", cerrarRuta);

    btnGmaps.addEventListener("click", abrirGoogleMapsRuta);

    var guardado = repartidorGuardado();
    if (guardado && existeRepartidor(guardado)) {
      renderVista(guardado);
    } else {
      renderSeleccion();
    }
  }

  iniciar();
})();