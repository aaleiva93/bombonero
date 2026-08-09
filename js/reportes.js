(function () {
  "use strict";

  function mesActual() {
    var d = new Date();
    return d.toISOString().slice(0, 7);
  }

  function renderStats() {
    var pedidos = Data.getPedidos();
    var entregados = pedidos.filter(function (p) { return p.estado === "entregado"; });
    var ingresos = entregados.reduce(function (acc, p) { return acc + Data.totalPedido(p); }, 0);

    var delMes = pedidos.filter(function (p) {
      return p.creado.slice(0, 7) === mesActual() && p.estado !== "cancelado";
    });
    var ingresosMes = delMes
      .filter(function (p) { return p.estado === "entregado"; })
      .reduce(function (acc, p) { return acc + Data.totalPedido(p); }, 0);
    var bombonasMes = delMes.reduce(function (acc, p) { return acc + p.cantidad; }, 0);

    var hoy = Data.hoy();
    var entregadosHoy = pedidos.filter(function (p) {
      return p.estado === "entregado" &&
        ((p.entregadoEn && p.entregadoEn === hoy) || p.creado === hoy);
    });
    var ingresosHoy = entregadosHoy.reduce(function (acc, p) { return acc + Data.totalPedido(p); }, 0);

    var stats = [
      { numero: Data.formatoMoneda(ingresos), etiqueta: "Ingresos totales", clase: "verde" },
      { numero: Data.formatoMoneda(ingresosMes), etiqueta: "Ingresos este mes", clase: "verde" },
      { numero: Data.formatoMoneda(ingresosHoy), etiqueta: "Ingresos hoy", clase: "" },
      { numero: entregados.length, etiqueta: "Entregas totales", clase: "azul" },
      { numero: bombonasMes, etiqueta: "Bombonas este mes", clase: "" }
    ];

    var contenedor = document.getElementById("stats-reportes");
    contenedor.innerHTML = "";
    stats.forEach(function (s) {
      var div = document.createElement("div");
      div.className = "stat-card " + s.clase;
      div.innerHTML = '<div class="numero">' + s.numero + "</div>" +
        '<div class="etiqueta">' + s.etiqueta + "</div>";
      contenedor.appendChild(div);
    });
  }

  function renderResumenTabla() {
    var pedidos = Data.getPedidos();
    var clientes = Data.getClientes();
    var inventario = Data.getInventario();

    var porEstado = Object.keys(Data.ETIQUETAS_ESTADO).map(function (estado) {
      var lista = pedidos.filter(function (p) { return p.estado === estado; });
      var bombonas = lista.reduce(function (acc, p) { return acc + p.cantidad; }, 0);
      return { etiqueta: Data.ETIQUETAS_ESTADO[estado], cantidad: lista.length, bombonas: bombonas };
    });

    var totalStock = Object.keys(Data.TAMANOS).reduce(function (acc, tam) {
      return acc + inventario[tam].disponibles;
    }, 0);

    var filas = [
      { k: "Clientes registrados", v: clientes.length },
      { k: "Pedidos totales", v: pedidos.length },
      { k: "Bombonas disponibles (stock)", v: totalStock }
    ];
    porEstado.forEach(function (e) {
      filas.push({ k: "Pedidos " + e.etiqueta.toLowerCase(), v: e.cantidad + " (" + e.bombonas + " bombonas)" });
    });

    var tbody = document.getElementById("resumen-tabla");
    tbody.innerHTML = "";
    filas.forEach(function (f) {
      var fila = document.createElement("tr");
      fila.innerHTML = "<td>" + f.k + "</td><td><b>" + f.v + "</b></td>";
      tbody.appendChild(fila);
    });
  }

  document.getElementById("exportar-pedidos").addEventListener("click", function () {
    var filas = [[
      "Fecha", "Cliente", "Teléfono", "Dirección", "Cantidad", "Tamaño",
      "Precio (€)", "Total (€)", "Fecha entrega", "Repartidor", "Estado", "Notas"
    ]];
    Data.getPedidos().forEach(function (p) {
      filas.push([
        p.creado, p.nombre, p.telefono, p.direccion, p.cantidad,
        Data.TAMANOS[p.tamano], p.precio, Data.totalPedido(p).toFixed(2),
        p.fechaEntrega, Data.nombreRepartidor(p.repartidorId),
        Data.ETIQUETAS_ESTADO[p.estado], p.notas
      ]);
    });
    Data.exportarCSV("pedidos_bombonas.csv", filas);
  });

  document.getElementById("exportar-clientes").addEventListener("click", function () {
    var filas = [["Nombre", "Teléfono", "Cédula/RIF", "Dirección", "Notas", "Registrado"]];
    Data.getClientes().forEach(function (c) {
      filas.push([c.nombre, c.telefono, c.cedula, c.direccion, c.notas, c.creado]);
    });
    Data.exportarCSV("clientes_bombonas.csv", filas);
  });

  function trimestreAnterior() {
    var d = new Date();
    d.setMonth(d.getMonth() - 3);
    var ano = d.getFullYear();
    var mesInicio = Math.floor(d.getMonth() / 3) * 3;
    var inicio = new Date(ano, mesInicio, 1);
    var fin = new Date(ano, mesInicio + 3, 0);
    return { desde: Data.fechaLocal(inicio), hasta: Data.fechaLocal(fin) };
  }

  function fechaLegible(f) {
    var partes = String(f).split("-");
    if (partes.length !== 3) return String(f || "");
    return partes[2] + "/" + partes[1] + "/" + partes[0];
  }

  function pedidosDelPeriodo(desde, hasta) {
    return Data.getPedidos().filter(function (p) {
      if (p.estado !== "entregado") return false;
      var fecha = p.entregadoEn || p.creado;
      return fecha >= desde && fecha <= hasta && p.precio > 0;
    }).sort(function (a, b) {
      var fa = a.entregadoEn || a.creado;
      var fb = b.entregadoEn || b.creado;
      if (fa !== fb) return fa < fb ? -1 : 1;
      return b.id - a.id;
    });
  }

  function facturaHaciendaHTML(desde, hasta, pedidos) {
    var total = 0;
    var filas = "";
    pedidos.forEach(function (p, i) {
      var monto = Data.totalPedido(p);
      total += monto;
      filas += "<tr><td class='der'>" + (i + 1) + "</td>" +
        "<td>" + fechaLegible(p.entregadoEn || p.creado) + "</td>" +
        "<td>" + Data.escapar(p.nombre) + "</td>" +
        "<td>" + Data.escapar(p.cedula || p.rif || "") + "</td>" +
        "<td>" + p.cantidad + " x " + Data.escapar(Data.TAMANOS[p.tamano] || p.tamano) + "</td>" +
        "<td class='der'>" + Data.formatoMoneda(monto) + "</td></tr>";
    });

    return '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8" />' +
      "<title>Factura " + fechaLegible(desde) + " - " + fechaLegible(hasta) + "</title>" +
      "<style>" +
      "body{font-family:Arial,Helvetica,sans-serif;color:#1c1c1c;margin:32px auto;max-width:760px;padding:0 16px;}" +
      "h1{margin:0;font-size:22px;color:#333;}" +
      ".emision{color:#666;font-size:12px;margin-top:4px;}" +
      ".bloque{margin-top:18px;}" +
      ".marco{border:1px solid #ddd;border-radius:8px;padding:12px 16px;font-size:13px;}" +
      "table{width:100%;border-collapse:collapse;font-size:13px;margin-top:12px;}" +
      "th,td{border:1px solid #d9d9d9;padding:7px 9px;text-align:left;}" +
      "th{background:#f5f1ec;font-weight:700;}" +
      "td.der,th.der{text-align:right;}" +
      ".totales{margin-top:14px;margin-left:auto;width:260px;text-align:right;font-size:14px;}" +
      ".totales div{display:flex;justify-content:space-between;padding:4px 0;}" +
      ".totales .gran{font-weight:700;font-size:16px;border-top:2px solid #444;margin-top:4px;padding-top:8px;}" +
      ".nota{color:#777;font-size:11px;margin-top:24px;line-height:1.5;}" +
      ".acciones{text-align:right;margin:18px 0;}" +
      "@media print{.acciones{display:none;}}</style></head><body>" +
      '<div class="acciones"><button onclick="window.print()" style="padding:9px 16px;font-size:13px;">Imprimir / Guardar PDF</button></div>' +
      "<h1>Reporto de Bombonas</h1>" +
      '<p class="emision">Factura del último trimestre · del ' + fechaLegible(desde) +
      " al " + fechaLegible(hasta) + " · emitida el " + fechaLegible(Data.hoy()) +
      " · Importes en euros</p>" +
      '<div class="tabla-wrapper"><table><thead><tr>' +
      "<th class='der'>Nº</th><th>Fecha</th><th>Cliente</th><th>Cédula/RIF</th><th>Concepto</th><th class='der'>Total</th>" +
      "</tr></thead><tbody>" + filas + "</tbody></table></div>" +
      '<div class="totales"><div><span>Base imponible</span><span>' + Data.formatoMoneda(total) + "</span></div>" +
      '<div><span>IVA</span><span>' + Data.formatoMoneda(0) + "</span></div>" +
      '<div class="gran"><span>Total</span><span>' + Data.formatoMoneda(total) + "</span></div></div>" +
      '<p class="nota">Documento generado por Reporto de Bombonas a partir de los pedidos entregados en el periodo. ' +
      "La aplicación no desglosa IVA: ajusta el detalle fiscal según tu régimen (los importes son los registrados como ventas).</p>" +
      "</body></html>";
  }

  document.getElementById("exportar-trimestre").addEventListener("click", function () {
    var periodo = trimestreAnterior();
    var pedidos = pedidosDelPeriodo(periodo.desde, periodo.hasta);

    if (pedidos.length === 0) {
      UI.alerta("No hay entregas en el último trimestre (" +
        fechaLegible(periodo.desde) + " al " + fechaLegible(periodo.hasta) + ").");
      return;
    }

    var html = facturaHaciendaHTML(periodo.desde, periodo.hasta, pedidos);
    var ventana = null;
    try {
      ventana = window.open("", "_blank");
    } catch (e) {
      ventana = null;
    }
    if (ventana && ventana.document) {
      ventana.document.open();
      ventana.document.write(html);
      ventana.document.close();
      return;
    }

    var blob = new Blob([html], { type: "text/html;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "factura_bombonas_" + periodo.desde + "_a_" + periodo.hasta + ".html";
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
  });

  document.getElementById("imprimir").addEventListener("click", function () {
    window.print();
  });

  document.getElementById("exportar-movimientos").addEventListener("click", function () {
    var filas = [["Fecha", "Tipo", "Tamaño", "Cantidad", "Nota"]];
    Data.getMovimientos().forEach(function (m) {
      filas.push([
        m.fecha, m.tipo, Data.TAMANOS[m.tamano], m.cantidad, m.nota || ""
      ]);
    });
    Data.exportarCSV("movimientos_inventario_bombonas.csv", filas);
  });

  var CLAVES_RESPALDO = [
    "bombonas_pedidos",
    "bombonas_clientes",
    "bombonas_inventario",
    "bombonas_repartidores",
    "bombonas_movimientos"
  ];

  document.getElementById("exportar-respaldo").addEventListener("click", function () {
    var respaldo = { _exportado: Data.hoy() };
    CLAVES_RESPALDO.forEach(function (clave) {
      respaldo[clave] = localStorage.getItem(clave) ?
        JSON.parse(localStorage.getItem(clave)) : null;
    });
    var texto = JSON.stringify(respaldo, null, 2);
    var blob = new Blob([texto], { type: "application/json;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "respaldo_bombonas_" + Data.hoy() + ".json";
    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    URL.revokeObjectURL(url);
  });

  document.getElementById("btn-importar-respaldo").addEventListener("click", function () {
    document.getElementById("archivo-respaldo").click();
  });

  document.getElementById("archivo-respaldo").addEventListener("change", function (e) {
    var archivo = e.target.files[0];
    if (!archivo) return;
    var lector = new FileReader();
    lector.onload = function () {
      try {
        var data = JSON.parse(lector.result);
        var claves = CLAVES_RESPALDO.filter(function (clave) {
          return Object.prototype.hasOwnProperty.call(data, clave);
        });
        if (claves.length === 0) {
          UI.alerta("El archivo no contiene datos válidos de la aplicación.");
          return;
        }
        claves.forEach(function (clave) {
          localStorage.setItem(clave, JSON.stringify(data[clave]));
        });
        UI.confirmar("Respaldo restaurado correctamente. La página se recargará.", function () {
          location.reload();
        });
      } catch (err) {
        UI.alerta("No se pudo leer el archivo: el contenido no es un JSON válido.");
      }
    };
    lector.readAsText(archivo);
    e.target.value = "";
  });

  function fechaDeVenta(p) {
    return p.entregadoEn || p.creado || "";
  }

  function clavesDe(objeto) {
    var claves = [];
    for (var k in objeto) {
      if (Object.prototype.hasOwnProperty.call(objeto, k)) claves.push(k);
    }
    return claves;
  }

  function ultimosMeses(n) {
    var meses = [];
    var ahora = new Date();
    for (var i = n - 1; i >= 0; i--) {
      var d = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
      var clave = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2);
      var nomMes = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
      meses.push({ clave: clave, etiqueta: nomMes[d.getMonth()] + " " + String(d.getFullYear()).slice(2) });
    }
    return meses;
  }

  function agregarGrafico(contenedor, titulo, datos, formato) {
    var max = 1;
    datos.forEach(function (d) { if (d.valor > max) max = d.valor; });

    var tarjeta = document.createElement("div");
    tarjeta.className = "chart-card";

    var h = document.createElement("h3");
    h.textContent = titulo;
    tarjeta.appendChild(h);

    var caja = document.createElement("div");
    caja.className = "chart";

    datos.forEach(function (d) {
      var col = document.createElement("div");
      col.className = "bar-col";
      col.title = d.etiqueta + ": " + (formato ? formato(d.valor) : d.valor);

      var val = document.createElement("div");
      val.className = "bar-val";
      val.textContent = formato ? formato(d.valor) : d.valor;
      col.appendChild(val);

      var barra = document.createElement("div");
      barra.className = "bar";
      barra.style.height = Math.max(4, Math.round((d.valor / max) * 130)) + "px";
      if (d.color) barra.style.background = d.color;
      col.appendChild(barra);

      var label = document.createElement("div");
      label.className = "bar-label";
      label.textContent = d.etiqueta;
      col.appendChild(label);

      caja.appendChild(col);
    });

    tarjeta.appendChild(caja);
    contenedor.appendChild(tarjeta);
  }

  function ingresosPorMes(entregados) {
    var porMes = {};
    entregados.forEach(function (p) {
      var f = p.entregadoEn || p.creado || "";
      var clave = String(f).slice(0, 7);
      if (clave.length === 7) {
        porMes[clave] = (porMes[clave] || 0) + Data.totalPedido(p);
      }
    });
    return porMes;
  }

  function renderEstadisticaAvanzada() {
    var pedidos = Data.getPedidos();
    var clientes = Data.getClientes();
    var repartidores = Data.getRepartidores();
    var entregados = pedidos.filter(function (p) { return p.estado === "entregado"; });

    var resumen = document.getElementById("estadistica-resumen");
    var graficos = document.getElementById("estadistica-graficos");
    resumen.innerHTML = "";
    graficos.innerHTML = "";

    var ingresos = entregados.reduce(function (acc, p) { return acc + Data.totalPedido(p); }, 0);
    var bombonas = entregados.reduce(function (acc, p) { return acc + p.cantidad; }, 0);
    var clientesActivos = {};
    entregados.forEach(function (p) { clientesActivos[p.clienteId] = true; });

    [
      { numero: pedidos.length, etiqueta: "Pedidos totales", clase: "" },
      { numero: entregados.length, etiqueta: "Entregados", clase: "verde" },
      { numero: bombonas, etiqueta: "Bombonas entregadas", clase: "" },
      { numero: Data.formatoMoneda(ingresos), etiqueta: "Ingresos (€)", clase: "azul" },
      { numero: clavesDe(clientesActivos).length, etiqueta: "Clientes con entregas", clase: "verde" },
      { numero: repartidores.length, etiqueta: "Repartidores", clase: "" }
    ].forEach(function (s) {
      var div = document.createElement("div");
      div.className = "stat-card " + s.clase;
      div.innerHTML = '<div class="numero">' + s.numero + '</div><div class="etiqueta">' + s.etiqueta + "</div>";
      resumen.appendChild(div);
    });

    var meses = ingresosPorMes(entregados);
    var mesesDatos = ultimosMeses(12).map(function (m) {
      return { etiqueta: m.etiqueta, valor: meses[m.clave] || 0 };
    });
    agregarGrafico(graficos, "Ingresos por mes (últimos 12)", mesesDatos, function (v) {
      return v >= 1000 ? (v / 1000).toFixed(1) + "k" : Math.round(v);
    });

    var dias = [];
    for (var i = 13; i >= 0; i--) {
      var d = new Date();
      d.setDate(d.getDate() - i);
      var clave = Data.fechaLocal(d);
      var conteo = pedidos.filter(function (p) {
        return p.creado === clave && p.estado !== "cancelado";
      }).length;
      dias.push({ etiqueta: d.getDate(), valor: conteo });
    }
    agregarGrafico(graficos, "Pedidos por día (últimos 14)", dias, null);

    var porTamano = {};
    entregados.forEach(function (p) {
      var t = p.tamano;
      porTamano[t] = (porTamano[t] || 0) + p.cantidad;
    });
    agregarGrafico(graficos, "Bombonas entregadas por tamaño", clavesDe(porTamano).map(function (t) {
      return { etiqueta: (Data.TAMANOS[t] || t).split(" (")[0], valor: porTamano[t] };
    }), null);

    var porEstado = clavesDe(Data.ETIQUETAS_ESTADO).map(function (e) {
      return {
        etiqueta: (Data.ETIQUETAS_ESTADO[e] || e).slice(0, 8),
        valor: pedidos.filter(function (p) { return p.estado === e; }).length
      };
    });
    agregarGrafico(graficos, "Pedidos por estado", porEstado, null);

    var porCliente = {};
    entregados.forEach(function (p) {
      porCliente[p.clienteId] = (porCliente[p.clienteId] || 0) + Data.totalPedido(p);
    });
    var topClientes = clavesDe(porCliente).sort(function (a, b) {
      return porCliente[b] - porCliente[a];
    }).slice(0, 8).map(function (id) {
      var cliente = null;
      for (var x = 0; x < clientes.length; x++) {
        if (clientes[x].id === id) { cliente = clientes[x]; break; }
      }
      return {
        etiqueta: (cliente ? cliente.nombre : "Cliente ?").slice(0, 12),
        valor: Math.round(porCliente[id])
      };
    });
    agregarGrafico(graficos, "Top clientes por ingresos (€)", topClientes, null);

    var porRepartidor = {};
    entregados.forEach(function (p) {
      porRepartidor[p.repartidorId || "sin"] = (porRepartidor[p.repartidorId || "sin"] || 0) + 1;
    });
    var repDatos = clavesDe(porRepartidor).map(function (id) {
      var nombre = id === "sin" ? "Sin asignar" : Data.nombreRepartidor(parseInt(id, 10));
      return { etiqueta: (nombre || "?").slice(0, 10), valor: porRepartidor[id] };
    });
    agregarGrafico(graficos, "Entregas por repartidor", repDatos, null);

    var porDia = [0, 0, 0, 0, 0, 0, 0];
    entregados.forEach(function (p) {
      var d = new Date(p.creado);
      if (!isNaN(d.getTime())) porDia[d.getDay()] += 1;
    });
    var nomDias = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
    agregarGrafico(graficos, "Entregas por día de la semana", porDia.map(function (v, i) {
      return { etiqueta: nomDias[i], valor: v };
    }), null);

    var ingresosPorRep = {};
    entregados.forEach(function (p) {
      var id = p.repartidorId || "sin";
      ingresosPorRep[id] = (ingresosPorRep[id] || 0) + Data.totalPedido(p);
    });
    var repIngresos = clavesDe(ingresosPorRep).sort(function (a, b) {
      return ingresosPorRep[b] - ingresosPorRep[a];
    }).map(function (id) {
      var nombre = id === "sin" ? "Sin asignar" : Data.nombreRepartidor(parseInt(id, 10));
      return { etiqueta: (nombre || "?").slice(0, 10), valor: Math.round(ingresosPorRep[id]) };
    });
    agregarGrafico(graficos, "Ingresos por repartidor (€)", repIngresos, null);
  }

    document.getElementById("btn-stats-avanzadas").addEventListener("click", function () {
      var vista = document.getElementById("vista-estadistica");
      vista.style.display = "";
      renderEstadisticaAvanzada();
      vista.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    document.getElementById("btn-cerrar-estadistica").addEventListener("click", function () {
      document.getElementById("vista-estadistica").style.display = "none";
    });

  renderStats();
  renderResumenTabla();
})();
