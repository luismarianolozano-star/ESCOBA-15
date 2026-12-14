export function crearGestorCantos() {
  const estado = {
    desafioActivo: null, // { tipo: "TRUCO" | "ENVIDO", nombreCanto, equipoCantor, nombreCantor, puntosEnJuego, puntosNoQuiero, historialEnvido }
    trucoNivel: 1,       // 1 = nada, 2 = Truco, 3 = Retruco, 4 = Vale 4
    equipoTieneQuieroTruco: null, // Qué equipo puede subir al siguiente nivel
    envidoYaJugado: false,
    florYaJugada: false
  };

  function reiniciarRonda() {
    estado.desafioActivo = null;
    estado.trucoNivel = 1;
    estado.equipoTieneQuieroTruco = null;
    estado.envidoYaJugado = false;
    estado.florYaJugada = false;
  }

  // Devuelve qué botones puede apretar un jugador en este instante
    function obtenerOpcionesParaJugador({ jugador, esSuTurno, bazaActual, conFlor, tieneFlor, puntosEq1, puntosEq2 }) {
    const opciones = [];

    // 1. Si hay un desafío pendiente de respuesta
    if (estado.desafioActivo) {
      if (jugador.equipo !== estado.desafioActivo.equipoCantor) {
        // En el Truco real, si te cantan Envido y tenés Flor, podés cantar Flor y anular el Envido
        if (estado.desafioActivo.tipo === "ENVIDO" && conFlor && tieneFlor && !estado.florYaJugada) {
          opciones.push({ accion: "CANTAR_FLOR", texto: "🌺 ¡Flor!", estilo: "flor" });
        }

        opciones.push({ accion: "QUIERO", texto: "Quiero", estilo: "primario" });
        opciones.push({ accion: "NO_QUIERO", texto: "No Quiero", estilo: "peligro" });

        if (estado.desafioActivo.tipo === "TRUCO") {
          if (estado.desafioActivo.nivel === 2) opciones.push({ accion: "CANTAR_RETRUCO", texto: "Quiero Retruco", estilo: "alerta" });
          if (estado.desafioActivo.nivel === 3) opciones.push({ accion: "CANTAR_VALE4", texto: "Quiero Vale 4", estilo: "alerta" });
        } else if (estado.desafioActivo.tipo === "ENVIDO") {
          const hist = estado.desafioActivo.historialEnvido;
          if (!hist.includes("FALTA_ENVIDO")) {
            if (hist.filter((h) => h === "ENVIDO").length < 2) {
              opciones.push({ accion: "CANTAR_ENVIDO", texto: "Envido", estilo: "alerta" });
            }
            if (!hist.includes("REAL_ENVIDO")) {
              opciones.push({ accion: "CANTAR_REAL_ENVIDO", texto: "Real Envido", estilo: "alerta" });
            }
            opciones.push({ accion: "CANTAR_FALTA_ENVIDO", texto: "Falta Envido", estilo: "alerta" });
          }
        }
      }
      return opciones;
    }

    // 2. Si NO hay desafío pendiente y es su turno de jugar
    if (!esSuTurno) return opciones;

    // Flor: disponible en toda la 1ª Mano si tiene 3 del mismo palo
    if (bazaActual === 1 && conFlor && tieneFlor && !estado.florYaJugada) {
      opciones.push({ accion: "CANTAR_FLOR", texto: "🌺 ¡Flor!", estilo: "flor" });
    }

    // Envido: disponible en la 1ª Mano antes de cantar Truco
    if (bazaActual === 1 && !estado.envidoYaJugado && estado.trucoNivel === 1 && !estado.florYaJugada) {
      opciones.push({ accion: "CANTAR_ENVIDO", texto: "Envido", estilo: "secundario" });
      opciones.push({ accion: "CANTAR_REAL_ENVIDO", texto: "Real Envido", estilo: "secundario" });
      opciones.push({ accion: "CANTAR_FALTA_ENVIDO", texto: "Falta Envido", estilo: "secundario" });
    }

    // Truco / Retruco / Vale 4
    const puedeSubirTruco = estado.equipoTieneQuieroTruco === null || estado.equipoTieneQuieroTruco === jugador.equipo;
    if (puedeSubirTruco) {
      if (estado.trucoNivel === 1) opciones.push({ accion: "CANTAR_TRUCO", texto: "Truco", estilo: "primario" });
      if (estado.trucoNivel === 2) opciones.push({ accion: "CANTAR_RETRUCO", texto: "Retruco", estilo: "primario" });
      if (estado.trucoNivel === 3) opciones.push({ accion: "CANTAR_VALE4", texto: "Vale 4", estilo: "primario" });
    }

    return opciones;
  }


  function calcularFaltaEnvido(puntosEq1, puntosEq2) {
    const maxPuntos = Math.max(puntosEq1, puntosEq2);
    return 30 - maxPuntos;
  }

  function registrarCanto(jugador, accion, puntosEq1, puntosEq2) {
    if (accion === "CANTAR_TRUCO" || accion === "CANTAR_RETRUCO" || accion === "CANTAR_VALE4") {
      const mapa = {
        CANTAR_TRUCO: { nivel: 2, nombre: "TRUCO", noQuiero: 1 },
        CANTAR_RETRUCO: { nivel: 3, nombre: "RETRUCO", noQuiero: 2 },
        CANTAR_VALE4: { nivel: 4, nombre: "VALE CUATRO", noQuiero: 3 }
      };
      const info = mapa[accion];
      estado.desafioActivo = {
        tipo: "TRUCO",
        nivel: info.nivel,
        nombreCanto: info.nombre,
        equipoCantor: jugador.equipo,
        nombreCantor: jugador.nombre,
        puntosEnJuego: info.nivel,
        puntosNoQuiero: info.noQuiero
      };
      return `${jugador.nombre} cantó ¡${info.nombre}!`;
    }

    if (accion.startsWith("CANTAR_") && accion.includes("ENVIDO")) {
      const prev = estado.desafioActivo?.tipo === "ENVIDO" ? estado.desafioActivo : null;
      const historial = prev ? [...prev.historialEnvido] : [];
      const puntosNoQuiero = prev ? prev.puntosEnJuego : 1;

      let suma = prev ? prev.puntosEnJuego : 0;
      let nombre = "ENVIDO";

      if (accion === "CANTAR_ENVIDO") {
        historial.push("ENVIDO");
        suma += 2;
        nombre = historial.length > 1 ? "ENVIDO ENVIDO" : "ENVIDO";
      } else if (accion === "CANTAR_REAL_ENVIDO") {
        historial.push("REAL_ENVIDO");
        suma += 3;
        nombre = "REAL ENVIDO";
      } else if (accion === "CANTAR_FALTA_ENVIDO") {
        historial.push("FALTA_ENVIDO");
        suma = calcularFaltaEnvido(puntosEq1, puntosEq2);
        nombre = "FALTA ENVIDO";
      }

      estado.desafioActivo = {
        tipo: "ENVIDO",
        nombreCanto: nombre,
        equipoCantor: jugador.equipo,
        nombreCantor: jugador.nombre,
        puntosEnJuego: suma,
        puntosNoQuiero,
        historialEnvido: historial
      };
      return `${jugador.nombre} cantó ¡${nombre}! (${suma} pts)`;
    }

    return null;
  }

  return {
    estado,
    reiniciarRonda,
    obtenerOpcionesParaJugador,
    registrarCanto
  };
}
