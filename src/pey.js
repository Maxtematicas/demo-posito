// Cliente mínimo de Pey. PEY_MOCK=1 simula el envío (útil para trabajar sin celular / sin ngrok).
async function crearPush({ amount, phoneNumber, numRef, concept }) {
  if (process.env.PEY_MOCK === '1') console.log('[MOCK] push', numRef, amount); return { transactionId: 'MOCK-' + numRef };

  const r = await fetch('https://api.pey.mx/codi/pn', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.PEY_API_KEY}` },
    body: JSON.stringify({ amount, phoneNumber, numRef, concept }),
  });

  const data = await r.json().catch(() => ({}));

  if (!r.ok) throw new Error(data.message || data.error || `Pey respondió ${r.status}`);
  return data; // { transactionId, codiId, ... }
}
module.exports = { crearPush };
