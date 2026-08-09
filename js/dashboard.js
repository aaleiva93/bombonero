(function () {
  "use strict";

  function renderStats() {
    var pedidos = Data.getPedidos();
    var hoy = Data.hoy();
    var clientes = Data.getClientes();

    var pendientes = pedidos.filter(function (p) {
      return p.estado === "pendiente";
    }).length;

    var enReparto = pedidos.filter(function (p) {
      return p.estado === "en_reparto";
    }).length;

    var delDia = pedidos.filter(function (p) {
      return p.creado === hoy;
    });

    var entregadosHoy = pedidos.filter(function (p) {
      return p.estado === "entregado" &&
        ((p.entregadoEn && p.entregadoEn === hoy) || p.creado === hoy);
    });

    var bombonasHoy = delDia.reduce(function (acc, p) {
      return p.estado === "cancelado" ? acc : acc + p.cantidad;
    }, 0);

    var estadisticas = [
      { numero: pedidos.length, etiqueta: "Pedidos totales", clase: "" },
      { numero: pendientes, etiqueta: "Pendientes", clase: "" },
      { numero: enReparto, etiqueta: "En reparto", clase: "azul" },
      { numero: entregadosHoy.length, etiqueta: "Entregados hoy", clase: "verde" },
      { numero: bombonasHoy, etiqueta: "Bombonas hoy", clase: "rojo" },
      { numero: clientes.length, etiqueta: "Clientes", clase: "" }
    ];

    var contenedor = document.getElementById("stats");
    contenedor.innerHTML = "";
    estadisticas.forEach(function (s) {
      var div = document.createElement("div");
      div.className = "stat-card " + s.clase;
      div.innerHTML = '<div class="numero">' + s.numero + "</div>" +
        '<div class="etiqueta">' + s.etiqueta + "</div>";
      contenedor.appendChild(div);
    });
  }

  function renderGrafico() {
    var pedidos = Data.getPedidos();
    var fechas = [];
    for (var i = 6; i >= 0; i--) {
      var d = new Date();
      d.setDate(d.getDate() - i);
      fechas.push({
        fecha: Data.fechaLocal(d),
        etiqueta: d.getDate() + "/" + (d.getMonth() + 1)
      });
    }

    var conteos = fechas.map(function (f) {
      return {
        etiqueta: f.etiqueta,
        cantidad: pedidos.filter(function (p) {
          return p.creado === f.fecha && p.estado !== "cancelado";
        }).length
      };
    });

    var max = Math.max.apply(null, conteos.map(function (c) { return c.cantidad; }).concat([1]));

    var contenedor = document.getElementById("grafico");
    contenedor.innerHTML = "";
    conteos.forEach(function (c) {
      var col = document.createElement("div");
      col.className = "bar-col";

      var val = document.createElement("div");
      val.className = "bar-val";
      val.textContent = c.cantidad;

      var barra = document.createElement("div");
      barra.className = "bar";
      barra.style.height = Math.max(4, Math.round((c.cantidad / max) * 130)) + "px";

      var label = document.createElement("div");
      label.className = "bar-label";
      label.textContent = c.etiqueta;

      col.appendChild(val);
      col.appendChild(barra);
      col.appendChild(label);
      contenedor.appendChild(col);
    });
  }

  function renderPedidosHoy() {
    var pedidos = Data.getPedidos();
    var hoy = Data.hoy();

    var activos = pedidos.filter(function (p) {
      return p.creado === hoy &&
        (p.estado === "pendiente" || p.estado === "en_reparto");
    });

    var contenedor = document.getElementById("pedidos-hoy");
    contenedor.innerHTML = "";

    if (activos.length === 0) {
      var vacio = document.createElement("p");
      vacio.className = "vacio";
      vacio.textContent = "No hay pedidos pendientes para hoy.";
      contenedor.appendChild(vacio);
      return;
    }

    var lista = document.createElement("div");
    lista.className = "lista";

    activos.forEach(function (p) {
      var articulo = document.createElement("article");
      articulo.className = "pedido estado-" + p.estado;

      var info = document.createElement("div");
      info.className = "pedido-info";
      info.innerHTML = '<h3 class="pedido-nombre">' + Data.escapar(p.nombre) + "</h3>" +
        '<p class="pedido-detalle">' + Data.escapar(p.direccion) +
        " | " + p.cantidad + " x " + (Data.TAMANOS[p.tamano] || p.tamano) +
        " | " + (Data.ETIQUETAS_ESTADO[p.estado] || p.estado) + "</p>";
      articulo.appendChild(info);

      var acciones = document.createElement("div");
      acciones.className = "pedido-actions";

      if (p.estado === "pendiente") {
        var btnReparto = document.createElement("button");
        btnReparto.className = "btn btn-info btn-small";
        btnReparto.textContent = "Enviar a reparto";
        btnReparto.addEventListener("click", function () {
          p.estado = "en_reparto";
          Data.savePedidos(pedidos);
          render();
        });
        acciones.appendChild(btnReparto);
      }

      if (p.estado === "en_reparto") {
        var btnEntregado = document.createElement("button");
        btnEntregado.className = "btn btn-success btn-small";
        btnEntregado.textContent = "Marcar entregado";
        btnEntregado.addEventListener("click", function () {
          var res = Data.cambiarEstado(p, "entregado");
          Data.savePedidos(pedidos);
          if (res && res.salida < res.cantidad) {
            UI.alerta("Stock insuficiente: solo se registraron " + res.salida +
              " de " + res.cantidad + " bombonas.");
          }
          render();
        });
        acciones.appendChild(btnEntregado);
      }

      articulo.appendChild(acciones);
      lista.appendChild(articulo);
    });

    contenedor.appendChild(lista);
  }

  function renderInventario() {
    var inventario = Data.getInventario();
    var contenedor = document.getElementById("inventario-resumen");
    contenedor.innerHTML = "";

    var bajo = [];
    var html = '<div class="tabla-wrapper"><table class="tabla"><thead><tr>' +
      "<th>Tamaño</th><th>Disponibles</th><th>En reparto</th><th>Vacías</th><th>Dañadas</th></tr></thead><tbody>";

    Object.keys(Data.TAMANOS).forEach(function (tam) {
      var s = inventario[tam];
      if (s.disponibles <= 0) bajo.push(Data.TAMANOS[tam]);
      html += "<tr><td>" + Data.TAMANOS[tam] + "</td><td><b>" + s.disponibles +
        "</b></td><td>" + s.enReparto + "</td><td>" + s.vacias +
        "</td><td>" + s.danadas + "</td></tr>";
    });
    html += "</tbody></table></div>";

    if (bajo.length > 0) {
      html = '<div class="aviso-bajo-stock">Sin stock disponible de: ' +
        bajo.join(", ") + ". Actualiza el inventario.</div>" + html;
    }

    contenedor.innerHTML = html;
  }

  function render() {
    renderStats();
    renderGrafico();
    renderPedidosHoy();
    renderInventario();
  }

  render();
})();
