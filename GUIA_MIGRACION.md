# Guía rápida para frontend: migración a Express + Nunjucks

Tu frontend ya no corre en FastAPI. Ahora todo vive en **un solo servidor Node/Express** (puerto 3000) que renderiza tus mismas plantillas con **Nunjucks** (sintaxis casi idéntica a Jinja2). Tu HTML y CSS se conservan.

## 1. Qué cambió de carpetas

| Antes | Ahora |
|---|---|
| `templates/*.html` | `views/*.html` |
| `static/styles.css` | `public/styles.css` (se sirve en `/static/styles.css`) |
| `data/menu.json` | igual |
| `main.py`, `requirements.txt` | **se eliminan** (ya no se usan) |
| — | `server.js`, `src/` (backend: datos, rutas, Pey) |
| — | `views/gracias.html` y `views/_gracias_vivo.html` (pantalla nueva del comensal, con estado en vivo) |

## 2. Cómo correrlo

```bash
git pull
npm install
cp .env.example .env     # deja PEY_MOCK=1 para trabajar sin Pey
npm start                # ver nota abajo
```

Abre `http://localhost:3000/mesas` (o la IP de tu PC desde el celular).

> Usa `npm start`, no `npm run dev`: el modo `dev` reinicia el servidor al guardar `.js` y **borra el estado en memoria** (mesas y pagos). Si solo editas `.html` o `.css`, no necesitas reiniciar: se recargan solos.

## 3. Diferencias Jinja2 → Nunjucks (lo único que debes cuidar)

- Concatenar texto: usa `+`, no `~`. Ejemplo: `{% set titulo = "Mesa " + mesa.numero %}`.
- Archivos estáticos: escribe la ruta directa: `/static/styles.css` (ya no existe `url_for`).
- El filtro `|mxn` sigue igual (`{{ 220|mxn }}` → `$220`).
- `for ... else`, `if`, `extends`, `block`, `include` funcionan igual.
- Si algo sale mal, el error aparece en la terminal de Node con el nombre del archivo y la línea.

## 4. De dónde salen los datos de cada pantalla

Las rutas están en `src/routes/vistas.js`. Cada una entrega a la plantilla un objeto ya preparado. **Si necesitas un dato nuevo en una pantalla, pídeselo al backend (o agrégalo en el adaptador de esa ruta).**

| Pantalla | Ruta | Plantilla | Variables |
|---|---|---|---|
| Mis mesas | `/mesas` | `mesas.html` | `mesas` |
| Armar cuenta | `/mesa/:id` | `mesa.html` | `mesa`, `menu` |
| QR | `/mesa/:id/qr` | `qr.html` | `mesa`, `qr_src` |
| Pagar mi parte | `/mesa/:id/pagar` | `pagar.html` | `mesa`, `partes`, `parte`, `error` |
| Confirmación (cliente, en vivo) | `/mesa/:id/gracias` | `gracias.html` + `_gracias_vivo.html` | `mesa`, `pago`, `cuenta`, `quedan` |
| Panel mesero (en vivo) | `/mesa/:id/panel` | `panel.html` + `_panel_vivo.html` | `mesa`, `pagos`, `cuenta`, `actividad` |
| Cuenta saldada | `/mesa/:id/saldada` | `saldada.html` | `mesa`, `pagos`, `cuenta` |

**Pantallas "en vivo":** la plantilla principal consulta cada 2 s un fragmento (`/fragmento`). Si cambias el diseño de la parte que se actualiza, edítalo en el archivo que empieza con `_` (`_panel_vivo.html`, `_gracias_vivo.html`), no en el principal.

## 5. Reglas del flujo (para no romper nada)

- **Dos vistas:** el mesero usa `/mesas`, `/mesa/:id`, `/qr`, `/panel`. El cliente solo usa lo que abre el QR: `/mesa/:id/pagar` y `/gracias`. No pongas en las pantallas del cliente enlaces hacia las del mesero.
- Los formularios hacen `POST` y el servidor redirige (patrón normal de formulario, sin JS). Si quieres que algo se actualice sin recargar, usa el patrón de fragmento.
- Los montos y estados los decide el backend; el JS de `pagar.html` solo calcula el subtotal para mostrarlo.
- Estados de un pago: `pendiente`, `pagado`, `efectivo`. Cada uno tiene su clase CSS: `pill--pendiente`, `pill--pagado`, `pill--efectivo`.

## 6. Cómo probar sin Pey (con `PEY_MOCK=1`)

1. Paga con CoDi desde `/mesa/5/pagar` y usa un celular cualquiera de 10 dígitos.
2. En la terminal de Node aparece el `numRef`. Simula la aprobación:
   ```bash
   curl -X POST localhost:3000/dev/pago/<numRef>
   ```
3. La pantalla del cliente y el panel deben cambiar a **Pagado** solos en menos de 2 s.

## 7. Git

- Antes de empezar: `git pull`. Antes de subir: `git status` y revisa que **no** aparezcan `.env` ni `node_modules` (están en `.gitignore`).
- Cada quien trabaja en sus archivos: **frontend** en `views/` y `public/`; **backend** en `server.js` y `src/`. Así no hay conflictos.
- Commits pequeños y con mensaje claro:
  ```bash
  git add views public
  git commit -m "Ajusta diseño de pagar.html"
  git pull --rebase
  git push
  ```
- No cambies nombres de variables de las plantillas sin avisar (rompe las rutas del backend).

## 8. Limpieza pendiente (una sola vez)

- Borrar `main.py`, `requirements.txt`, las carpetas antiguas `templates/` y `static/`.
- Si existe `qr.hmtl` (con la "m" y la "t" invertidas), el archivo correcto es `views/qr.html`.
