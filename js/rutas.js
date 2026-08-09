(function () {
  "use strict";

  var repartidores = Data.getRepartidores();
  var pedidos = Data.getPedidos();
  var fechaRuta = Data.hoy();
  var repartidorIdEditando = null;

  var listaRepartidores = document.getElementById("lista-repartidores");
  var formRepartidor = document.getElementById("repartidor-form");
  var selectFecha = document.getElementById("fecha-ruta");
  var btnGuardarRepartidor = formRepartidor.querySelector('button[type="submit"]');
  selectFecha.value = fechaRuta;

  document.getElementById("btn-nuevo-repartidor").addEventListener("click", function () {
    repartidorIdEditando = null;
    btnGuardarRepartidor.textContent = "Guardar";
    formRepartidor.style.display = "grid";
    document.getElementById("r-nombre").focus();
  });

  document.getElementById("r-btn-cancelar").addEventListener("click", function () {
    repartidorIdEditando = null;
    btnGuardarRepartidor.textContent = "Guardar";
    formRepartidor.style.display = "none";
    formRepartidor.reset();
  });

  formRepartidor.addEventListener("submit", function (e) {
    e.preventDefault();
    var nombre = document.getElementById("r-nombre").value.trim();
    var telefono = document.getElementById("r-telefono").value.trim();
    var vehiculo = document.getElementById("r-vehiculo").value.trim();

    if (repartidorIdEditando) {
      var aEditar = null;
      for (var i = 0; i < repartidores.length; i++) {
        if (repartidores[i].id === repartidorIdEditando) { aEditar = repartidores[i]; break; }
      }
      if (aEditar) {
        aEditar.nombre = nombre;
        aEditar.telefono = telefono;
        aEditar.vehiculo = vehiculo;
      }
      repartidorIdEditando = null;
      btnGuardarRepartidor.textContent = "Guardar";
    } else {
      repartidores.push({
        id: Data.genId(),
        nombre: nombre,
        telefono: telefono,
        vehiculo: vehiculo
      });
    }

    Data.saveRepartidores(repartidores);
    formRepartidor.style.display = "none";
    formRepartidor.reset();
    renderRepartidores();
    renderAsignacion();
  });

  selectFecha.addEventListener("change", function () {
    fechaRuta = selectFecha.value || Data.hoy();
    renderAsignacion();
  });

  function renderRepartidores() {
    listaRepartidores.innerHTML = "";

    if (repartidores.length === 0) {
      listaRepartidores.innerHTML = '<p class="vacio">No hay repartidores registrados.</p>';
      return;
    }

    repartidores.forEach(function (r) {
      var card = document.createElement("article");
      card.className = "pedido repartidor-card";

      var info = document.createElement("div");
      info.className = "pedido-info";
      var detalle = (r.telefono ? "Tel: " + r.telefono : "") +
        (r.vehiculo ? " | " + r.vehiculo : "");
      info.innerHTML = '<h3 class="pedido-nombre">' + Data.escapar(r.nombre) + "</h3>" +
        '<p class="pedido-detalle">' + Data.escapar(detalle) + "</p>";
      card.appendChild(info);

      var acciones = document.createElement("div");
      acciones.className = "pedido-actions";

      var btnEditar = document.createElement("button");
      btnEditar.className = "btn btn-secondary btn-small";
      btnEditar.textContent = "Editar";
      btnEditar.addEventListener("click", function () {
        repartidorIdEditando = r.id;
        btnGuardarRepartidor.textContent = "Actualizar";
        document.getElementById("r-nombre").value = r.nombre;
        document.getElementById("r-telefono").value = r.telefono;
        document.getElementById("r-vehiculo").value = r.vehiculo;
        formRepartidor.style.display = "grid";
        window.scrollTo({ top: 0, behavior: "smooth" });
        document.getElementById("r-nombre").focus();
      });
      acciones.appendChild(btnEditar);

      var btnBorrar = document.createElement("button");
      btnBorrar.className = "btn btn-danger btn-small";
      btnBorrar.textContent = "Eliminar";
      btnBorrar.addEventListener("click", function () {
        UI.confirmar("¿Eliminar a " + r.nombre + "?", function () {
          repartidores = repartidores.filter(function (x) { return x.id !== r.id; });
          pedidos.forEach(function (p) {
            if (p.repartidorId === r.id) p.repartidorId = null;
          });
          Data.savePedidos(pedidos);
          Data.saveRepartidores(repartidores);
          renderRepartidores();
          renderAsignacion();
        });
      });
      acciones.appendChild(btnBorrar);

      card.appendChild(acciones);
      listaRepartidores.appendChild(card);
    });
  }

  function pedidosDeRuta() {
    return pedidos.filter(function (p) {
      return p.creado === fechaRuta &&
        (p.estado === "pendiente" || p.estado === "en_reparto");
    });
  }

  function opcionesRepartidor(seleccionado) {
    var html = '<option value="">Sin asignar</option>';
    repartidores.forEach(function (r) {
      var sel = r.id === seleccionado ? " selected" : "";
      html += '<option value="' + r.id + '"' + sel + ">" + Data.escapar(r.nombre) + "</option>";
    });
    return html;
  }

  function renderResumen() {
    var pedidosRuta = pedidosDeRuta();
    var contenedor = document.getElementById("resumen-rutas");

    var porNombre = {};
    repartidores.forEach(function (r) { porNombre[r.id] = r.nombre; });

    var porRepartidor = {};
    repartidores.forEach(function (r) {
      porRepartidor[r.id] = { pedidos: 0, bombonas: 0 };
    });
    pedidosRuta.forEach(function (p) {
      if (p.repartidorId && porRepartidor[p.repartidorId]) {
        porRepartidor[p.repartidorId].pedidos += 1;
        porRepartidor[p.repartidorId].bombonas += p.cantidad;
      }
    });

    var html = "";
    Object.keys(porRepartidor).forEach(function (id) {
      var r = porRepartidor[id];
      var nombre = porNombre[parseInt(id, 10)] || "Repartidor";
      html += '<div class="stat-card"><div class="numero">' + r.pedidos + "</div>" +
        '<div class="etiqueta">' + Data.escapar(nombre) + " · " + r.bombonas + " bombonas</div></div>";
    });

    if (html) {
      contenedor.innerHTML = '<div class="stats-grid" style="margin-bottom:0;">' + html + "</div>";
    } else {
      contenedor.innerHTML = '<p class="vacio">Añade repartidores para ver el resumen.</p>';
    }
  }

  function renderAsignacion() {
    var pedidosRuta = pedidosDeRuta();
    var contenedor = document.getElementById("asignacion");
    renderResumen();

    contenedor.innerHTML = "";

    if (pedidosRuta.length === 0) {
      contenedor.innerHTML = '<p class="vacio">No hay pedidos pendientes o en reparto para esta fecha.</p>';
      return;
    }

    var lista = document.createElement("div");
    lista.className = "lista";

    pedidosRuta.forEach(function (p) {
      var articulo = document.createElement("article");
      articulo.className = "pedido estado-" + p.estado;

      var info = document.createElement("div");
      info.className = "pedido-info";
      var estado = p.estado === "en_reparto" ? " | En reparto" : " | Pendiente";
      info.innerHTML = '<h3 class="pedido-nombre">' + Data.escapar(p.nombre) + "</h3>" +
        '<p class="pedido-detalle">' + Data.escapar(p.direccion) + " | " + p.cantidad +
        " x " + (Data.TAMANOS[p.tamano] || p.tamano) + estado + "</p>";
      articulo.appendChild(info);

      var acciones = document.createElement("div");
      acciones.className = "pedido-actions";

      var select = document.createElement("select");
      select.className = "estado-select";
      select.innerHTML = opcionesRepartidor(p.repartidorId);
      select.addEventListener("change", function () {
        p.repartidorId = select.value ? parseInt(select.value, 10) : null;
        Data.savePedidos(pedidos);
        renderAsignacion();
      });
      acciones.appendChild(select);

      if (p.estado === "pendiente") {
        var btnEnviar = document.createElement("button");
        btnEnviar.className = "btn btn-info btn-small";
        btnEnviar.textContent = "Enviar a reparto";
        btnEnviar.addEventListener("click", function () {
          p.estado = "en_reparto";
          Data.savePedidos(pedidos);
          renderAsignacion();
        });
        acciones.appendChild(btnEnviar);
      }

      if (p.estado === "en_reparto") {
        var btnEntregado = document.createElement("button");
        btnEntregado.className = "btn btn-success btn-small";
        btnEntregado.textContent = "Entregado";
        btnEntregado.addEventListener("click", function () {
          var res = Data.cambiarEstado(p, "entregado");
          Data.savePedidos(pedidos);
          if (res && res.salida < res.cantidad) {
            UI.alerta("Stock insuficiente: solo se registraron " + res.salida +
              " de " + res.cantidad + " bombonas.");
          }
          renderAsignacion();
        });
        acciones.appendChild(btnEntregado);
      }

      articulo.appendChild(acciones);
      lista.appendChild(articulo);
    });

    contenedor.appendChild(lista);
  }

  renderRepartidores();
  renderAsignacion();
})();