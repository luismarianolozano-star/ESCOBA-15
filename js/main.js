import { crearRed } from "./red.js";
import { crearPartidaEscoba } from "./partidaEscoba.js";
import { crearMesaEscobaUI } from "./mesaEscobaUI.js";
import { AVATARES_BASE, procesarFotoArchivo, guardarAvatarPreset, obtenerAvatarGuardado } from "./avatares.js";

const $ = (id) => document.getElementById(id);

let maxJugadores = 2;
let modoParejas = false;
let puntosMeta = 15;
let avatarActual = obtenerAvatarGuardado();
let jugadoresSala = [];
let partida = null;

document.getElementById("btn-volver-portal").onclick = (e) => {
  const enJuego = document.getElementById("pantalla-inicio").classList.contains("oculto");
  if (enJuego && !confirm("¿Seguro que querés salir de la partida y volver al menú de juegos?")) {
    e.preventDefault();
  }
};

const mesaUI = crearMesaEscobaUI({
  onAccion(accion) {
    red.enviarAccionJuego(accion);
  }
});

const red = crearRed({
  onJugadorEntra(jugador) {
    if (jugadoresSala.length >= maxJugadores) return false;
    const eq1 = jugadoresSala.filter((j) => j.equipo === 1).length;
    const eq2 = jugadoresSala.filter((j) => j.equipo === 2).length;
    jugadoresSala.push({ ...jugador, equipo: eq1 <= eq2 ? 1 : 2 });
    red.difundirLobby({ maxJugadores, modoParejas, puntosMeta, jugadores: jugadoresSala });
    return true;
  },
  onJugadorSale(id) {
    jugadoresSala = jugadoresSala.filter((j) => j.id !== id);
    red.difundirLobby({ maxJugadores, modoParejas, puntosMeta, jugadores: jugadoresSala });
  },
  onPedidoCambioEquipo(id) {
    const j = jugadoresSala.find((x) => x.id === id);
    if (!j || !modoParejas) return;
    const dest = j.equipo === 1 ? 2 : 1;
    if (jugadoresSala.filter((x) => x.equipo === dest).length < 2) {
      j.equipo = dest;
      red.difundirLobby({ maxJugadores, modoParejas, puntosMeta, jugadores: jugadoresSala });
    }
  },
  onEstadoLobby(estado) {
    renderizarLobby(estado);
  },
  onIniciarJuego() {
    $("pantalla-lobby").classList.add("oculto");
    $("pantalla-mesa").classList.remove("oculto");
  },
  onEstadoPartida(estadoPartida) {
    mesaUI.renderizar(estadoPartida, red.obtenerMiId());
  },
  onAccionJuego(playerId, accion) {
    if (partida && partida.procesarAccion(playerId, accion)) {
      red.difundirEstadoPartida(partida);
    }
  },
  onError(msg) {
    alert(msg);
  }
});

// --- Avatares ---
function renderAvatar(av, grande = false) {
  const inner = av.startsWith("data:image") ? `<img src="${av}" />` : av;
  return `<div class="avatar-circulo ${grande ? "grande" : ""}">${inner}</div>`;
}
function actualizarPreview() {
  $("preview-avatar").outerHTML = renderAvatar(avatarActual, true).replace('class="avatar-circulo', 'id="preview-avatar" class="avatar-circulo');
}
$("lista-presets").innerHTML = AVATARES_BASE.map((a) => `<button type="button" class="btn-preset" data-e="${a.emoji}">${a.emoji}</button>`).join("");
$("lista-presets").querySelectorAll(".btn-preset").forEach((b) => {
  b.onclick = () => { avatarActual = guardarAvatarPreset(b.dataset.e); actualizarPreview(); };
});
$("input-foto").onchange = async (e) => {
  if (e.target.files[0]) { avatarActual = await procesarFotoArchivo(e.target.files[0]); actualizarPreview(); }
};
actualizarPreview();

// --- Selectores Menú ---
$("selector-modo").querySelectorAll(".opcion").forEach((btn) => {
  btn.onclick = () => {
    $("selector-modo").querySelectorAll(".opcion").forEach((b) => b.classList.remove("activa"));
    btn.classList.add("activa");
    const [cant, modo] = btn.dataset.valor.split("-");
    maxJugadores = Number(cant);
    modoParejas = modo === "parejas";
  };
});

$("selector-puntos").querySelectorAll(".opcion").forEach((btn) => {
  btn.onclick = () => {
    $("selector-puntos").querySelectorAll(".opcion").forEach((b) => b.classList.remove("activa"));
    btn.classList.add("activa");
    puntosMeta = Number(btn.dataset.valor);
  };
});

$("btn-abrir-crear").onclick = () => { $("menu-principal").classList.add("oculto"); $("panel-crear").classList.remove("oculto"); };
$("btn-volver-crear").onclick = () => { $("panel-crear").classList.add("oculto"); $("menu-principal").classList.remove("oculto"); };
$("btn-abrir-unir").onclick = () => { $("menu-principal").classList.add("oculto"); $("panel-unir").classList.remove("oculto"); };
$("btn-volver-unir").onclick = () => { $("panel-unir").classList.add("oculto"); $("menu-principal").classList.remove("oculto"); };

$("btn-confirmar-crear").onclick = async () => {
  const nombre = $("input-nombre").value.trim();
  if (!nombre) return alert("Escribí tu nombre");
  jugadoresSala = [];
  const codigo = await red.crearSala(nombre, avatarActual);
  $("pantalla-inicio").classList.add("oculto");
  $("pantalla-lobby").classList.remove("oculto");
  $("lbl-codigo").textContent = codigo;
};

$("btn-conectar").onclick = async () => {
  const nombre = $("input-nombre").value.trim();
  const codigo = $("input-codigo").value.trim();
  if (!nombre || codigo.length < 4) return alert("Completá tu nombre y código");
  const codigoOk = await red.unirseASala(nombre, avatarActual, codigo);
  $("pantalla-inicio").classList.add("oculto");
  $("pantalla-lobby").classList.remove("oculto");
  $("lbl-codigo").textContent = codigoOk;
};

$("btn-cambiar-equipo").onclick = () => red.pedirCambioEquipo();

$("btn-empezar").onclick = () => {
  partida = crearPartidaEscoba({ jugadoresLobby: jugadoresSala, modoParejas, puntosMeta });
  red.difundirInicioJuego();
  red.difundirEstadoPartida(partida);
};

function renderizarLobby(estado) {
  $("lbl-modo-lobby").textContent = estado.modoParejas ? "2 vs 2" : `${estado.maxJugadores} Jugadores`;
  $("lbl-meta-lobby").textContent = `A ${estado.puntosMeta} Pts`;

  const pintar = (j) => `<li>${renderAvatar(j.avatar)}<span>${j.nombre}</span></li>`;

  if (estado.modoParejas) {
    $("col-equipo-2").classList.remove("oculto");
    $("btn-cambiar-equipo").classList.remove("oculto");
    $("titulo-col-1").textContent = "Equipo 1 (Nosotros)";
    $("lista-equipo-1").innerHTML = estado.jugadores.filter((j) => j.equipo === 1).map(pintar).join("");
    $("lista-equipo-2").innerHTML = estado.jugadores.filter((j) => j.equipo === 2).map(pintar).join("");
  } else {
    $("col-equipo-2").classList.add("oculto");
    $("btn-cambiar-equipo").classList.add("oculto");
    $("titulo-col-1").textContent = `Jugadores (${estado.jugadores.length}/${estado.maxJugadores})`;
    $("lista-equipo-1").innerHTML = estado.jugadores.map(pintar).join("");
  }

  if (red.soyHost()) {
    const completo = estado.jugadores.length === estado.maxJugadores;
    $("btn-empezar").classList.remove("oculto");
    $("btn-empezar").disabled = !completo;
    $("btn-empezar").textContent = completo ? "¡Empezar Escoba!" : `Esperando (${estado.jugadores.length}/${estado.maxJugadores})...`;
  }
}
