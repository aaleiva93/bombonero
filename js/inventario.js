(function () {
  "use strict";

  var inventario = Data.getInventario();

  var CAMPOS = [
    { clave: "disponibles", etiqueta: "Disponibles" },
    { clave: "enReparto", etiqueta: "En reparto" },
    { clave: "vacias", etiqueta: "Vacías" },
    { clave: "danadas", etiqueta: "Dañadas" }
  ];

  function renderStock() {
    var contenedor = document.getElementById("stock");
    contenedor.innerHTML = "";

    Object.keys(Data.TAMANOS).forEach(function (tam) {
      var linea = document.createElement("div");
      linea.className = "inv-linea";

      var nombre = document.createElement("span");
      nombre.className = "inv-nombre";
      nombre.textContent = Data.TAMANOS[tam];
      linea.appendChild(nombre);

      var campos = document.createElement("div");
      campos.className = "inv-campos";

      CAMPOS.forEach(function (campo) {
        var caja = document.createElement("div");
        caja.className = "inv-campo";
        caja.innerHTML = "<span>" + campo.etiqueta + "</span>";

        var input = document.createElement("input");
        input.type = "number";
        input.min = "0";
        input.value = inventario[tam][campo.clave];
        input.dataset.tam = tam;
        input.dataset.campo = campo.clave;
        input.addEventListener("change", function () {
          var valor = Math.max(0, parseInt(input.value, 10) || 0);
          inventario[tam][campo.clave] = valor;
          Data.saveInventario(inventario);
          renderAviso();
        });
        caja.appendChild(input);
        campos.appendChild(caja);
      });

      linea.appendChild(campos);
      contenedor.appendChild(linea);
    });

    renderAviso();
  }

  function renderAviso() {
    var aviso = document.getElementById("aviso");
    var sinStock = Object.keys(Data.TAMANOS).filter(function (tam) {
      return inventario[tam].disponibles <= 0;
    });

    if (sinStock.length > 0) {
      aviso.style.display = "block";
      aviso.textContent = "Sin stock disponible de: " +
        sinStock.map(function (t) { return Data.TAMANOS[t]; }).join(", ") +
        ". Recibe mercancía o actualiza el stock.";
    } else {
      aviso.style.display = "none";
    }
  }

  function renderMovimientos() {
    var movimientos = Data.getMovimientos();
    var tbody = document.querySelector("#movimientos tbody");
    tbody.innerHTML = "";

    if (movimientos.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="vacio">Sin movimientos registrados.</td></tr>';
      return;
    }

    movimientos.forEach(function (m) {
      var fila = document.createElement("tr");
      var signo = m.tipo === "Salida" ? "-" : "+";
      fila.innerHTML = "<td>" + m.fecha + "</td><td>" + m.tipo + "</td><td>" +
        (Data.TAMANOS[m.tamano] || m.tamano) + "</td><td><b>" + signo + m.cantidad +
        "</b></td><td>" + Data.escapar(m.nota || "") + "</td>";
      tbody.appendChild(fila);
    });
  }

  document.getElementById("entrada-form").addEventListener("submit", function (e) {
    e.preventDefault();

    var tamano = document.getElementById("e-tamano").value;
    var cantidad = parseInt(document.getElementById("e-cantidad").value, 10) || 0;
    var nota = document.getElementById("e-nota").value.trim();

    if (cantidad <= 0) return;

    inventario[tamano].disponibles += cantidad;
    Data.saveInventario(inventario);

    Data.registrarMovimiento({
      tipo: "Entrada",
      tamano: tamano,
      cantidad: cantidad,
      nota: nota
    });

    document.getElementById("e-cantidad").value = "1";
    document.getElementById("e-nota").value = "";
    renderStock();
    renderMovimientos();
  });

  renderStock();
  renderMovimientos();
})();
