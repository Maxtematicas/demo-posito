// Estado en memoria (se pierde al reiniciar). Modelo pensado para las vistas del frontend:
// una mesa tiene comensales con conceptos, y una lista de pagos (cada pago cubre varios conceptos o una parte igual).
const menu = require('../data/menu.json');

let contadorNumRef = 1000000;
function generarNumRef() {            // Pey: solo dígitos, máx. 7
  contadorNumRef = contadorNumRef >= 9999999 ? 1000001 : contadorNumRef + 1;
  return String(contadorNumRef);
}

let sigId = 1000;
const nuevoId = () => ++sigId;

const hora = () => new Date().toLocaleTimeString('es-MX',
  { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Matamoros' });

function concepto(id, nombre, importe, extra = {}) {
  return { id, itemId: null, nombre, cantidad: 1, importe, pagoId: null, ...extra };
}

const mesas = {
  3: { id: 3, numero: 3, estado: 'abierta', partesIguales: false, actividad: [], pagos: [], comensales: [
    { id: 301, conceptos: [concepto(3011, 'Tacos', 120), concepto(3012, 'Agua', 35)] },
    { id: 302, conceptos: [concepto(3021, 'Hamburguesa', 160)] },
  ]},
  5: { id: 5, numero: 5, estado: 'abierta', partesIguales: false, actividad: [], pagos: [], comensales: [
    { id: 1, conceptos: [concepto(11, 'Pizza', 220), concepto(12, 'Coca', 40)] },
    { id: 2, conceptos: [concepto(21, 'Hamburguesa', 160), concepto(22, 'Agua', 35)] },
    { id: 3, conceptos: [concepto(31, 'Tacos', 120)] },
  ]},
  7: { id: 7, numero: 7, estado: 'por-cobrar', partesIguales: false, actividad: [], pagos: [], comensales: [
    { id: 701, conceptos: [concepto(7011, 'Pizza', 220)] },
    { id: 702, conceptos: [concepto(7021, 'Papas', 60), concepto(7022, 'Coca', 40)] },
  ]},
  8: { id: 8, numero: 8, estado: 'saldada', partesIguales: false, actividad: [], comensales: [
    { id: 801, conceptos: [concepto(8011, 'Tacos', 120, { pagoId: 1 })] },
    { id: 802, conceptos: [concepto(8021, 'Pizza', 220, { pagoId: 2 }), concepto(8022, 'Agua', 35, { pagoId: 2 }), concepto(8023, 'Coca', 45, { pagoId: 2 })] },
  ], pagos: [
    { id: 1, tipo: 'conceptos', conceptoIds: [8011], importe: 120, metodo: 'codi', estado: 'pagado', numRef: null, transactionId: null, telefono: null },
    { id: 2, tipo: 'conceptos', conceptoIds: [8021, 8022, 8023], importe: 300, metodo: 'efectivo', estado: 'efectivo', numRef: null, transactionId: null, telefono: null },
  ]},
};

let sigNumeroMesa = 9;

// ---------- helpers ----------
const conceptosDe = (m) => m.comensales.flatMap((c) => c.conceptos);
const totalMesa = (m) => conceptosDe(m).reduce((s, r) => s + r.importe, 0);
const subtotal = (c) => c.conceptos.reduce((s, r) => s + r.importe, 0);
const redondear = (n) => Math.round(n * 100) / 100;

function cuentaDe(m) {
  const total = totalMesa(m);
  const cubierto = redondear(m.pagos.filter((p) => p.estado !== 'pendiente').reduce((s, p) => s + p.importe, 0));
  return { total, cubierto, faltante: redondear(total - cubierto) };
}

function etiquetaConceptos(m, p) {
  if (p.tipo === 'partes') return `Parte igual (÷ ${m.comensales.length})`;
  const ids = new Set(p.conceptoIds);
  return conceptosDe(m).filter((r) => ids.has(r.id)).map((r) => r.nombre).join(' + ');
}

const ETIQUETA = { pagado: 'Pagado', pendiente: 'Pendiente', efectivo: 'Efectivo' };
function pagoVista(m, p) {
  return {
    id: p.id, conceptos: etiquetaConceptos(m, p), importe: p.importe, metodo: p.metodo, estado: p.estado,
    etiqueta: ETIQUETA[p.estado],
    detalle: p.metodo === 'efectivo' ? 'Efectivo' : p.estado === 'pendiente' ? 'CoDi enviado' : 'CoDi',
  };
}

const registrar = (m, texto) => m.actividad.unshift({ hora: hora(), texto });
const buscarPorNumRef = (numRef) => {
  for (const m of Object.values(mesas)) {
    const p = m.pagos.find((x) => x.numRef === numRef);
    if (p) return { mesa: m, pago: p };
  }
  return null;
};

module.exports = { menu, mesas, nuevoId, generarNumRef, conceptosDe, totalMesa, subtotal, redondear,
  cuentaDe, pagoVista, etiquetaConceptos, registrar, buscarPorNumRef, siguienteNumeroMesa: () => sigNumeroMesa++ };
