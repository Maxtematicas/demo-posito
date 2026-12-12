/* Movimiento y refresco en vivo.
   Se carga en el <head> (sin defer) para registrar "pagereveal" a tiempo. */
(() => {
  const root = document.documentElement;
  const guardar = (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* modo privado */ } };
  const leer = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };
  const quitar = (k) => { try { sessionStorage.removeItem(k); } catch { /* idem */ } };

  root.classList.add('is-entering');
  if (!('CSSViewTransitionRule' in window)) root.classList.add('no-vt');

  /* --- Dirección de la transición: "atrás" si vienes de la flecha de volver --- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (a) guardar('dir', a.classList.contains('top__volver') ? 'back' : 'forward');
  });
  document.addEventListener('submit', () => guardar('dir', 'forward'));

  window.addEventListener('pagereveal', (e) => {
    if (!e.viewTransition || !e.viewTransition.types) return;
    let dir = leer('dir') || 'forward';
    quitar('dir');
    const act = window.navigation && window.navigation.activation;
    if (act && act.navigationType === 'traverse' && act.from && act.entry) {
      dir = act.from.index > act.entry.index ? 'back' : 'forward';
    }
    e.viewTransition.types.add(dir);
  });

  document.addEventListener('DOMContentLoaded', () => {
    /* --- Entrada escalonada de tarjetas (solo en la carga de la pantalla) --- */
    let i = 0;
    document.querySelectorAll('.stack > :not(.lista), .lista > li').forEach((el) => {
      el.setAttribute('data-ent', '');
      el.style.setProperty('--i', Math.min(i++, 8));
    });
    setTimeout(() => root.classList.remove('is-entering'), 1300);

    /* --- Pantallas "en vivo": pide el fragmento cada 2 s y lo cambia solo si hay novedades --- */
    const vivo = document.getElementById('vivo');
    if (!vivo || !vivo.dataset.fragmento) return;
    const aviso = document.getElementById('sin-conexion');
    let ultimo = null;
    let enCurso = false;

    const progreso = () => {
      const b = vivo.querySelector('.barra');
      return b ? b.style.getPropertyValue('--p') : null;
    };

    async function actualizar() {
      if (document.hidden || enCurso) return;
      enCurso = true;
      try {
        const r = await fetch(vivo.dataset.fragmento, { cache: 'no-store' });
        if (!r.ok) throw new Error(r.status);
        const html = await r.text();
        if (aviso) aviso.hidden = true;
        if (html !== ultimo) {
          const antes = progreso();
          vivo.innerHTML = html;
          ultimo = html;
          // La barra nace en su valor anterior y crece hasta el nuevo
          const barra = vivo.querySelector('.barra');
          if (barra && antes !== null && antes !== '') {
            const destino = barra.style.getPropertyValue('--p');
            barra.style.setProperty('--p', antes);
            requestAnimationFrame(() => requestAnimationFrame(() => barra.style.setProperty('--p', destino)));
          }
        }
      } catch (err) {
        if (aviso) aviso.hidden = false;
      } finally {
        enCurso = false;
      }
    }

    setInterval(actualizar, 2000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) actualizar(); });
  });
})();
