export function crearLobby() {
  // Estado privado: nadie de afuera puede alterarlo directamente
  const estado = {
    modalidad: 1,      // 1 = 1v1, 2 = 2v2, 3 = 3v3
    conFlor: true,
    puntosMax: 30,
    jugadores: []      // [{ id, nombre, equipo: 1 | 2, host: boolean }]
  };

  function configurar({ modalidad, conFlor }) {
    estado.modalidad = Number(modalidad);
    estado.conFlor = Boolean(conFlor);
  }

    function agregarJugador({ id, nombre, avatar = "🤠", host = false }) {
    if (estado.jugadores.some((j) => j.id === id)) return false;

    const maxTotal = estado.modalidad * 2;
    if (estado.jugadores.length >= maxTotal) return false;

    const cantEq1 = estado.jugadores.filter((j) => j.equipo === 1).length;
    const cantEq2 = estado.jugadores.filter((j) => j.equipo === 2).length;
    const equipoAsignado = cantEq1 <= cantEq2 ? 1 : 2;

    estado.jugadores.push({ id, nombre, avatar, equipo: equipoAsignado, host });
    return true;
  }


  function quitarJugador(id) {
    estado.jugadores = estado.jugadores.filter((j) => j.id !== id);
  }

  function cambiarEquipo(id) {
    const jugador = estado.jugadores.find((j) => j.id === id);
    if (!jugador) return false;

    const nuevoEquipo = jugador.equipo === 1 ? 2 : 1;
    const ocupadosEnDestino = estado.jugadores.filter((j) => j.equipo === nuevoEquipo).length;

    // Validar que haya lugar en el otro equipo
    if (ocupadosEnDestino >= estado.modalidad) return false;

    jugador.equipo = nuevoEquipo;
    return true;
  }

  function estaCompleto() {
    const eq1 = estado.jugadores.filter((j) => j.equipo === 1).length;
    const eq2 = estado.jugadores.filter((j) => j.equipo === 2).length;
    return eq1 === estado.modalidad && eq2 === estado.modalidad;
  }

  function obtenerEstado() {
    // Devolver una copia limpia para enviar por red
    return {
      modalidad: estado.modalidad,
      conFlor: estado.conFlor,
      puntosMax: estado.puntosMax,
      jugadores: estado.jugadores.map((j) => ({ ...j })),
      completo: estaCompleto()
    };
  }

  return {
    configurar,
    agregarJugador,
    quitarJugador,
    cambiarEquipo,
    obtenerEstado
  };
}
