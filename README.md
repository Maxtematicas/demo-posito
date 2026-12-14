<p align="center">
  <img src="public/posito-logo.svg" alt="Posito Logo" width="240" />
</p>

<h3 align="center">Divide y paga la cuenta desde tu celular en segundos, sin bajar apps.</h3>

<p align="center">
  <a href="https://tu-landing-aqui.com" target="_blank">
    <img src="https://img.shields.io/badge/🌐_Landing_Page-Próximamente-0F172A?style=for-the-badge" alt="Landing Page" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Mobile--First-Web%20App-111827?style=flat-square" alt="Mobile-First" />
  <img src="https://img.shields.io/badge/Pagos-API%20de%20Pey%20%2F%20CoDi-2563EB?style=flat-square" alt="API de Pey" />
</p>

---

## El Problema

Cuando un grupo sale a comer o tomar algo, el cierre de la cuenta suele convertirse en fricción: el mesero tiene que pasar terminal por terminal, hacer cuentas manuales para dividir consumos o esperar transferencias que nadie puede confirmar al instante. Para el negocio esto significa mesas ocupadas más tiempo y errores en caja; para los comensales, una espera innecesaria.

## La Solución

**Posito** es una aplicación web *mobile-first* que permite a un establecimiento generar un QR por mesa y a los comensales ver su consumo, pagar su parte desde el celular mediante la **API de Pey** y reflejar el avance de pago en tiempo real hasta que la cuenta queda saldada.

---

## Landing Page y Demo

Conoce la propuesta completa de **Posito**, sus beneficios para establecimientos y el flujo de cobro en nuestra landing page:

* **Landing Page:** [https://tu-landing-aqui.com](https://tu-landing-aqui.com) *(próximamente en servidor público)*
* **Demo de la Web App:** [https://tu-demo-aqui.com](https://tu-demo-aqui.com) *(opcional si despliegan el servidor Node.js)*

## Capturas de Pantalla

<p align="center">
  <table>
    <tr>
      <td align="center">
        <img src="data/screenshots/1-mesas.png" width="210" alt="Vista de mesas" /><br />
        <sub><b>1. Gestión de mesas</b><br />(vista <code>mesas.html</code>)</sub>
      </td>
      <td align="center">
        <img src="data/screenshots/3-qr.png" width="210" alt="Código QR de la mesa" /><br />
        <sub><b>2. QR para comensales</b><br />(vista <code>qr.html</code>)</sub>
      </td>
      <td align="center">
        <img src="data/screenshots/4-pagar.jpeg" width="210" alt="Pantalla de pago móvil" /><br />
        <sub><b>3. Pago desde el celular</b><br />(vista <code>pagar.html</code>)</sub>
      </td>
      <td align="center">
        <img src="data/screenshots/6-panel-vivo.png" width="210" alt="Panel en tiempo real" /><br />
        <sub><b>4. Progreso en vivo</b><br />(vista <code>panel.html</code>)</sub>
      </td>
    </tr>
  </table>
</p>

<!-- OPCIONAL: Si quieres destacar el cierre exitoso, agrega una segunda fila o un GIF corto aquí -->
<p align="center">
  <img src="data/screenshots/10-saldada.jpg" width="220" alt="Cuenta saldada" />
  <br />
  <sub><b>5. Cuenta liquidada</b> (vista <code>saldada.html</code>)</sub>
</p>

---

## ¿Cómo Funciona?

1. **Apertura y consumo de mesa:** El personal selecciona una mesa (`mesas.html`) y agrega productos del menú (`data/menu.json`) en `mesa.html`.
2. **Generación de QR:** La app muestra un código QR único para esa mesa (`qr.html`) que los clientes escanean directamente con la cámara de su celular.
3. **Pago móvil con API de Pey:** Cada comensal entra a `pagar.html`, revisa el detalle y realiza su pago a través de la integración en `src/pey.js`.
4. **Confirmación automática vía Webhook:** Al completarse el pago, Pey notifica al servidor mediante `src/routes/webhook.js`.
5. **Actualización en tiempo real:** Tanto la pantalla del cliente (`gracias.html` / `_gracias_vivo.html`) como el tablero de la mesa (`panel.html` / `_panel_vivo.html`) se actualizan automáticamente hasta marcar la cuenta como liquidada (`saldada.html`).

---

## Arquitectura y Stack Tecnológico

* **Backend:** Node.js (`server.js`) con enrutamiento modular para vistas (`src/routes/vistas.js`) y recepción de eventos (`src/routes/webhook.js`) *(verificar framework en `package.json`, p. ej. Express)*.
* **Frontend Mobile-First:** Vistas HTML con parciales reutilizables (`views/base.html`, `_moneda.html`, `_panel_vivo.html`, `_gracias_vivo.html`), JavaScript del lado del cliente (`public/app.js`) y hoja de estilos e identidad visual propia (`public/styles.css`, `public/marca.css`).
* **Integración de Pagos:** API de Pey (`src/pey.js`) para creación/consulta de cobros y Webhooks para conciliación instantánea.
* **Datos:** Catálogo en `data/menu.json` y capa de estado/datos en `src/data.js`.

---

## Estructura del Proyecto

```text
demo-posito-main/
├── data/
│   └── menu.json              # Catálogo de productos del establecimiento
├── public/
│   ├── app.js                 # Interactividad y actualizaciones en vivo
│   ├── marca.css              # Tokens y estilos de identidad de marca
│   ├── styles.css             # Estilos principales (enfoque mobile-first)
│   ├── posito-logo.svg        # Logotipo principal
│   └── posito-simbolo.svg     # Isotipo / símbolo
├── src/
│   ├── data.js                # Manejo de mesas, órdenes y estado de pagos
│   ├── pey.js                 # Cliente e integración con la API de Pey
│   └── routes/
│       ├── vistas.js          # Rutas de pantallas y flujo de usuario
│       └── webhook.js         # Endpoint para notificaciones de pago de Pey
├── views/
│   ├── base.html              # Plantilla base
│   ├── mesas.html             # Listado de mesas activas
│   ├── mesa.html              # Detalle de orden por mesa
│   ├── qr.html                # Pantalla de QR para compartir la cuenta
│   ├── pagar.html             # Flujo de pago desde celular
│   ├── panel.html             # Panel de seguimiento de pagos
│   ├── gracias.html           # Confirmación individual de pago
│   ├── saldada.html           # Estado final de cuenta liquidada
│   ├── _moneda.html           # Parcial de formato de moneda
│   ├── _panel_vivo.html       # Parcial de actualización en vivo del panel
│   └── _gracias_vivo.html     # Parcial de estado de pago en vivo
├── .env.example               # Plantilla de variables de entorno
├── package.json               # Dependencias y scripts
└── server.js                  # Punto de entrada del servidor
