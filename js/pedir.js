(function () {
  "use strict";

  var CLIENTE = null;
  var DIA = "";
  var SELECCION = [];

  var $ = function (id) { return document.getElementById(id); };

  function mostrarPaso(n) {
    var pasos = document.querySelectorAll(".pedir-paso");
    for (var i = 0; i < pasos.length; i++) {
      pasos[i].style.display = pasos[i].id === "paso-" + n ? "" : "none";
    }
    if (n === 2 && CLIENTE) {
      $("quien-paso2").textContent = "Cliente elegido: " + CLIENTE.nombre;
    }
    window.scrollTo(0, 0);
  }

  function coincideTexto(texto, termino) {
    var limpio = (termino || "").trim().toLowerCase();
    if (!limpio) return true;
    return (texto || "").toLowerCase().indexOf(limpio) !== -1;
  }

  function renderClientes() {
    var lista = $("lista-clientes");
    var clientes = Data.getClientes();
    var termino = $("buscar-cliente").value;
    var filtrados = [];

    clientes.slice().sort(function (a, b) {
      return (a.nombre || "").localeCompare(b.nombre || "");
    });

    for (var i = 0; i < clientes.length; i++) {
      var c = clientes[i];
      if (
        coincideTexto(c.nombre, termino) ||
        coincideTexto(c.direccion, termino) ||
        coincideTexto(c.telefono, termino)
      ) {
        filtrados.push(c);
      }
    }

    lista.innerHTML = "";

    if (!filtrados.length) {
      var vacio = document.createElement("p");
      vacio.className = "pedir-vacio";
      vacio.textContent = termino
        ? "No se encuentra ningún cliente con ese nombre."
        : "Todavía no hay clientes. Pide a la administradora que te dé de alta.";
      lista.appendChild(vacio);
      return;
    }

    for (var j = 0; j < filtrados.length; j++) {
      var boton = document.createElement("button");
      boton.type = "button";
      boton.className = "pedir-opcion";
      var detalle = [filtrados[j].direccion, filtrados[j].telefono];
      boton.innerHTML =
        "<strong>" + Data.escapar(filtrados[j].nombre) + "</strong>" +
        "<small>" + Data.escapar(detalle.join(" · ")) + "</small>";
      (function (c2) {
        boton.addEventListener("click", function () { elegirCliente(c2); });
      })(filtrados[j]);
      lista.appendChild(boton);
    }
  }

  function elegirCliente(c) {
    CLIENTE = c;
    renderStocks();
    mostrarPaso(2);
  }

  function renderStocks() {
    var claves = ["pequena", "mediana", "grande"];
    for (var i = 0; i < claves.length; i++) {
      var stock = Data.stockDisponible(claves[i]);
      var etiqueta = $("stock-" + claves[i]);
      if (etiqueta) {
        etiqueta.textContent = stock > 0 ? "Quedan " + stock : "No hay";
        etiqueta.className = "pedir-stock " + (stock > 0 ? "ok" : "sin");
      }
    }
  }

  function tamanosActivos() {
    var lista = [];
    var todos = document.querySelectorAll(".pedir-tamano");
    for (var i = 0; i < todos.length; i++) {
      if (todos[i].classList.contains("activo")) {
        lista.push(todos[i].getAttribute("data-tamano"));
      }
    }
    return lista;
  }

  function evaluarContinuar() {
    $("btn-continuar").disabled = !(tamanosActivos().length > 0 && DIA);
  }

  function fechaEntrega() {
    var f = new Date();
    if (DIA === "manana") f.setDate(f.getDate() + 1);
    return Data.fechaLocal(f);
  }

  function textoDia() {
    return DIA === "manana" ? "Mañana" : "Hoy";
  }

  function continuar() {
    if (!CLIENTE || !DIA) return;
    var lista = tamanosActivos();
    if (!lista.length) return;

    SELECCION = [];
    for (var i = 0; i < lista.length; i++) {
      SELECCION.push({ tipo: lista[i], cantidad: 1 });
    }
    renderCantidades();
    renderResumen();
    mostrarPaso(3);
  }

  function renderCantidades() {
    var cont = $("paso3-tamanos");
    cont.innerHTML = "";
    if (!SELECCION.length) return;

    for (var i = 0; i < SELECCION.length; i++) {
      (function crear(item) {
        var fila = document.createElement("div");
        fila.className = "pedir-fila";

        var info = document.createElement("div");
        info.className = "pedir-fila-info";
        info.textContent = Data.TAMANOS[item.tipo] || item.tipo;
        fila.appendChild(info);

        var stepper = document.createElement("div");
        stepper.className = "pedir-stepper-mini";

        var menos = document.createElement("button");
        menos.type = "button";
        menos.className = "pedir-btn-step-mini";
        menos.setAttribute("aria-label", "Quitar uno");
        menos.textContent = "−";

        var valor = document.createElement("span");
        valor.className = "pedir-cant-mini";
        valor.textContent = item.cantidad;

        var mas = document.createElement("button");
        mas.type = "button";
        mas.className = "pedir-btn-step-mini";
        mas.setAttribute("aria-label", "Añadir uno");
        mas.textContent = "+";

        stepper.appendChild(menos);
        stepper.appendChild(valor);
        stepper.appendChild(mas);
        fila.appendChild(stepper);

        menos.addEventListener("click", function () {
          if (item.cantidad > 1) {
            item.cantidad -= 1;
            valor.textContent = item.cantidad;
            renderResumen();
          }
        });

        mas.addEventListener("click", function () {
          if (item.cantidad < 20) {
            item.cantidad += 1;
            valor.textContent = item.cantidad;
            renderResumen();
          }
        });

        cont.appendChild(fila);
      })(SELECCION[i]);
    }
  }

  function renderResumen() {
    var precioTotal = 0;
    var conPrecio = false;
    var sinPrecio = false;
    var html = "";

    for (var i = 0; i < SELECCION.length; i++) {
      var item = SELECCION[i];
      var precio = Data.ultimoPrecio(item.tipo);
      if (precio > 0) {
        conPrecio = true;
        precioTotal += precio * item.cantidad;
        html += "<div class='resumen-linea'>" +
          Data.escapar(Data.TAMANOS[item.tipo] || item.tipo) +
          " x " + item.cantidad +
          " <strong>" + Data.formatoMoneda(precio * item.cantidad) + "</strong></div>";
      } else {
        sinPrecio = true;
        html += "<div class='resumen-linea'>" +
          Data.escapar(Data.TAMANOS[item.tipo] || item.tipo) +
          " x " + item.cantidad +
          " <strong>por confirmar</strong></div>";
      }
    }

    if (SELECCION.length) {
      html += "<div class='resumen-linea'>Entrega: <strong>" + textoDia() +
        " (" + fechaEntrega() + ")</strong></div>";
    }
    if (conPrecio) {
      html += "<div class='resumen-total'>Total: <strong>" + Data.formatoMoneda(precioTotal) +
        "</strong></div>";
    } else if (sinPrecio) {
      html += "<div class='resumen-total'>Precio: por confirmar</div>";
    }

    var resumen = $("resumen-pedido");
    if (resumen) resumen.innerHTML = html;

    var avisos = [];
    for (var j = 0; j < SELECCION.length; j++) {
      var it = SELECCION[j];
      var stock = Data.stockDisponible(it.tipo);
      if (stock < it.cantidad) {
        avisos.push((Data.TAMANOS[it.tipo] || it.tipo) +
          " (quedan " + stock + ")");
      }
    }

    var aviso = $("aviso-stock");
    if (avisos.length) {
      aviso.style.display = "block";
      aviso.textContent = "Ojo: quedan pocas de " + avisos.join(", ") +
        ". Igualmente quedará pedido.";
    } else {
      aviso.style.display = "none";
    }
  }

  function confirmar() {
    if (!CLIENTE || !DIA || !SELECCION.length) return;

    var pedidos = Data.getPedidos();
    var total = 0;
    var conPrecio = false;
    var lineas = [];

    for (var i = 0; i < SELECCION.length; i++) {
      var item = SELECCION[i];
      if (!item.cantidad) continue;
      var precio = Data.ultimoPrecio(item.tipo) || 0;
      var texto = Data.TAMANOS[item.tipo] || item.tipo;

      var pedido = {
        id: Data.genId(),
        clienteId: CLIENTE.id,
        nombre: CLIENTE.nombre,
        telefono: CLIENTE.telefono || "",
        direccion: CLIENTE.direccion || "",
        cantidad: item.cantidad,
        tamano: item.tipo,
        precio: precio,
        fechaEntrega: fechaEntrega(),
        notas: "",
        repartidorId: null,
        estado: "pendiente",
        creado: Data.hoy()
      };

      pedidos.unshift(pedido);

      if (precio > 0) {
        conPrecio = true;
        total += precio * item.cantidad;
        lineas.push(item.cantidad + " x " + Data.escapar(Data.TAMANOS[pedido.tamano] || pedido.tamano) + " (" +
          Data.formatoMoneda(precio * item.cantidad) + ")");
      } else {
        lineas.push(item.cantidad + " x " + Data.escapar(Data.TAMANOS[pedido.tamano] || pedido.tamano) + " (por confirmar)");
      }
    }

    Data.savePedidos(pedidos);

    var okHtml = "<strong>" + Data.escapar(CLIENTE.nombre) + "</strong><br/>" +
      lineas.join("<br/>");
    if (conPrecio) okHtml += "<br/>Total: <strong>" + Data.formatoMoneda(total) + "</strong>";
    okHtml += "<br/>Entrega: <strong>" + textoDia() + "</strong>";

    $("resumen-ok").innerHTML = okHtml;
    mostrarPaso(4);
  }

  function reiniciar() {
    CLIENTE = null;
    DIA = "";
    SELECCION = [];
    $("buscar-cliente").value = "";

    var activos = document.querySelectorAll(".pedir-tamano.activo, .pedir-dia.activo");
    for (var i = 0; i < activos.length; i++) {
      activos[i].classList.remove("activo");
    }

    renderClientes();
    evaluarContinuar();
    mostrarPaso(1);
  }

  function iniciar() {
    $("buscar-cliente").addEventListener("input", renderClientes);
    $("buscar-cliente").addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      var botones = $("lista-clientes").querySelectorAll(".pedir-opcion");
      if (botones.length === 1) botones[0].click();
    });

    var tamanos = document.querySelectorAll(".pedir-tamano");
    for (var i = 0; i < tamanos.length; i++) {
      (function (boton) {
        boton.addEventListener("click", function () {
          boton.classList.toggle("activo");
          evaluarContinuar();
        });
      })(tamanos[i]);
    }

    var dias = document.querySelectorAll(".pedir-dia");
    for (var j = 0; j < dias.length; j++) {
      (function (boton) {
        boton.addEventListener("click", function () {
          if (boton.classList.contains("activo")) {
            boton.classList.remove("activo");
            DIA = "";
          } else {
            for (var k = 0; k < dias.length; k++) {
              if (dias[k] !== boton) dias[k].classList.remove("activo");
            }
            boton.classList.add("activo");
            DIA = boton.getAttribute("data-dia");
          }
          evaluarContinuar();
        });
      })(dias[j]);
    }

    $("btn-continuar").addEventListener("click", continuar);
    $("btn-confirmar").addEventListener("click", confirmar);
    $("btn-atras-p2").addEventListener("click", function () { mostrarPaso(1); });
    $("btn-atras-p3").addEventListener("click", function () { mostrarPaso(2); });
    $("btn-otro").addEventListener("click", reiniciar);

    renderClientes();
    evaluarContinuar();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();