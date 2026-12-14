<p align="center">
  <img src="public/posito-logo.svg" alt="Posito Logo" width="240" />
</p>

<h3 align="center">Divide y paga la cuenta desde tu celular en segundos, sin bajar apps.</h3>

> CoDi existe desde 2019, pero en restaurantes nadie lo usa porque la experiencia está fragmentada: abrir la app, buscar CoDi, escanear, teclear el monto. **Pósito** elimina esa fricción con el **push de CoDi** y suma el **efectivo** como parte del ledger. El resultado: el mesero ve en tiempo real quién ya pagó, sin perseguir a nadie.

<p align="center">
  <a href="https://maxtematicas.github.io/demo-posito/" target="_blank">
    <img src="https://img.shields.io/badge/🌐_Landing_Page-DEMO-0F172A?style=for-the-badge" alt="Landing Page" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Mobile--First-Web%20App-111827?style=flat-square" alt="Mobile-First" />
  <img src="https://img.shields.io/badge/Pagos-API%20de%20Pey%20%2F%20CoDi-2563EB?style=flat-square" alt="API de Pey" />
</p>

---

## El Problema

Cuando un grupo sale a comer o tomar algo, el cierre de la cuenta suele convertirse en fricción:

- **Para el mesero:** pasar terminal por terminal, hacer cuentas manuales para dividir consumos o esperar transferencias que nadie puede confirmar al instante.
- **Para el negocio:** mesas ocupadas más tiempo y errores en caja.
- **Para los comensales:** una espera innecesaria y el "¿quién pagó qué?".
- **El efectivo no desaparece:** cualquier solución que lo ignore está desconectada de la realidad mexicana.
- **CoDi existe, pero no se usa en restaurantes:** la experiencia está fragmentada y el mesero no tiene visibilidad de quién ya pagó.

## La Solución

**Pósito** es una aplicación web _mobile-first_ que permite a un establecimiento generar un QR por mesa y a los comensales ver su consumo, pagar su parte desde el celular mediante la **API de Pey** y reflejar el avance de pago en tiempo real hasta que la cuenta queda saldada.

## Por qué Pósito

- **Push, no QR doble:** el comensal escanea una vez para elegir su parte, pero el pago llega por push de CoDi a su app bancaria. No tiene que escanear otro QR para pagar.
- **Efectivo integrado:** un botón marca al comensal que pagó en efectivo. La cuenta se salda igual. No ignoramos la realidad mexicana.
- **Tiempo real de verdad:** el webhook de Pey actualiza la pantalla del mesero en segundos. No es polling lento, es el evento real de Banxico.

---

## Landing Page y Demo

Conoce la propuesta completa de **Posito**, sus beneficios para establecimientos y el flujo de cobro en nuestra landing page:

- **Landing Page:** [https://maxtematicas.github.io/demo-posito](https://maxtematicas.github.io/demo-posito)
- **Demo de la Web App:** [https://demo-posito.onrender.com](https://demo-posito.onrender.com) (puede tardar ~1 min en despertar)

## Capturas de Pantalla

|                 1. Gestión de mesas                  |               2. QR para comensales               |               3. Pago desde el celular                |                    4. Progreso en vivo                    |
| :--------------------------------------------------: | :-----------------------------------------------: | :---------------------------------------------------: | :-------------------------------------------------------: |
| <img src="data/screenshots/1-mesas.png" width="200"> | <img src="data/screenshots/3-qr.png" width="200"> | <img src="data/screenshots/4-pagar.jpeg" width="200"> | <img src="data/screenshots/6-panel-vivo.png" width="200"> |

**5. Cuenta liquidada**

<img src="data/screenshots/10-saldada.jpg" width="200">

---

## ¿Cómo Funciona?

1. **Apertura y consumo de mesa:** El personal selecciona una mesa (`mesas.html`) y agrega productos del menú (`data/menu.json`) en `mesa.html`.
2. **Generación de QR:** La app muestra un código QR único para esa mesa (`qr.html`) que los clientes escanean directamente con la cámara de su celular.
3. **Pago móvil con API de Pey:** Cada comensal entra a `pagar.html`, revisa el detalle y realiza su pago a través de la integración en `src/pey.js`.
4. **Confirmación automática vía Webhook:** Al completarse el pago, Pey notifica al servidor mediante `src/routes/webhook.js`.
5. **Actualización en tiempo real:** Tanto la pantalla del cliente (`gracias.html` / `_gracias_vivo.html`) como el tablero de la mesa (`panel.html` / `_panel_vivo.html`) se actualizan automáticamente hasta marcar la cuenta como liquidada (`saldada.html`).

---

## Arquitectura y Stack Tecnológico

- **Backend:** Node.js + Express 5 (`server.js`), plantillas Nunjucks, generación de QR con `qrcode` y verificación de firma de webhooks con `standardwebhooks`, con enrutamiento modular para vistas (`src/routes/vistas.js`) y recepción de eventos (`src/routes/webhook.js`).
- **Frontend Mobile-First:** Vistas HTML con parciales reutilizables (`views/base.html`, `_moneda.html`, `_panel_vivo.html`, `_gracias_vivo.html`), JavaScript del lado del cliente (`public/app.js`) y hoja de estilos e identidad visual propia (`public/styles.css`, `public/marca.css`).
- **Integración de Pagos:** API de Pey (`src/pey.js`) para creación/consulta de cobros y Webhooks para conciliación instantánea.
- **Datos:** Catálogo en `data/menu.json` y capa de estado/datos en `src/data.js`.

---

## Estructura del Proyecto

```text
demo-posito/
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
```

---

## Instalación y Ejecución Local

### Requisitos

- Node.js 18 o superior
- Credenciales de Pey (`PEY_API_KEY` y `PEY_WEBHOOK_SECRET`), o usar el modo simulado (`PEY_MOCK=1`) sin credenciales
- [ngrok](https://ngrok.com) para exponer el servidor (webhook y QR accesible desde celulares)

### Pasos

```bash
git clone https://github.com/Maxtematicas/demo-posito.git
cd demo-posito
npm install
cp .env.example .env   # en Windows: copy .env.example .env
# edita .env con tus credenciales
npm start
```

La app queda en `http://localhost:3000`. Para desarrollo con recarga automática: `npm run dev`.

### Variables de entorno

| Variable              | Descripción                                                                                     |
| --------------------- | ----------------------------------------------------------------------------------------------- |
| `PEY_API_KEY`         | Llave de la API de Pey (`sk_...`)                                                               |
| `PEY_WEBHOOK_SECRET`  | Secreto para verificar la firma de los webhooks de Pey (`whsec_...`)                            |
| `PORT`                | Puerto del servidor (por defecto `3000`)                                                        |
| `PUBLIC_URL`          | URL pública (ngrok) que se codifica en el QR, para que los celulares lleguen al servidor        |
| `PEY_MOCK`            | `1` = no llama a Pey y habilita `POST /dev/pago/:numRef` para simular un pago                   |
| `PEY_AMOUNT_OVERRIDE` | Fuerza todos los montos a este valor (p. ej. `0.01`) para probar con pagos reales de bajo monto |
| `DEMO_RESET`          | `1` = activa el botón "Reiniciar demo"                                                          |

### Probar el webhook y el QR en local

Pey necesita una URL pública para notificar los pagos, y los celulares que escanean el QR también. Expón el servidor con un túnel:

```bash
ngrok http 3000
```

Copia la URL que te da ngrok en `PUBLIC_URL` (en `.env`) y registra `<PUBLIC_URL>/webhook` como endpoint de webhooks en Pey.

### Modo simulado (sin Pey)

Con `PEY_MOCK=1` la app no llama a Pey. Para simular que un comensal pagó:

```bash
curl -X POST http://localhost:3000/dev/pago/<numRef>
```

---

## Alcance y Limitaciones

Este proyecto es un **prototipo desarrollado para el hackatón CoDi-Pey**.

- ✅ **Implementado:** generación de QR por mesa, pago individual con la API de Pey, confirmación por webhook verificada con firma y panel de avance en tiempo real.
- 🧪 **Demo:** menú fijo en `data/menu.json`; mesas, órdenes y pagos se guardan en memoria (`src/data.js`), por lo que se reinician al reiniciar el servidor; sin base de datos ni autenticación de personal.
- 💳 **Verificado con pagos reales:** el flujo completo se probó con cobros CoDi de $0.01 MXN a través de Pey, con webhook firmado y actualización en tiempo real.

---

## Roadmap

- [ ] Persistencia con base de datos (Postgres)
- [ ] Cuentas y menús por restaurante (multi-tenant)
- [ ] Propinas sugeridas
- [ ] Link de pago con tarjeta como fallback (Pey lo soporta)
- [ ] Integración con sistemas de punto de venta (POS)

---

## Equipo

| Nombre | Rol principal | GitHub                                                   |
| ------ | ------------- | -------------------------------------------------------- |
| Max    | Backend       | [@Maxtematicas](https://github.com/Maxtematicas)         |
| Leo    | Frontend      | [@gitLeoVillarreal](https://github.com/gitLeoVillarreal) |

Hackatón **CoDi-Pey México** · 2026

---

## Licencia

Proyecto desarrollado con fines de demostración para el Hackatón México. Todos los derechos reservados.
