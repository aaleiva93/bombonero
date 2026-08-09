window.Data = (function () {
  "use strict";

  var KEYS = {
    pedidos: "bombonas_pedidos",
    clientes: "bombonas_clientes",
    inventario: "bombonas_inventario",
    repartidores: "bombonas_repartidores",
    movimientos: "bombonas_movimientos",
    borrador: "bombonas_borrador"
  };

  var TAMANOS = {
    pequena: "Pequeña (5 kg)",
    mediana: "Mediana (10 kg)",
    grande: "Grande (27 kg)"
  };

  var ETIQUETAS_ESTADO = {
    pendiente: "Pendiente",
    en_reparto: "En reparto",
    entregado: "Entregado",
    cancelado: "Cancelado"
  };

  var COLORES_ESTADO = {
    pendiente: "#a05a00",
    en_reparto: "#2980b9",
    entregado: "#2e8b57",
    cancelado: "#c0392b"
  };

  var contadorId = 0;

  function leer(clave, defecto) {
    try {
      var data = localStorage.getItem(clave);
      return data ? JSON.parse(data) : defecto;
    } catch (e) {
      return defecto;
    }
  }

  function escribir(clave, valor) {
    localStorage.setItem(clave, JSON.stringify(valor));
  }

  function escapar(texto) {
    var div = document.createElement("div");
    div.textContent = texto || "";
    return div.innerHTML;
  }

  function formatoMoneda(n) {
    return "€ " + Number(n || 0).toFixed(2);
  }

  var inventarioInicial = {
    pequena: { disponibles: 0, enReparto: 0, vacias: 0, danadas: 0 },
    mediana: { disponibles: 0, enReparto: 0, vacias: 0, danadas: 0 },
    grande: { disponibles: 0, enReparto: 0, vacias: 0, danadas: 0 }
  };

  function fechaLocal(f) {
    var d = f instanceof Date ? f : new Date(f);
    var mes = ("0" + (d.getMonth() + 1)).slice(-2);
    var dia = ("0" + d.getDate()).slice(-2);
    return d.getFullYear() + "-" + mes + "-" + dia;
  }

  function stockDisponible(tam) {
    var inv = Data.getInventario();
    return (inv[tam] && inv[tam].disponibles) || 0;
  }

  function registrarMovimiento(m) {
    var movs = Data.getMovimientos();
    movs.unshift({
      id: m.id || Data.genId(),
      fecha: m.fecha || Data.hoy(),
      tipo: m.tipo,
      tamano: m.tamano,
      cantidad: m.cantidad,
      nota: m.nota || ""
    });
    Data.saveMovimientos(movs);
  }

  function cambiarEstado(pedido, nuevoEstado) {
    if (!pedido || pedido.estado === nuevoEstado) return null;

    var inv = Data.getInventario();
    var tam = pedido.tamano;

    if (nuevoEstado === "entregado" && pedido.estado !== "entregado") {
      var salida = Math.min(pedido.cantidad, stockDisponible(tam));
      inv[tam].disponibles -= salida;
      Data.saveInventario(inv);
      pedido.entregadoEn = Data.hoy();
      pedido.entregadoCantidad = salida;
      registrarMovimiento({
        tipo: "Salida",
        tamano: tam,
        cantidad: salida,
        nota: "Entrega: " + pedido.nombre
      });
      pedido.estado = nuevoEstado;
      return { salida: salida, cantidad: pedido.cantidad };
    }

    if (pedido.estado === "entregado" && nuevoEstado !== "entregado") {
      var reponer = pedido.entregadoCantidad != null ? pedido.entregadoCantidad : pedido.cantidad;
      inv[tam].disponibles += reponer;
      Data.saveInventario(inv);
      pedido.entregadoCantidad = 0;
      pedido.entregadoEn = null;
      registrarMovimiento({
        tipo: "Ajuste",
        tamano: tam,
        cantidad: reponer,
        nota: "Reversión entrega: " + pedido.nombre
      });
    }

    pedido.estado = nuevoEstado;
    return { salida: 0, cantidad: 0 };
  }

  function nombreRepartidor(id) {
    var repartidores = Data.getRepartidores();
    for (var i = 0; i < repartidores.length; i++) {
      if (repartidores[i].id === id) return repartidores[i].nombre;
    }
    return "Sin asignar";
  }

  function clienteDePedido(p) {
    var clientes = Data.getClientes();
    for (var i = 0; i < clientes.length; i++) {
      if (clientes[i].id === p.clienteId) return clientes[i];
    }
    return null;
  }

  return {
    TAMANOS: TAMANOS,
    ETIQUETAS_ESTADO: ETIQUETAS_ESTADO,
    COLORES_ESTADO: COLORES_ESTADO,
    genId: function () {
      contadorId += 1;
      return Date.now() + contadorId;
    },
    escapar: escapar,
    formatoMoneda: formatoMoneda,
    hoy: function () { return fechaLocal(new Date()); },
    fechaLocal: fechaLocal,
    stockDisponible: stockDisponible,
    registrarMovimiento: registrarMovimiento,
    cambiarEstado: cambiarEstado,

    getPedidos: function () { return leer(KEYS.pedidos, []); },
    savePedidos: function (p) { escribir(KEYS.pedidos, p); },

    getClientes: function () { return leer(KEYS.clientes, []); },
    saveClientes: function (c) { escribir(KEYS.clientes, c); },

    getRepartidores: function () { return leer(KEYS.repartidores, []); },
    saveRepartidores: function (r) { escribir(KEYS.repartidores, r); },

    getMovimientos: function () { return leer(KEYS.movimientos, []); },
    saveMovimientos: function (m) { escribir(KEYS.movimientos, m); },

    getInventario: function () {
      var inv = leer(KEYS.inventario, null);
      if (!inv) {
        inv = JSON.parse(JSON.stringify(inventarioInicial));
        escribir(KEYS.inventario, inv);
      }
      return inv;
    },
    saveInventario: function (inv) { escribir(KEYS.inventario, inv); },

    getBorrador: function () { return leer(KEYS.borrador, null); },
    setBorrador: function (b) { escribir(KEYS.borrador, b); },
    clearBorrador: function () { localStorage.removeItem(KEYS.borrador); },

    nombreRepartidor: nombreRepartidor,
    clienteDePedido: clienteDePedido,

    totalPedido: function (p) {
      return p.cantidad * (p.precio || 0);
    },

    buscarClientePorNombre: function (nombre) {
      var clientes = Data.getClientes();
      var limpiado = (nombre || "").trim().toLowerCase();
      for (var i = 0; i < clientes.length; i++) {
        if (clientes[i].nombre.toLowerCase() === limpiado) return clientes[i];
      }
      return null;
    },

    ultimoPrecio: function (tam) {
      var pedidos = Data.getPedidos();
      for (var i = 0; i < pedidos.length; i++) {
        if (pedidos[i].tamano === tam && pedidos[i].precio > 0) return pedidos[i].precio;
      }
      return "";
    },

    exportarCSV: function (nombreArchivo, filas) {
      var csv = filas.map(function (fila) {
        return fila.map(function (celda) {
          var texto = String(celda == null ? "" : celda);
          if (/[",;\n]/.test(texto)) {
            texto = '"' + texto.replace(/"/g, '""') + '"';
          }
          return texto;
        }).join(",");
      }).join("\r\n");

      var blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      var url = URL.createObjectURL(blob);
      var enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = nombreArchivo;
      document.body.appendChild(enlace);
      enlace.click();
      document.body.removeChild(enlace);
      URL.revokeObjectURL(url);
    }
  };
})();

window.UI = (function () {
  "use strict";

  var fondo = null;
  var cuadro = null;
  var texto = null;
  var botonAceptar = null;
  var botonCancelar = null;
  var accionConfirmar = null;
  var ultimoFoco = null;

  function crearModal() {
    if (fondo) return;

    fondo = document.createElement("div");
    fondo.className = "ui-modal-fondo";

    cuadro = document.createElement("div");
    cuadro.className = "ui-modal";

    texto = document.createElement("p");
    texto.className = "ui-modal-texto";

    var acciones = document.createElement("div");
    acciones.className = "ui-modal-acciones";

    botonCancelar = document.createElement("button");
    botonCancelar.type = "button";
    botonCancelar.className = "btn btn-secondary";
    botonCancelar.textContent = "Cancelar";

    botonAceptar = document.createElement("button");
    botonAceptar.type = "button";
    botonAceptar.className = "btn btn-primary";
    botonAceptar.textContent = "Aceptar";

    acciones.appendChild(botonCancelar);
    acciones.appendChild(botonAceptar);
    cuadro.appendChild(texto);
    cuadro.appendChild(acciones);
    fondo.appendChild(cuadro);
    document.body.appendChild(fondo);

    function cerrar() {
      fondo.style.display = "none";
      accionConfirmar = null;
      if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
      ultimoFoco = null;
    }

    botonAceptar.addEventListener("click", function () {
      var accion = accionConfirmar;
      cerrar();
      if (accion) accion();
    });

    botonCancelar.addEventListener("click", cerrar);

    fondo.addEventListener("click", function (e) {
      if (e.target === fondo) cerrar();
    });
  }

  function abrir(mensaje, alAceptar) {
    crearModal();
    texto.textContent = mensaje;
    accionConfirmar = alAceptar || null;
    botonCancelar.style.display = alAceptar ? "" : "none";
    ultimoFoco = document.activeElement;
    fondo.style.display = "flex";
    botonAceptar.focus();
  }

  return {
    alerta: function (mensaje) {
      abrir(mensaje, null);
    },
    confirmar: function (mensaje, alAceptar) {
      abrir(mensaje, alAceptar);
    }
  };
})();
