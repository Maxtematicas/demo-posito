const express = require('express');
const { Webhook } = require('standardwebhooks');
const D = require('../data');
const router = express.Router();

const mxn = (n) => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2 });

// Marca como pagado el cobro con ese numRef. Devuelve true si cambió algo.
function aplicarPagoRecibido(numRef) {
  const hit = D.buscarPorNumRef(String(numRef));
  if (!hit) { console.warn('Webhook con numRef desconocido:', numRef); return false; }
  const { mesa, pago } = hit;
  if (pago.estado !== 'pendiente') {
    D.registrar(mesa, `Pago CoDi recibido de más (${mxn(pago.importe)}), ya estaba ${pago.estado}`);
    return false;
  }
  pago.estado = 'pagado';
  D.registrar(mesa, `${D.etiquetaConceptos(mesa, pago)} pagado, ${mxn(pago.importe)} (CoDi)`);
  return true;
}

// CRÍTICO: express.raw (no express.json) para poder verificar la firma sobre el cuerpo original.
router.post('/webhook', express.raw({ type: '*/*' }), (req, res) => {
  const raw = req.body.toString();
  const secret = process.env.PEY_WEBHOOK_SECRET;
  if (secret) {
    try {
      new Webhook(secret).verify(raw, {
        'webhook-id': req.headers['webhook-id'],
        'webhook-timestamp': req.headers['webhook-timestamp'],
        'webhook-signature': req.headers['webhook-signature'],
      });
    } catch (e) {
      console.warn('Webhook rechazado:', e.message);
      console.warn('  secreto:', secret.slice(0, 6) + '… (largo ' + secret.length + ')');
      console.warn('  timestamp del webhook:', req.headers['webhook-timestamp'], '| ahora:', Math.floor(Date.now() / 1000));
      return res.status(401).send('invalid signature');
    }
  } else {
    console.warn('PEY_WEBHOOK_SECRET no definido: firma NO verificada');
  }
  let evt;
  try { evt = JSON.parse(raw); } catch { return res.status(400).send('bad json'); }
  console.log('Webhook:', evt.type, evt.numRef);
  if (evt.type === 'codi.pn.payment_received') aplicarPagoRecibido(evt.numRef);
  res.status(200).send('OK'); // 200 rápido para que Pey no reintente
});

// Solo con PEY_MOCK=1: simula que el comensal aprobó el cobro (para probar sin celular).
router.post('/dev/pago/:numRef', (req, res) => {
  if (process.env.PEY_MOCK !== '1') return res.status(404).end();
  res.send(aplicarPagoRecibido(req.params.numRef) ? 'OK' : 'sin cambios');
});

module.exports = router;
