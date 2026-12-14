import { crearMazoEscoba, calcularPuntosRonda } from "./mazoEscoba.js";

export function crearPartidaEscoba({ jugadoresLobby, modoParejas = false, puntosMeta = 15 }) {
  // Ordenar jugadores (intercalados si es 2 vs 2)
  let ordenMesa = [];
  if (modoParejas) {
    const eq1 = jugadoresLobby.filter((j) => j.equipo === 1);
    const eq2 = jugadoresLobby.filter((j) => j.equipo === 2);
    for (let i = 0; i < eq1.length; i++) {
      ordenMesa.push(eq1[i], eq2[i]);
    }
  } else {
    ordenMesa = jugadoresLobby.map((j, idx) => ({ ...j, equipo: idx + 1 }));
  }

  // Crear participantes de puntaje (equipos si es parejas, o jugadores individuales)
  const participantes = modoParejas
    ? [
        { id: 1, nombre: ordenMesa.filter((j) => j.equipo === 1).map((j) => j.nombre).join(" y "), puntos: 0 },
        { id: 2, nombre: ordenMesa.filter((j) => j.equipo === 2).map((j) => j.nombre).join(" y "), puntos: 0 }
      ]
    : ordenMesa.map((j) => ({ id: j.id, nombre: j.nombre, puntos: 0 }));

  const obtenerClaveParticipante = (jugador) => (modoParejas ? jugador.equipo : jugador.id);

  const estado = {
    modoParejas,
    puntosMeta,
    jugadores: ordenMesa,
    participantes,
    indiceRepartidor: 0,
    turnoActual: 0,
    mazo: null,
    manosPrivadas: new Map(), // playerId -> [cartas]
    cartasMesa: [],           // [cartas boca arriba]
    pozos: new Map(),         // claveParticipante -> [cartas ganadas]
    escobas: new Map(),       // claveParticipante -> number
    ultimoEnLevantarClave: null,
    mensajeEstado: "",
    ultimoAviso: "",
    fraseVoz: "",
    resumenUltimaRonda: null
  };

  function iniciarNuevaRonda() {
    estado.mazo = crearMazoEscoba();
    estado.manosPrivadas.clear();
    estado.pozos.clear();
    estado.escobas.clear();
    estado.ultimoEnLevantarClave = null;

    estado.participantes.forEach((p) => {
      estado.pozos.set(p.id, []);
      estado.escobas.set(p.id, 0);
    });

    // Repartir 3 cartas a cada jugador y 4 a la mesa
    estado.jugadores.forEach((j) => {
      estado.manosPrivadas.set(j.id, estado.mazo.sacar(3));
    });
    estado.cartasMesa = estado.mazo.sacar(4);

    // El que empieza jugando es el siguiente al repartidor
    estado.turnoActual = (estado.indiceRepartidor + 1) % estado.jugadores.length;
    const repartidor = estado.jugadores[estado.indiceRepartidor];
    const claveRep = obtenerClaveParticipante(repartidor);

    // Chequear Escoba de mano (si las 4 cartas de la mesa suman 15 o 30)
    const sumaInicial = estado.cartasMesa.reduce((acc, c) => acc + c.valor, 0);
    if (sumaInicial === 15 || sumaInicial === 30) {
      const cantEscobas = sumaInicial === 30 ? 2 : 1;
      estado.pozos.get(claveRep).push(...estado.cartasMesa);
      estado.cartasMesa = [];
      estado.escobas.set(claveRep, cantEscobas);
      estado.ultimoEnLevantarClave = claveRep;
      estado.ultimoAviso = `🧹 ¡ESCOBA DE MANO para ${repartidor.nombre}! (+${cantEscobas})`;
      estado.fraseVoz = `¡Escoba de mano para ${repartidor.nombre}!`;
    } else {
      estado.ultimoAviso = `Repartió ${repartidor.nombre}. ¡A sumar 15!`;
    }

    estado.mensajeEstado = `Turno de ${estado.jugadores[estado.turnoActual].nombre}`;
  }

  function repartirSiguienteTanda() {
    estado.jugadores.forEach((j) => {
      estado.manosPrivadas.set(j.id, estado.mazo.sacar(3));
    });
    estado.ultimoAviso = `Nuevas 3 cartas repartidas (quedan ${estado.mazo.quedan()} en el mazo)`;
  }

  function cerrarRondaYSumarPuntos() {
    // Las cartas que sobraron en la mesa van para el último que levantó
    if (estado.cartasMesa.length > 0 && estado.ultimoEnLevantarClave !== null) {
      estado.pozos.get(estado.ultimoEnLevantarClave).push(...estado.cartasMesa);
      estado.cartasMesa = [];
    }

    const datosParaCalculo = estado.participantes.map((p) => ({
      id: p.id,
      nombre: p.nombre,
      pozo: estado.pozos.get(p.id),
      escobas: estado.escobas.get(p.id)
    }));

    const resultados = calcularPuntosRonda(datosParaCalculo);
    const frasesPuntos = [];

    resultados.forEach((res) => {
      const part = estado.participantes.find((p) => p.id === res.id);
      part.puntos += res.puntosGanados;
      if (res.puntosGanados > 0) {
        frasesPuntos.push(`${res.puntosGanados} ${res.puntosGanados === 1 ? "punto" : "puntos"} para ${part.nombre}`);
      }
    });

    estado.resumenUltimaRonda = resultados;
    estado.ultimoAviso = resultados
      .map((r) => `${r.nombre}: +${r.puntosGanados} (${r.detalles.join(", ") || "sin puntos"})`)
      .join(" | ");
    estado.fraseVoz = frasesPuntos.length ? `Fin de ronda. ${frasesPuntos.join(". ")}` : "Fin de ronda sin puntos";

    // Verificar si alguien llegó a los puntos meta (15 o 21)
    const hayGanador = estado.participantes.some((p) => p.puntos >= estado.puntosMeta);
    if (!hayGanador) {
      estado.indiceRepartidor = (estado.indiceRepartidor + 1) % estado.jugadores.length;
      iniciarNuevaRonda();
    } else {
      estado.mensajeEstado = "🏆 ¡PARTIDA TERMINADA!";
    }
  }

  function procesarAccion(playerId, accion) {
    if (accion.tipo === "REVANCHA") {
      estado.participantes.forEach((p) => (p.puntos = 0));
      estado.resumenUltimaRonda = null;
      estado.fraseVoz = "Nueva partida de Escoba de 15";
      iniciarNuevaRonda();
      return true;
    }

    if (accion.tipo !== "JUGAR_ESCOMBA") return false;

    const jugador = estado.jugadores[estado.turnoActual];
    if (!jugador || jugador.id !== playerId) return false;

    const mano = estado.manosPrivadas.get(playerId);
    const idxMano = mano.findIndex((c) => c.id === accion.cartaManoId);
    if (idxMano === -1) return false;

    const cartaMano = mano[idxMano];
    const idsMesa = accion.cartasMesaIds || [];
    estado.fraseVoz = ""; // Limpiar voz previa

    // Caso A: El jugador seleccionó cartas de la mesa para levantar
    if (idsMesa.length > 0) {
      const cartasElegidasMesa = estado.cartasMesa.filter((c) => idsMesa.includes(c.id));
      if (cartasElegidasMesa.length !== idsMesa.length) return false;

      const sumaTotal = cartaMano.valor + cartasElegidasMesa.reduce((acc, c) => acc + c.valor, 0);
      if (sumaTotal !== 15) return false; // Regla estricta: debe sumar exactamente 15

      // Quitar carta de la mano y cartas levantadas de la mesa
      mano.splice(idxMano, 1);
      estado.cartasMesa = estado.cartasMesa.filter((c) => !idsMesa.includes(c.id));

      const clavePart = obtenerClaveParticipante(jugador);
      estado.pozos.get(clavePart).push(cartaMano, ...cartasElegidasMesa);
      estado.ultimoEnLevantarClave = clavePart;

      // Verificar si dejó la mesa limpia (¡ESCOBA!)
      if (estado.cartasMesa.length === 0) {
        estado.escobas.set(clavePart, estado.escobas.get(clavePart) + 1);
        estado.ultimoAviso = `🧹 ¡ESCOBA de ${jugador.nombre}!`;
        estado.fraseVoz = `¡Escoba para ${jugador.nombre}!`;
      } else {
        estado.ultimoAviso = `${jugador.nombre} levantó ${cartasElegidasMesa.length + 1} cartas`;
      }
    } else {
      // Caso B: No levanta nada, tira su carta al paño
      mano.splice(idxMano, 1);
      estado.cartasMesa.push(cartaMano);
      estado.ultimoAviso = `${jugador.nombre} tiró el ${cartaMano.numero} de ${cartaMano.palo}`;
    }

    // Avanzar turno y verificar si toca repartir o cerrar ronda
    estado.turnoActual = (estado.turnoActual + 1) % estado.jugadores.length;
    const todosSinCartas = estado.jugadores.every((j) => estado.manosPrivadas.get(j.id).length === 0);

    if (todosSinCartas) {
      if (estado.mazo.quedan() > 0) {
        repartirSiguienteTanda();
        estado.mensajeEstado = `Turno de ${estado.jugadores[estado.turnoActual].nombre}`;
      } else {
        cerrarRondaYSumarPuntos();
      }
    } else {
      estado.mensajeEstado = `Turno de ${estado.jugadores[estado.turnoActual].nombre}`;
    }

    return true;
  }

  function obtenerEstadoParaJugador(playerId) {
    const misCartas = estado.manosPrivadas.get(playerId) || [];
    const ganadorPartida = [...estado.participantes]
      .sort((a, b) => b.puntos - a.puntos)
      .find((p) => p.puntos >= estado.puntosMeta);

    return {
      participantes: estado.participantes.map((p) => ({
        ...p,
        escobasRonda: estado.escobas.get(p.id) || 0,
        cartasJuntadas: (estado.pozos.get(p.id) || []).length
      })),
      jugadores: estado.jugadores.map((j) => ({
        id: j.id,
        nombre: j.nombre,
        avatar: j.avatar,
        equipo: j.equipo,
        cartasRestantes: (estado.manosPrivadas.get(j.id) || []).length
      })),
      turnoId: estado.jugadores[estado.turnoActual]?.id,
      misCartas,
      cartasMesa: estado.cartasMesa,
      cartasEnMazo: estado.mazo.quedan(),
      puntosMeta: estado.puntosMeta,
      mensajeEstado: estado.mensajeEstado,
      ultimoAviso: estado.ultimoAviso,
      fraseVoz: estado.fraseVoz ? `${estado.fraseVoz} #${Date.now()}` : "",
      resumenUltimaRonda: estado.resumenUltimaRonda,
      ganadorPartida: ganadorPartida || null
    };
  }

  iniciarNuevaRonda();

  return {
    procesarAccion,
    obtenerEstadoParaJugador
  };
}
