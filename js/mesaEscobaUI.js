import { dibujarNaipeHTML } from "./cartasSVG.js";
import { sonidos } from "./sonidos.js";

export function crearMesaEscobaUI({ onAccion }) {
  const $ = (id) => document.getElementById(id);

  let manoSelId = null;
  let mesaSelIds = new Set();
  let ultimaFrase = "";
  let ultimoTurno = null;

  $("btn-voz").onclick = () => {
    const mudo = sonidos.alternarSilencio();
    $("btn-voz").textContent = mudo ? "🔇 Mudo" : "🔊 Voz";
  };

  $("btn-revancha").onclick = () => onAccion({ tipo: "REVANCHA" });

  function actualizarCalculadora(estado, esMiTurno) {
    const calc = $("calculadora-15");
    const btn = $("btn-ejecutar-jugada");

    if (!esMiTurno) {
      calc.className = "calc-barra";
      calc.textContent = estado.mensajeEstado;
      btn.disabled = true;
      btn.textContent = "Esperando rival...";
      return;
    }

    const cartaMano = estado.misCartas.find((c) => c.id === manoSelId);
    if (!cartaMano) {
      calc.className = "calc-barra";
      calc.textContent = "1️⃣ Tocá una carta de tu mano";
      btn.disabled = true;
      btn.textContent = "Elegí una carta de tu mano";
      return;
    }

    const cartasMesaSel = estado.cartasMesa.filter((c) => mesaSelIds.has(c.id));
    const suma = cartaMano.valor + cartasMesaSel.reduce((acc, c) => acc + c.valor, 0);

    // Caso 1: Solo eligió carta de su mano (para tirar al paño)
    if (cartasMesaSel.length === 0) {
      calc.className = "calc-barra";
      calc.textContent = `Carta elegida: ${cartaMano.numero} (vale ${cartaMano.valor}) • Tocá cartas de mesa o tirala`;
      btn.disabled = false;
      btn.style.background = "#e2e8f0";
      btn.textContent = `⬇️ Tirar ${cartaMano.numero} de ${cartaMano.palo} a la mesa`;
      return;
    }

    // Caso 2: Eligió mano + mesa y suma 15
    if (suma === 15) {
      const esEscoba = cartasMesaSel.length === estado.cartasMesa.length;
      calc.className = "calc-barra ok-15";
      calc.textContent = esEscoba ? "🧹 ¡SUMA 15 Y ESCOBA!" : "✅ ¡SUMA EXACTA 15!";
      btn.disabled = false;
      btn.style.background = "#22c55e";
      btn.textContent = esEscoba ? "🧹 ¡CANTAR ESCOBA Y LEVANTAR!" : "✅ Levantar 15";
      return;
    }

    // Caso 3: Suma distinta de 15
    calc.className = "calc-barra";
    calc.textContent = `Suma actual: ${suma} (necesitás llegar a 15 exactos)`;
    btn.disabled = true;
    btn.style.background = "#eab308";
    btn.textContent = `Suma ${suma} ≠ 15`;
  }

  function renderizar(estado, miId) {
    const esMiTurno = estado.turnoId === miId;
    if (!esMiTurno) {
      manoSelId = null;
      mesaSelIds.clear();
    } else if (ultimoTurno !== miId) {
      sonidos.tuTurno();
    }
    ultimoTurno = estado.turnoId;

    // Narración por voz
    if (estado.fraseVoz && estado.fraseVoz !== ultimaFrase) {
      ultimaFrase = estado.fraseVoz;
      sonidos.hablar(estado.fraseVoz);
    }

    // 1. Marcador
    $("marcador-escoba").innerHTML = estado.participantes
      .map((p) => `
        <div class="tarjeta-puntaje ${p.id === miId ? "activo" : ""}">
          <span class="nombre">${p.nombre}</span>
          <strong class="pts">${p.puntos}</strong>
          <span class="extra">🧹 ${p.escobasRonda} • 🃏 ${p.cartasJuntadas}</span>
        </div>
      `)
      .join("");

    // 2. Estado superior y avisos
    $("lbl-mazo-quedan").textContent = `🃏 Mazo: ${estado.cartasEnMazo}`;
    $("lbl-turno-escoba").textContent = esMiTurno ? "🟢 TU TURNO" : estado.mensajeEstado;
    $("aviso-escoba").textContent = estado.ultimoAviso;

    // 3. Dibujar Mesa y Mano con interactividad
    const redibujarCartas = () => {
      // Cartas del paño
      const contMesa = $("cartas-mesa-escoba");
      contMesa.innerHTML = estado.cartasMesa.length
        ? estado.cartasMesa
            .map((c) => {
              const html = dibujarNaipeHTML(c, { chica: true, habilitada: esMiTurno });
              return mesaSelIds.has(c.id) ? html.replace('class="naipe', 'class="naipe seleccionada-mesa') : html;
            })
            .join("")
        : '<span style="color:#94a3b8; font-size:0.85rem;">Paño vacío</span>';

      if (esMiTurno) {
        contMesa.querySelectorAll(".naipe").forEach((el) => {
          el.onclick = () => {
            sonidos.seleccionar();
            const id = el.dataset.id;
            if (mesaSelIds.has(id)) mesaSelIds.delete(id);
            else mesaSelIds.add(id);
            redibujarCartas();
          };
        });
      }

      // Cartas de mi mano
      const contMano = $("mis-cartas-escoba");
      contMano.innerHTML = estado.misCartas
        .map((c) => {
          const html = dibujarNaipeHTML(c, { habilitada: esMiTurno });
          return c.id === manoSelId ? html.replace('class="naipe', 'class="naipe seleccionada-mano') : html;
        })
        .join("");

      if (esMiTurno) {
        contMano.querySelectorAll(".naipe").forEach((el) => {
          el.onclick = () => {
            sonidos.seleccionar();
            const id = el.dataset.id;
            manoSelId = manoSelId === id ? null : id;
            redibujarCartas();
          };
        });
      }

      actualizarCalculadora(estado, esMiTurno);
    };

    redibujarCartas();

    $("btn-ejecutar-jugada").onclick = () => {
      if (!manoSelId) return;
      sonidos.tirarCarta();
      onAccion({
        tipo: "JUGAR_ESCOMBA",
        cartaManoId: manoSelId,
        cartasMesaIds: Array.from(mesaSelIds)
      });
      manoSelId = null;
      mesaSelIds.clear();
    };

    // 4. Pantalla de Victoria
    if (estado.ganadorPartida) {
      sonidos.victoria();
      $("modal-victoria").classList.remove("oculto");
      $("titulo-victoria").textContent = `🏆 ¡GANÓ ${estado.ganadorPartida.nombre.toUpperCase()}!`;
      $("detalle-victoria").textContent = `Llegó a ${estado.ganadorPartida.puntos} puntos (meta: ${estado.puntosMeta})`;
    } else {
      $("modal-victoria").classList.add("oculto");
    }
  }

  return { renderizar };
}
