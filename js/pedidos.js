(function () {
  "use strict";

  var pedidos = Data.getPedidos();
  var filtroEstado = "todos";
  var terminoBusqueda = "";
  var pedidoIdEditando = null;

  var form = document.getElementById("pedido-form");
  var lista = document.getElementById("lista-pedidos");
  var buscar = document.getElementById("buscar");
  var datalist = document.getElementById("clientes-list");
  var btnEnviar = form.querySelector('button[type="submit"]');

  function valoresPorDefecto() {
    document.getElementById("cantidad").value = "1";
    document.getElementById("tamano").value = "mediana";
    document.getElementById("precio").value = "";
  }

  function refrescarDatalist() {
    datalist.innerHTML = "";
    Data.getClientes().forEach(function (c) {
      var opt = document.createElement("option");
      opt.value = c.nombre;
      datalist.appendChild(opt);
    });
  }

  function prellenarBorrador() {
    var b = Data.getBorrador();
    if (!b) return;
    if (b.nombre) document.getElementById("nombre").value = b.nombre;
    if (b.telefono) document.getElementById("telefono").value = b.telefono;
    if (b.direccion) document.getElementById("direccion").value = b.direccion;
    Data.clearBorrador();
  }

  function autoCompletarCliente() {
    var nombre = document.getElementById("nombre").value.trim();
    var cliente = Data.buscarClientePorNombre(nombre);
    if (!cliente) return;
    if (!document.getElementById("telefono").value) {
      document.getElementById("telefono").value = cliente.telefono || "";
    }
    if (!document.getElementById("direccion").value) {
      document.getElementById("direccion").value = cliente.direccion || "";
    }
  }

  document.getElementById("nombre").addEventListener("blur", autoCompletarCliente);

  document.getElementById("tamano").addEventListener("change", function () {
    var precio = document.getElementById("precio");
    if (!precio.value && !pedidoIdEditando) {
      precio.value = Data.ultimoPrecio(document.getElementById("tamano").value);
    }
  });

  form.addEventListener("submit", function (e2) {
    e2.preventDefault();

    var nombre = document.getElementById("nombre").value.trim();
    var telefono = document.getElementById("telefono").value.trim();
    var direccion = document.getElementById("direccion").value.trim();
    var cantidad = parseInt(document.getElementById("cantidad").value, 10) || 1;
    var tamano = document.getElementById("tamano").value;
    var precio = parseFloat(document.getElementById("precio").value) || 0;
    var fechaEntrega = document.getElementById("fecha-entrega").value || Data.hoy();
    var notas = document.getElementById("notas").value.trim();

    if (pedidoIdEditando) {
      var aEditar = null;
      for (var e3 = 0; e3 < pedidos.length; e3++) {
        if (pedidos[e3].id === pedidoIdEditando) { aEditar = pedidos[e3]; break; }
      }
      if (aEditar) {
        var clienteEdit = Data.buscarClientePorNombre(nombre);
        aEditar.clienteId = clienteEdit ? clienteEdit.id : aEditar.clienteId;
        aEditar.nombre = nombre;
        aEditar.telefono = telefono;
        aEditar.direccion = direccion;
        aEditar.cantidad = cantidad;
        aEditar.tamano = tamano;
        aEditar.precio = precio;
        aEditar.fechaEntrega = fechaEntrega;
        aEditar.notas = notas;
        Data.savePedidos(pedidos);
      }
      pedidoIdEditando = null;
      btnEnviar.textContent = "Registrar pedido";
      form.reset();
      valoresPorDefecto();
      render();
      return;
    }

    var stock = Data.stockDisponible(tamano);

    function registrar() {
      var cliente = Data.buscarClientePorNombre(nombre);
      var clienteId = cliente ? cliente.id : null;

      var pedido = {
        id: Data.genId(),
        clienteId: clienteId,
        nombre: nombre,
        telefono: telefono,
        direccion: direccion,
        cantidad: cantidad,
        tamano: tamano,
        precio: precio,
        fechaEntrega: fechaEntrega,
        notas: notas,
        repartidorId: null,
        estado: "pendiente",
        creado: Data.hoy()
      };

      pedidos.unshift(pedido);
      Data.savePedidos(pedidos);

      if (!cliente) {
        var clientes = Data.getClientes();
        clientes.unshift({
          id: pedido.id,
          nombre: nombre,
          telefono: telefono,
          direccion: direccion,
          cedula: "",
          notas: notas,
          creado: Data.hoy()
        });
        Data.saveClientes(clientes);
        refrescarDatalist();
      }

      form.reset();
      valoresPorDefecto();
      render();
    }

    if (stock < cantidad) {
      UI.confirmar(
        "El stock disponible de " + Data.TAMANOS[tamano] +
        " es " + stock + " y el pedido pide " + cantidad +
        ". ¿Registrar el pedido de todos modos?",
        registrar
      );
      return;
    }

    registrar();
  });

  document.getElementById("btn-limpiar").addEventListener("click", function () {
    pedidoIdEditando = null;
    btnEnviar.textContent = "Registrar pedido";
    form.reset();
    valoresPorDefecto();
  });

  buscar.addEventListener("input", function (e4) {
    terminoBusqueda = e4.target.value.toLowerCase();
    render();
  });

  document.querySelectorAll(".chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      document.querySelectorAll(".chip").forEach(function (c) {
        c.classList.remove("active");
      });
      chip.classList.add("active");
      filtroEstado = chip.dataset.estado;
      render();
    });
  });

  function pedidoVisible(p) {
    if (filtroEstado !== "todos" && p.estado !== filtroEstado) return false;
    if (terminoBusqueda) {
      var texto = (p.nombre + " " + p.telefono + " " + p.direccion).toLowerCase();
      if (texto.indexOf(terminoBusqueda) === -1) return false;
    }
    return true;
  }

  function detalleTexto(p) {
    var repartidor = p.repartidorId ? " | Repartidor: " + Data.nombreRepartidor(p.repartidorId) : "";
    var fecha = p.fechaEntrega ? " | Entrega: " + p.fechaEntrega : "";
    var notas = p.notas ? " | " + p.notas : "";
    return p.cantidad + " x " + (Data.TAMANOS[p.tamano] || p.tamano) +
      " | " + p.direccion + repartidor + fecha + notas;
  }

  function render() {
    var visibles = pedidos.filter(pedidoVisible);
    lista.innerHTML = "";

    if (visibles.length === 0) {
      var vacio = document.createElement("p");
      vacio.className = "vacio";
      vacio.textContent = "No hay pedidos que mostrar.";
      lista.appendChild(vacio);
      return;
    }

    visibles.forEach(function (p) {
      var articulo = document.createElement("article");
      articulo.className = "pedido estado-" + p.estado;

      var info = document.createElement("div");
      info.className = "pedido-info";
      var total = p.precio > 0
        ? '<span style="color:#2b2b2b;font-weight:600;"> | ' + Data.formatoMoneda(p.cantidad * p.precio) + "</span>"
        : "";
      info.innerHTML = '<h3 class="pedido-nombre">' + Data.escapar(p.nombre) + total + "</h3>" +
        '<p class="pedido-detalle">' + Data.escapar(detalleTexto(p)) + "</p>";
      articulo.appendChild(info);

      var acciones = document.createElement("div");
      acciones.className = "pedido-actions";

      var badge = document.createElement("span");
      badge.className = "estado-badge " + p.estado;
      badge.textContent = Data.ETIQUETAS_ESTADO[p.estado];
      acciones.appendChild(badge);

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
        btnEntregado.textContent = "Entregado";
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

      var select = document.createElement("select");
      select.className = "estado-select";
      Object.keys(Data.ETIQUETAS_ESTADO).forEach(function (estado) {
        var opt = document.createElement("option");
        opt.value = estado;
        opt.textContent = Data.ETIQUETAS_ESTADO[estado];
        if (estado === p.estado) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener("change", function () {
        var res = Data.cambiarEstado(p, select.value);
        Data.savePedidos(pedidos);
        if (res && res.salida < res.cantidad) {
          UI.alerta("Stock insuficiente: solo se registraron " + res.salida +
            " de " + res.cantidad + " bombonas.");
        }
        render();
      });
      acciones.appendChild(select);

      var btnEditar = document.createElement("button");
      btnEditar.className = "btn btn-secondary btn-small";
      btnEditar.textContent = "Editar";
      btnEditar.addEventListener("click", function () {
        pedidoIdEditando = p.id;
        document.getElementById("nombre").value = p.nombre;
        document.getElementById("telefono").value = p.telefono;
        document.getElementById("direccion").value = p.direccion;
        document.getElementById("cantidad").value = p.cantidad;
        document.getElementById("tamano").value = p.tamano;
        document.getElementById("precio").value = p.precio;
        document.getElementById("fecha-entrega").value = p.fechaEntrega;
        document.getElementById("notas").value = p.notas;
        btnEnviar.textContent = "Actualizar pedido";
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      acciones.appendChild(btnEditar);

      var btnBorrar = document.createElement("button");
      btnBorrar.className = "btn btn-danger btn-small";
      btnBorrar.textContent = "Eliminar";
      btnBorrar.addEventListener("click", function () {
        UI.confirmar("¿Eliminar el pedido de " + p.nombre + "?", function () {
          pedidos = pedidos.filter(function (x) { return x.id !== p.id; });
          Data.savePedidos(pedidos);
          render();
        });
      });
      acciones.appendChild(btnBorrar);

      articulo.appendChild(acciones);
      lista.appendChild(articulo);
    });
  }

  refrescarDatalist();
  prellenarBorrador();
  if (!document.getElementById("fecha-entrega").value) {
    document.getElementById("fecha-entrega").value = Data.hoy();
  }
  render();
})();