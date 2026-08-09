(function () {
  "use strict";

  var tbody = document.getElementById("h-tabla");
  var inputBuscar = document.getElementById("h-buscar");
  var selectEstado = document.getElementById("h-estado");
  var inputDesde = document.getElementById("h-desde");
  var inputHasta = document.getElementById("h-hasta");
  var conteo = document.getElementById("h-conteo");

  ["input", "change"].forEach(function (ev) {
    inputBuscar.addEventListener(ev, render);
    selectEstado.addEventListener(ev, render);
    inputDesde.addEventListener(ev, render);
    inputHasta.addEventListener(ev, render);
  });

  document.getElementById("h-limpiar").addEventListener("click", function () {
    inputBuscar.value = "";
    selectEstado.value = "todos";
    inputDesde.value = "";
    inputHasta.value = "";
    render();
  });

  var btnExportar = document.getElementById("h-exportar");
  if (btnExportar) {
    btnExportar.addEventListener("click", function () {
      var visibles = filtrar();
      var filas = [[
        "Fecha", "Cliente", "Dirección", "Teléfono", "Cantidad", "Tamaño",
        "Total (€)", "Fecha entrega", "Repartidor", "Estado"
      ]];
      visibles.forEach(function (p) {
        filas.push([
          p.creado, p.nombre, p.direccion, p.telefono, p.cantidad,
          Data.TAMANOS[p.tamano], p.precio > 0 ? Data.totalPedido(p).toFixed(2) : "",
          p.fechaEntrega, Data.nombreRepartidor(p.repartidorId),
          Data.ETIQUETAS_ESTADO[p.estado]
        ]);
      });
      Data.exportarCSV("historial_pedidos.csv", filas);
    });
  }

  function filtrar() {
    var pedidos = Data.getPedidos().slice().sort(function (a, b) { return b.id - a.id; });
    var termino = inputBuscar.value.trim().toLowerCase();
    var estado = selectEstado.value;
    var desde = inputDesde.value;
    var hasta = inputHasta.value;

    return pedidos.filter(function (p) {
      if (estado !== "todos" && p.estado !== estado) return false;
      if (desde && p.creado < desde) return false;
      if (hasta && p.creado > hasta) return false;
      if (termino) {
        var texto = (p.nombre + " " + p.direccion + " " + p.telefono + " " +
          Data.nombreRepartidor(p.repartidorId)).toLowerCase();
        if (texto.indexOf(termino) === -1) return false;
      }
      return true;
    });
  }

  function render() {
    var visibles = filtrar();
    conteo.textContent = visibles.length;
    tbody.innerHTML = "";

    if (visibles.length === 0) {
      tbody.innerHTML = '<tr><td colspan="8" class="vacio">No hay registros que coincidan.</td></tr>';
      return;
    }

    visibles.forEach(function (p) {
      var total = p.precio > 0 ? Data.formatoMoneda(Data.totalPedido(p)) : "—";
      var fila = document.createElement("tr");
      fila.innerHTML = "<td>" + p.creado + "</td>" +
        "<td><b>" + Data.escapar(p.nombre) + "</b></td>" +
        "<td>" + Data.escapar(p.direccion) + "</td>" +
        "<td>" + p.cantidad + "</td>" +
        "<td>" + (Data.TAMANOS[p.tamano] || p.tamano) + "</td>" +
        "<td>" + total + "</td>" +
        "<td>" + Data.escapar(Data.nombreRepartidor(p.repartidorId)) + "</td>" +
        '<td><span class="estado-badge ' + p.estado + '">' +
        Data.ETIQUETAS_ESTADO[p.estado] + "</span></td>";
      tbody.appendChild(fila);
    });
  }

  render();
})();