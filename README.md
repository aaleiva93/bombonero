# bombonero 🍊

**App PWA para gestionar el día a día de un reparto de bombonas de butano**: pedidos, clientes, inventario, repartidores con ruta optimizada, facturación en euros y una vista gigante y sencilla para que cualquier cliente pida su bombona sin complicaciones.

Sin servidores, sin cuentas, sin instalación de dependencias: es una web que corre entera en el navegador y se instala en el móvil o el ordenador como una aplicación normal.

---

## Que hace

| Vista | Qué hace |
| --- | --- |
| **Pedir bombona** (`pedir-entrada.html`) | Vista única con un boton gigante "Pedir bombona". Al abrir la app desde su icono, siempre empieza aqui. Pensada para personas mayores: letra grande, botones enormes y 4 pasos (quien eres, que bombona y para cuando, cuantas, y listo). |
| **Panel de control** (`index.html`) | Resumen: stats de hoy, grafico de 7 dias, pedidos del dia y estado del inventario. |
| **Pedidos** (`pedidos.html`) | Crear, filtrar y cambiar el estado de los pedidos (pendiente / en reparto / entregado / cancelado). Al entregar descuenta el inventario automaticamente. |
| **Clientes** (`clientes.html`) | Registro de clientes con datos, resumen de bombonas pedidas y edicion. |
| **Inventario** (`inventario.html`) | Gestion de bombonas por tamano (pequena 5 kg, mediana 10 kg, grande 27 kg): disponibles, en reparto, vacias y danadas, con historial de movimientos. |
| **Rutas** (`rutas.html`) | Agrupar los pedidos del dia por repartidor y zona. |
| **Repartidores** (`repartidores.html`) | Hojas de reparto con mapa por pedido y **ruta optima** calculada al momento (algoritmo del vecino mas cercano + 2-opt, en distancia real sobre el plano). |
| **Historial** (`historial.html`) | Todos los pedidos ya hechos, con filtros de fecha y exportacion a CSV. |
| **Reportes** (`reportes.html`) | Ingresos y totales en **euros**, estadistica avanzada con 8 graficos, y **exportacion de la factura del ultimo trimestre cerrado** lista para Hacienda. |

## Como funciona

- **100% en el navegador.** No hay servidor ni API: tus datos (pedidos, clientes, inventario, movimientos) viven en el `localStorage` de cada dispositivo. Lo que registras en un telefono se queda en ese telefono.
- **PWA instalable.** Con `manifest.json` + Service Worker (`sw.js`, cache `bombonas-v18`) la app se puede instalar en Windows, Android e iOS, se abre en ventana propia sin pestanas y **sigue funcionando sin conexion** (sirve los recursos desde cache).
- **Sin milagros.** Lenguaje de toda la vida: HTML, CSS y JavaScript (ES5), solo con Leaflet para los mapas. No hay build, ni npm, ni frameworks: si se abre en un navegador, funciona.
- **Seguridad de datos.** Todo queda en el dispositivo; para compartir datos entre el movil y la tablet de la administradora, usa la exportacion CSV / o tendras instalar la app en los dos y registrarlo "a mano" (o un futuro sync).

## Como se usa (en esta app)

1. La app abre en la vista del **boton gigante**: es la puerta del cliente.
2. El cliente pulsa **Pedir bombona** y completa los 4 pasos → el pedido queda guardado como *pendiente*.
3. La administradora pulsa el pequeno enlace **"Eres la administradora? Entrar al panel"** para ir a *Pedidos* y gestionarlos todo.
4. En *Repartidores* se genera la hoja del dia con la **ruta optima** y se abre en Google Maps para navegar.

## Instalacion como PWA

Requisito: la app debe servirse por **HTTPS** (o `localhost` en desarrollo); desde `file://` no se instala.

- **Windows (Chrome/Edge):** abre la URL, clic en el icono de instalar (o Menu → Aplicaciones → Instalar) → se abre como ventana propia, sin pestanas.
- **Android (Chrome):** Menu → Añadir a pantalla de inicio / Instalar.
- **iPhone/iPad (Safari):** Compartir → Añadir a pantalla de inicio.

## Despliegue

Subir la carpeta del proyecto tal cual a un hosting estatico con HTTPS:

```bash
# con git (github pages), desde la raiz del proyecto:
git init
git add .
git commit -m "Bombonero v1"
gh repo create bombonero --public --source . --push
gh api -X POST repos/<usuario>/bombonero/pages -f "source[branch]=main" -f "source[path]=/"
```

Encima: URL final `https://<usuario>.github.io/bombonero/` (HTTPS automatico).

Tambien sirve Netlify, Vercel o Cloudflare Pages: arrastra la carpeta y listo.

En desarrollo local: `python -m http.server 8000` y abre `http://localhost:8000` (el Service Worker solo funciona en `localhost` o HTTPS). No lo abras por `file://`: la app corre, pero sin PWA.

## Estructura del proyecto

```
bombonero/
├── *.html            # las 10 vistas de la app
├── css/styles.css    # todo el estilo, sin librerias
├── js/
│   ├── data.js       # acceso a datos (localStorage) + utilidades + modales
│   ├── nav.js        # barra inferior, version, registro del Service Worker
│   └── *.js          # logica por vista (pedir, pedidos, rutas, reportes...)
├── lib/leaflet/      # unica dependencia: mapas
├── manifest.json     # config PWA (nombre, iconos, accesos rapidos, start_url)
├── sw.js             # Service Worker: caché "bombonas-v18"
└── icon-*.png / icono.svg   # logo de la bombona
```

## Version

Para actualizar la app a un dispositivo ya instalado, cambia el numero de version en `sw.js` (clave `bombonas-vXX`) y en `js/nav.js` (`VERSION_APP`); al recargar, el Service Worker limpia el cache viejo.

Hecho con buen rollo y bastante cafe. ☕