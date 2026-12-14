const PREFIJO = "ESCOBA-AR-";

export function crearRed({
  onEstadoLobby,
  onJugadorEntra,
  onJugadorSale,
  onPedidoCambioEquipo,
  onIniciarJuego,
  onEstadoPartida,
  onAccionJuego,
  onError
}) {
  let peer = null;
  let esHost = false;
  let miId = null;
  let conexionHost = null;
  const clientes = new Map(); // peerId -> conn

  const generarCodigo = () => Math.random().toString(36).substring(2, 6).toUpperCase();

  function difundirLobby(estadoLobby) {
    if (!esHost) return;
    onEstadoLobby(estadoLobby);
    clientes.forEach((conn) => {
      if (conn.open) conn.send({ tipo: "ESTADO_LOBBY", estado: estadoLobby });
    });
  }

  function difundirInicioJuego() {
    if (!esHost) return;
    onIniciarJuego();
    clientes.forEach((conn) => {
      if (conn.open) conn.send({ tipo: "INICIAR_JUEGO" });
    });
  }

  // Envía a cada jugador únicamente su estado privado
  function difundirEstadoPartida(partida) {
    if (!esHost) return;
    onEstadoPartida(partida.obtenerEstadoParaJugador(miId));

    clientes.forEach((conn, peerId) => {
      if (conn.open) {
        conn.send({
          tipo: "ESTADO_PARTIDA",
          estado: partida.obtenerEstadoParaJugador(peerId)
        });
      }
    });
  }

  function crearSala(nombre,avatar) {
    esHost = true;
    const codigo = generarCodigo();

    return new Promise((resolve, reject) => {
      peer = new Peer(PREFIJO + codigo);

      peer.on("open", (id) => {
        miId = id;
        onJugadorEntra({ id: miId, nombre,avatar, host: true });
        resolve(codigo);
      });

      peer.on("connection", (conn) => {
        conn.on("data", (data) => {
          if (data.tipo === "UNIRSE") {
            const aceptado = onJugadorEntra({ id: conn.peer, nombre: data.nombre,avatar: data.avatar, host: false });
            if (aceptado) {
              clientes.set(conn.peer, conn);
            } else {
              conn.send({ tipo: "SALA_LLENA" });
              setTimeout(() => conn.close(), 300);
            }
          }
          if (data.tipo === "PEDIR_CAMBIO_EQUIPO") {
            onPedidoCambioEquipo(conn.peer);
          }
          if (data.tipo === "ACCION_JUEGO") {
            onAccionJuego(conn.peer, data.accion);
          }
        });

        conn.on("close", () => {
          clientes.delete(conn.peer);
          onJugadorSale(conn.peer);
        });
      });

      peer.on("error", (err) => { onError(err.message); reject(err); });
    });
  }

  function unirseASala(nombre,avatar, codigo) {
    esHost = false;
    const codigoLimpio = codigo.trim().toUpperCase();

    return new Promise((resolve, reject) => {
      peer = new Peer();

      peer.on("open", (id) => {
        miId = id;
        conexionHost = peer.connect(PREFIJO + codigoLimpio, { reliable: true });

        const timeout = setTimeout(() => {
          if (!conexionHost.open) onError("No se encontró la sala " + codigoLimpio);
        }, 8000);

        conexionHost.on("open", () => {
          clearTimeout(timeout);
          conexionHost.send({ tipo: "UNIRSE", nombre, avatar });
          resolve(codigoLimpio);
        });

        conexionHost.on("data", (data) => {
          if (data.tipo === "ESTADO_LOBBY") onEstadoLobby(data.estado);
          if (data.tipo === "INICIAR_JUEGO") onIniciarJuego();
          if (data.tipo === "ESTADO_PARTIDA") onEstadoPartida(data.estado);
          if (data.tipo === "SALA_LLENA") onError("La sala ya está completa.");
        });

        conexionHost.on("error", (err) => { clearTimeout(timeout); onError(err.message); reject(err); });
      });

      peer.on("error", (err) => { onError(err.message); reject(err); });
    });
  }

  function pedirCambioEquipo() {
    if (esHost) onPedidoCambioEquipo(miId);
    else if (conexionHost?.open) conexionHost.send({ tipo: "PEDIR_CAMBIO_EQUIPO" });
  }

  function enviarAccionJuego(accion) {
    if (esHost) onAccionJuego(miId, accion);
    else if (conexionHost?.open) conexionHost.send({ tipo: "ACCION_JUEGO", accion });
  }

  return {
    crearSala,
    unirseASala,
    pedirCambioEquipo,
    difundirLobby,
    difundirInicioJuego,
    difundirEstadoPartida,
    enviarAccionJuego,
    obtenerMiId: () => miId,
    soyHost: () => esHost
  };
}
