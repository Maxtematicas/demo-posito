// Convierte el error de Pey (string u objeto) en texto legible.
function textoDeError(data, status) {
  const e = data?.error ?? data;
  const msg = typeof e === 'string' ? e : (e?.message ?? data?.message);
  const code = typeof e === 'object' ? (e?.code ?? data?.code) : data?.code;
  const crudo = typeof msg === 'string' ? msg : JSON.stringify(e ?? {}).slice(0, 200);
  const tecnico = code ? `${code}: ${crudo}` : crudo;
  console.warn('[PEY] error', status, tecnico);

  if (/no est[aá] registrado en banxico/i.test(crudo))
    return 'Ese número no tiene CoDi activado. Actívalo en la app de tu banco o elige pagar en efectivo.';
  if (/numeric reference/i.test(crudo))
    return 'Referencia de cobro inválida. Intenta de nuevo.';
  if (status === 401 || status === 403)
    return 'No se pudo autenticar con Pey (revisa la API Key).';
  return `No se pudo enviar el cobro (${tecnico || 'error ' + status}).`;
}

// Cliente mínimo de Pey. PEY_MOCK=1 simula el envío (útil para trabajar sin celular / sin ngrok).
async function crearPush({ amount, phoneNumber, numRef, concept }) {
  if (process.env.PEY_MOCK === '1') {
    console.log('[MOCK] push', numRef, amount);
    return { transactionId: 'MOCK-' + numRef };
  }

  const monto = Number(process.env.PEY_AMOUNT_OVERRIDE) || amount;
  console.log('[PEY] push', { numRef, phoneNumber, amount: monto });

  const r = await fetch('https://api.pey.mx/codi/pn', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.PEY_API_KEY}` },
    body: JSON.stringify({ amount: monto, phoneNumber, numRef, concept }),
  });

  const data = await r.json().catch(() => ({}));
  console.log('[PEY] respuesta', r.status, data);

  if (!r.ok) throw new Error(textoDeError(data, r.status));
  return data; // { transactionId, codiId, ... }
}
module.exports = { crearPush };