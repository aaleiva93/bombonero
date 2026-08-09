(function () {
  "use strict";

  var clientes = Data.getClientes();
  var terminoBusqueda = "";

  var form = document.getElementById("cliente-form");
  var lista = document.getElementById("lista-clientes");
  var buscar = document.getElementById("buscar");
  var clienteIdEditando = null;

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var nombre = document.getElementById("c-nombre").value.trim();
    var telefono = document.getElementById("c-telefono").value.trim();
    var cedula = document.getElementById("c-cedula").value.trim();
    var direccion = document.getElementById("c-direccion").value.trim();
    var notas = document.getElementById("c-notas").value.trim();

    if (clienteIdEditando) {
      var cliente = clientes.find(function (c) { return c.id === clienteIdEditando; });
      if (cliente) {
        cliente.nombre = nombre;
        cliente.telefono = telefono;
        cliente.cedula = cedula;
        cliente.direccion = direccion;
        cliente.notas = notas;

        var pedidos = Data.getPedidos();
        pedidos.forEach(function (p) {
          if (p.clienteId === cliente.id) {
            p.nombre = nombre;
            if (telefono) p.telefono = telefono;
            if (direccion) p.direccion = direccion;
          }
        });
        Data.savePedidos(pedidos);
      }
      clienteIdEditando = null;
      form.querySelector('button[type="submit"]').textContent = "Guardar cliente";
    } else {
      clientes.unshift({
        id: Data.genId(),
        nombre: nombre,
        telefono: telefono,
        cedula: cedula,
        direccion: direccion,
        notas: notas,
        creado: Data.hoy()
      });
    }

    Data.saveClientes(clientes);
    form.reset();
    render();
  });

  document.getElementById("c-btn-limpiar").addEventListener("click", function () {
    form.reset();
    clienteIdEditando = null;
    form.querySelector('button[type="submit"]').textContent = "Guardar cliente";
  });

  buscar.addEventListener("input", function (e) {
    terminoBusqueda = e.target.value.toLowerCase();
    render();
  });

  function pedidosDeCliente(clienteId) {
    return Data.getPedidos()
      .filter(function (p) { return p.clienteId === clienteId; })
      .sort(function (a, b) { return b.id - a.id; });
  }

  function resumenCliente(cliente) {
    var pedidos = pedidosDeCliente(cliente.id);
    var totalEntregado = pedidos.filter(function (p) { return p.estado === "entregado"; });
    var bombonas = totalEntregado.reduce(function (acc, p) { return acc + p.cantidad; }, 0);
    var ingresos = totalEntregado.reduce(function (acc, p) { return acc + Data.totalPedido(p); }, 0);
    return "Pedidos: " + pedidos.length + " | Bombonas entregadas: " + bombonas +
      " | Total: " + Data.formatoMoneda(ingresos);
  }

  function renderHistorial(cliente, contenedor) {
    var pedidos = pedidosDeCliente(cliente.id);
    var html = '<h4>Historial de pedidos</h4>';

    if (pedidos.length === 0) {
      html += '<p class="vacio">Este cliente aún no tiene pedidos.</p>';
      contenedor.innerHTML = html;
      return;
    }

    html += '<div class="tabla-wrapper"><table class="tabla"><thead><tr>' +
      "<th>Fecha</th><th>Cantidad</th><th>Tamaño</th><th>Total</th><th>Estado</th></tr></thead><tbody>";

    pedidos.forEach(function (p) {
      var total = p.precio > 0 ? Data.formatoMoneda(Data.totalPedido(p)) : "—";
      html += "<tr><td>" + p.creado + "</td><td>" + p.cantidad + "</td><td>" +
        (Data.TAMANOS[p.tamano] || p.tamano) + "</td><td>" + total + "</td><td>" +
        '<span class="estado-badge ' + p.estado + '">' + Data.ETIQUETAS_ESTADO[p.estado] + "</span></td></tr>";
    });
    html += "</tbody></table></div>";
    contenedor.innerHTML = html;
  }

  function render() {
    var visibles = clientes.filter(function (c) {
      if (!terminoBusqueda) return true;
      var texto = (c.nombre + " " + c.telefono + " " + c.direccion + " " + c.cedula).toLowerCase();
      return texto.indexOf(terminoBusqueda) !== -1;
    });

    lista.innerHTML = "";

    if (visibles.length === 0) {
      var vacio = document.createElement("p");
      vacio.className = "vacio";
      vacio.textContent = "No hay clientes que mostrar.";
      lista.appendChild(vacio);
      return;
    }

    visibles.forEach(function (cliente) {
      var articulo = document.createElement("article");
      articulo.className = "pedido cliente-card";

      var info = document.createElement("div");
      info.className = "pedido-info";
      var detalle = (cliente.telefono ? "Tel: " + cliente.telefono : "") +
        (cliente.direccion ? " | " + cliente.direccion : "") +
        (cliente.cedula ? " | Cédula: " + cliente.cedula : "");
      info.innerHTML = '<h3 class="pedido-nombre">' + Data.escapar(cliente.nombre) + "</h3>" +
        '<p class="pedido-detalle">' + Data.escapar(detalle) + "</p>" +
        '<p class="pedido-detalle" style="color:#2e8b57;">' + Data.escapar(resumenCliente(cliente)) + "</p>";
      articulo.appendChild(info);

      var acciones = document.createElement("div");
      acciones.className = "pedido-actions";

      var btnPedido = document.createElement("button");
      btnPedido.className = "btn btn-primary btn-small";
      btnPedido.textContent = "Nuevo pedido";
      btnPedido.addEventListener("click", function () {
        Data.setBorrador({
          nombre: cliente.nombre,
          telefono: cliente.telefono,
          direccion: cliente.direccion
        });
        location.href = "pedidos.html";
      });
      acciones.appendChild(btnPedido);

      var btnHistorial = document.createElement("button");
      btnHistorial.className = "btn btn-secondary btn-small";
      btnHistorial.textContent = "Ver historial";
      btnHistorial.addEventListener("click", function () {
        var hist = articulo.querySelector(".cliente-historial");
        if (hist) {
          hist.remove();
          articulo.classList.remove("detalle-abierto");
          btnHistorial.textContent = "Ver historial";
          return;
        }
        hist = document.createElement("div");
        hist.className = "cliente-historial";
        articulo.appendChild(hist);
        renderHistorial(cliente, hist);
        articulo.classList.add("detalle-abierto");
        btnHistorial.textContent = "Ocultar historial";
      });
      acciones.appendChild(btnHistorial);

      var btnEditar = document.createElement("button");
      btnEditar.className = "btn btn-secondary btn-small";
      btnEditar.textContent = "Editar";
      btnEditar.addEventListener("click", function () {
        clienteIdEditando = cliente.id;
        document.getElementById("c-nombre").value = cliente.nombre;
        document.getElementById("c-telefono").value = cliente.telefono;
        document.getElementById("c-cedula").value = cliente.cedula;
        document.getElementById("c-direccion").value = cliente.direccion;
        document.getElementById("c-notas").value = cliente.notas;
        form.querySelector('button[type="submit"]').textContent = "Actualizar cliente";
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      acciones.appendChild(btnEditar);

      var btnBorrar = document.createElement("button");
      btnBorrar.className = "btn btn-danger btn-small";
      btnBorrar.textContent = "Eliminar";
      btnBorrar.addEventListener("click", function () {
        UI.confirmar("¿Eliminar el cliente " + cliente.nombre + "?", function () {
          clientes = clientes.filter(function (c) { return c.id !== cliente.id; });
          Data.saveClientes(clientes);
          render();
        });
      });
      acciones.appendChild(btnBorrar);

      articulo.appendChild(acciones);
      lista.appendChild(articulo);
    });
  }

  /* ---- Mapa de clientes ---- */

  var mapa = null;
  var marcadores = {};
  var colaGeocodificacion = [];
  var geocodificando = false;
  var CENTRO_INICIAL = [9.4, -66.1];

  function iconoPunto() {
    return L.divIcon({
      className: "mapa-pin",
      html: '<svg viewBox="0 0 24 24" width="30" height="30"><path fill="#f97316" stroke="#fff" stroke-width="1.5" d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7z"/><circle cx="12" cy="9" r="2.6" fill="#fff"/></svg>',
      iconSize: [30, 30],
      iconAnchor: [15, 30],
      popupAnchor: [0, -28]
    });
  }

  function agregarMarcador(cliente) {
    if (!mapa) return;
    var marca = L.marker([cliente.lat, cliente.lng], { icon: iconoPunto() })
      .addTo(mapa)
      .bindPopup(
        "<b>" + Data.escapar(cliente.nombre) + "</b><br>" +
        Data.escapar(cliente.direccion) +
        (cliente.telefono ? "<br>Tel: " + Data.escapar(cliente.telefono) : "")
      );
    marcadores[cliente.id] = marca;
  }

  function marcarEstado() {
    var estado = document.getElementById("mapa-estado");
    if (!estado) return;
    var conDireccion = clientes.filter(function (c) { return c.direccion; }).length;
    var ubicados = clientes.filter(function (c) { return c.lat && c.lng; }).length;
    estado.textContent = conDireccion === 0
      ? "Añade clientes con dirección para verlos en el mapa."
      : ubicados + " de " + conDireccion + " clientes con dirección ubicados en el mapa.";
  }

  function procesarCola() {
    if (geocodificando) return;
    if (colaGeocodificacion.length === 0) {
      marcarEstado();
      return;
    }
    geocodificando = true;
    var cliente = colaGeocodificacion.shift();
    var estado = document.getElementById("mapa-estado");
    if (estado) estado.textContent = "Ubicando a " + cliente.nombre + "…";
    fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" +
      encodeURIComponent(cliente.direccion + ", Venezuela"))
      .then(function (r) { return r.json(); })
      .then(function (datos) {
        if (datos && datos.length > 0) {
          cliente.lat = parseFloat(datos[0].lat);
          cliente.lng = parseFloat(datos[0].lon);
          agregarMarcador(cliente);
          Data.saveClientes(clientes);
        }
        geocodificando = false;
        setTimeout(procesarCola, 1100);
      })
      .catch(function () {
        geocodificando = false;
        setTimeout(procesarCola, 1100);
      });
  }

  function ubicarEnMapa() {
    var contenedor = document.getElementById("mapa-clientes");
    var estado = document.getElementById("mapa-estado");
    if (!contenedor) return;
    if (typeof L === "undefined") {
      if (estado) estado.textContent = "El mapa no está disponible en este navegador.";
      return;
    }
    mapa = L.map("mapa-clientes", { center: CENTRO_INICIAL, zoom: 6 });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(mapa);

    clientes.forEach(function (c) {
      if (c.lat && c.lng) agregarMarcador(c);
    });

    if (!navigator.onLine) {
      if (estado) estado.textContent = "Sin conexión: el mapa se cargará cuando tengas internet.";
      return;
    }

    colaGeocodificacion = clientes.filter(function (c) {
      return c.direccion && !(c.lat && c.lng);
    });
    procesarCola();
  }

  document.getElementById("mapa-centrar").addEventListener("click", function () {
    if (!mapa) return;
    var puntos = [];
    Object.keys(marcadores).forEach(function (id) {
      puntos.push(marcadores[id].getLatLng());
    });
    if (puntos.length === 0) {
      mapa.setView(CENTRO_INICIAL, 6);
      return;
    }
    mapa.fitBounds(L.latLngBounds(puntos).pad(0.2));
  });

  render();
  ubicarEnMapa();
})();
