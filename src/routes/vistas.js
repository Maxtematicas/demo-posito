const express = require('express');
const QRCode = require('qrcode');
const D = require('../data');
const pey = require('../pey');
const router = express.Router();

const mxn = (n) => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });
const IR = (res, url) => res.redirect(303, url);

router.param('id', (req, res, next, id) => {
  const m = D.mesas[id];
  if (!m) return res.status(404).send('Mesa no encontrada');
  req.mesa = m;
  next();
});

const mesaVista = (m) => ({
  id: m.id, numero: m.numero, total: D.totalMesa(m),
  comensales: m.comensales.map((c) => ({
    id: c.id, subtotal: D.subtotal(c),
    conceptos: c.conceptos.map((r) => ({ ...r, pagado: r.pagoId !== null })),
  })),
});
const panelCtx = (m) => ({
  mesa: mesaVista(m), pagos: m.pagos.map((p) => D.pagoVista(m, p)),
  cuenta: D.cuentaDe(m), actividad: m.actividad,
});
const HREF = { abierta: 'mesa/{id}', pagando: 'mesa/{id}/panel', 'por-cobrar': 'mesa/{id}/qr', saldada: 'mesa/{id}/saldada' };
const ETQ = { abierta: 'Abierta', pagando: 'Pagando', 'por-cobrar': 'Por cobrar', saldada: 'Saldada' };

// ---------- pantallas ----------
router.get('/', (req, res) => IR(res, '/mesas'));

router.get('/mesas', (req, res) => {
  const datos = Object.values(D.mesas).sort((a, b) => a.numero - b.numero).map((m) => ({
    numero: m.numero, comensales: m.comensales.length,
    total: m.estado === 'por-cobrar' ? null : D.totalMesa(m),   // como el wireframe: "cuenta pedida"
    estado: m.estado, etiqueta: ETQ[m.estado], href: '/' + HREF[m.estado].replace('{id}', m.id),
  }));
  // Casillas 1..MAX_MESAS: libre = no existe o ya está saldada (se puede reabrir)
  const slots = Array.from({ length: D.MAX_MESAS }, (_, i) => {
    const n = i + 1, m = D.mesas[n];
    return { n, libre: !m || m.estado === 'saldada' };
  });
  res.render('mesas', {
    mesas: datos, slots, error: req.query.error, demo: process.env.DEMO_RESET === '1',
    saldadas: datos.filter((x) => x.estado === 'saldada').length,
  });
});

router.post('/demo/reiniciar', (req, res) => {
  if (process.env.DEMO_RESET !== '1') return res.status(404).end();
  D.reiniciar();
  IR(res, '/mesas');
});

router.post('/mesas', (req, res) => {
  const numero = Number(req.body?.numero);
  const volver = (msg) => IR(res, `/mesas?error=${encodeURIComponent(msg)}`);
  if (!Number.isInteger(numero) || numero < 1 || numero > D.MAX_MESAS)
    return volver(`Elige una mesa del 1 al ${D.MAX_MESAS}.`);
  const actual = D.mesas[numero];
  if (actual && actual.estado !== 'saldada')
    return volver(`La mesa ${numero} sigue en uso. Ciérrala antes de abrirla de nuevo.`);
  D.mesas[numero] = { // si estaba saldada, se reemplaza por una cuenta nueva
    id: numero, numero, estado: 'abierta', actividad: [], pagos: [],
    comensales: [{ id: D.nuevoId(), conceptos: [] }]
  };
  IR(res, `/mesa/${numero}`);
});

router.get('/mesa/:id', (req, res) => res.render('mesa', { mesa: mesaVista(req.mesa), menu: D.menu }));

router.post('/mesa/:id/comensales', (req, res) => {
  req.mesa.comensales.push({ id: D.nuevoId(), conceptos: [] });
  IR(res, `/mesa/${req.mesa.id}`);
});

router.post('/mesa/:id/conceptos', (req, res) => {
  const { comensal_id, item_id } = req.body ?? {};
  const c = req.mesa.comensales.find((x) => String(x.id) === String(comensal_id));
  const item = D.menu.find((x) => x.id === item_id);
  if (c && item && req.mesa.estado !== 'saldada') {
    const igual = c.conceptos.find((r) => r.itemId === item.id && r.pagoId === null);
    if (igual) { igual.cantidad += 1; igual.importe += item.precio; }
    else c.conceptos.push({ id: D.nuevoId(), itemId: item.id, nombre: item.nombre, cantidad: 1, importe: item.precio, pagoId: null });
  }
  IR(res, `/mesa/${req.mesa.id}`);
});

router.get('/mesa/:id/qr', async (req, res) => {
  const m = req.mesa;
  if (m.estado === 'abierta') m.estado = 'por-cobrar';
  const base = process.env.PUBLIC_URL || `${req.protocol}://${req.get('host')}`;
  const qr_src = await QRCode.toDataURL(`${base}/mesa/${m.id}/pagar`, { margin: 1, width: 512 });
  res.render('qr', { mesa: mesaVista(m), qr_src });
});

router.get('/mesa/:id/pagar', (req, res) => {
  const m = req.mesa;
  const partes = m.comensales.length;
  res.render('pagar', { mesa: mesaVista(m), partes, parte: D.redondear(D.totalMesa(m) / partes), error: req.query.error });
});

router.post('/mesa/:id/pagar', async (req, res) => {
  const m = req.mesa;
  const { modo, celular, metodo } = req.body ?? {};
  const volver = (msg) => IR(res, `/mesa/${m.id}/pagar?error=${encodeURIComponent(msg)}`);
  if (m.estado === 'saldada') return volver('La cuenta ya está saldada.');

  let tipo, importe, ids = [];
  if (modo === 'partes') {
    if (m.pagos.some((p) => p.tipo === 'conceptos')) return volver('Ya hay pagos por concepto; elige conceptos.');
    if (m.pagos.filter((p) => p.tipo === 'partes').length >= m.comensales.length) return volver('Ya se cubrieron todas las partes.');
    tipo = 'partes'; importe = D.redondear(D.totalMesa(m) / m.comensales.length);
  } else {
    if (m.pagos.some((p) => p.tipo === 'partes')) return volver('Ya hay pagos en partes iguales.');
    ids = [].concat(req.body?.conceptos ?? []).map(Number);
    const elegidos = D.conceptosDe(m).filter((r) => ids.includes(r.id));
    if (!elegidos.length || elegidos.length !== ids.length || elegidos.some((r) => r.pagoId !== null))
      return volver('Algún concepto ya no está disponible. Revisa tu selección.');
    tipo = 'conceptos'; importe = D.redondear(elegidos.reduce((s, r) => s + r.importe, 0));
  }
  if (!(importe > 0)) return volver('El monto debe ser mayor a $0.');
  if (metodo === 'codi' && !/^\d{10}$/.test(celular ?? '')) return volver('Escribe un celular de 10 dígitos.');

  const pago = {
    id: D.nuevoId(), tipo, conceptoIds: ids, importe, metodo: metodo === 'codi' ? 'codi' : 'efectivo',
    estado: 'pendiente', numRef: null, transactionId: null, telefono: null
  };
  D.conceptosDe(m).filter((r) => ids.includes(r.id)).forEach((r) => { r.pagoId = pago.id; });
  m.pagos.push(pago);

  if (pago.metodo === 'efectivo') {
    pago.estado = 'efectivo';
    D.registrar(m, `${D.etiquetaConceptos(m, pago)} marcado como efectivo, ${mxn(importe)}`);
  } else {
    pago.numRef = D.generarNumRef(); pago.telefono = celular;
    try {
      const r = await pey.crearPush({ amount: importe, phoneNumber: celular, numRef: pago.numRef, concept: `Mesa ${m.numero}` });
      pago.transactionId = r.transactionId ?? null;
      D.registrar(m, `CoDi enviado: ${D.etiquetaConceptos(m, pago)}, ${mxn(importe)}`);
    } catch (e) { // libera la reserva
      m.pagos = m.pagos.filter((p) => p !== pago);
      D.conceptosDe(m).forEach((r) => { if (r.pagoId === pago.id) r.pagoId = null; });
      return volver(e.message);
    }
  }
  m.estado = 'pagando';
  IR(res, `/mesa/${m.id}/gracias?pago=${pago.id}`);
});

router.get('/mesa/:id/panel', (req, res) => res.render('panel', panelCtx(req.mesa)));
router.get('/mesa/:id/panel/fragmento', (req, res) => res.render('_panel_vivo', panelCtx(req.mesa)));

router.post('/mesa/:id/pagos/:pid/reenviar', async (req, res) => {
  const m = req.mesa, p = m.pagos.find((x) => String(x.id) === req.params.pid);
  if (p && p.estado === 'pendiente' && p.metodo === 'codi') {
    p.numRef = D.generarNumRef();
    try {
      const r = await pey.crearPush({ amount: p.importe, phoneNumber: p.telefono, numRef: p.numRef, concept: `Mesa ${m.numero}` });
      p.transactionId = r.transactionId ?? null; D.registrar(m, `CoDi reenviado, ${mxn(p.importe)}`);
    } catch (e) { D.registrar(m, `No se pudo reenviar: ${e.message}`); }
  }
  IR(res, `/mesa/${m.id}/panel`);
});

router.post('/mesa/:id/pagos/:pid/efectivo', (req, res) => {
  const m = req.mesa, p = m.pagos.find((x) => String(x.id) === req.params.pid);
  if (p && p.estado === 'pendiente') {
    p.metodo = 'efectivo'; p.estado = 'efectivo';
    D.registrar(m, `${D.etiquetaConceptos(m, p)} marcado como efectivo, ${mxn(p.importe)}`);
  }
  IR(res, `/mesa/${m.id}/panel`);
});

router.post('/mesa/:id/cerrar', (req, res) => {
  if (D.cuentaDe(req.mesa).faltante <= 0) req.mesa.estado = 'saldada';
  IR(res, `/mesa/${req.mesa.id}/${req.mesa.estado === 'saldada' ? 'saldada' : 'panel'}`);
});

router.get('/mesa/:id/saldada', (req, res) => res.render('saldada', panelCtx(req.mesa)));

function graciasCtx(req) {
  const m = req.mesa;
  const p = m.pagos.find((x) => String(x.id) === req.query.pago);
  const hayPartes = m.pagos.some((x) => x.tipo === 'partes');
  const quedan = hayPartes
    ? m.pagos.length < m.comensales.length
    : D.conceptosDe(m).some((r) => r.pagoId === null);
  return {
    mesa: mesaVista(m), pago: p ? D.pagoVista(m, p) : null, pagoId: p ? p.id : '',
    cuenta: D.cuentaDe(m), quedan
  };
}
router.get('/mesa/:id/gracias', (req, res) => res.render('gracias', graciasCtx(req)));
router.get('/mesa/:id/gracias/fragmento', (req, res) => res.render('_gracias_vivo', graciasCtx(req)));

module.exports = router;
