const PALOS = ["espada", "basto", "oro", "copa"];
const NUMEROS = Array.of(1, 2, 3, 4, 5, 6, 7, 10, 11, 12);

// Valor para sumar 15 en la Escoba: Sota(10)=8, Caballo(11)=9, Rey(12)=10
function obtenerValorEscoba(numero) {
  if (numero === 10) return 8;
  if (numero === 11) return 9;
  if (numero === 12) return 10;
  return numero;
}

// Valor oficial de la "Setenta" (Primera) por número de carta
function obtenerValorSetenta(numero) {
  const tabla = {
    7: 21,
    6: 18,
    1: 16,
    5: 15,
    4: 14,
    3: 13,
    2: 12,
    10: 10,
    11: 10,
    12: 10
  };
  return tabla[numero] || 0;
}

export function crearMazoEscoba() {
  const cartas = [];

  for (const palo of PALOS) {
    for (const numero of NUMEROS) {
      cartas.push({
        id: `${numero}-${palo}`,
        numero,
        palo,
        valor: obtenerValorEscoba(numero),
        valorSetenta: obtenerValorSetenta(numero)
      });
    }
  }

  // Mezcla Fisher-Yates
  for (let i = cartas.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cartas[i], cartas[j]] = [cartas[j], cartas[i]];
  }

  return {
    sacar(cantidad) {
      return cartas.splice(0, cantidad);
    },
    quedan() {
      return cartas.length;
    }
  };
}

// Calcula el puntaje de Setenta de un pozo de cartas (mejor carta de cada palo; requiere tener al menos 1 de cada palo)
export function calcularPuntajeSetenta(pozoCartas) {
  let total = 0;
  for (const palo of PALOS) {
    const delPalo = pozoCartas.filter((c) => c.palo === palo);
    if (delPalo.length === 0) return 0; // Si le falta un palo, no tiene Setenta
    total += Math.max(...delPalo.map((c) => c.valorSetenta));
  }
  return total;
}

// Evalúa todos los puntos de la ronda entre los participantes (jugadores o equipos)
// participantes = [{ id, nombre, pozo: [...cartas], escobas: number }]
export function calcularPuntosRonda(participantes) {
  const resumen = participantes.map((p) => ({
    id: p.id,
    nombre: p.nombre,
    puntosGanados: p.escobas, // Las escobas ya valen 1 punto c/u
    detalles: p.escobas > 0 ? [`${p.escobas} ${p.escobas === 1 ? "Escoba" : "Escobas"}`] : [],
    cantCartas: p.pozo.length,
    cantOros: p.pozo.filter((c) => c.palo === "oro").length,
    tieneSieteOro: p.pozo.some((c) => c.numero === 7 && c.palo === "oro"),
    puntajeSetenta: calcularPuntajeSetenta(p.pozo)
  }));

  // 1. Siete de Oro (Velo): +1 punto
  const duenoVelo = resumen.find((r) => r.tieneSieteOro);
  if (duenoVelo) {
    duenoVelo.puntosGanados += 1;
    duenoVelo.detalles.push("7 de Oro (+1)");
  }

  // 2. Mayoría de Cartas: +1 punto (solo si hay ganador único sin empate)
  const maxCartas = Math.max(...resumen.map((r) => r.cantCartas));
  const ganadoresCartas = resumen.filter((r) => r.cantCartas === maxCartas && maxCartas > 0);
  if (ganadoresCartas.length === 1) {
    ganadoresCartas[0].puntosGanados += 1;
    ganadoresCartas[0].detalles.push(`Mayoría de cartas (${maxCartas}) (+1)`);
  }

  // 3. Mayoría de Oros: +1 punto (solo si hay ganador único sin empate)
  const maxOros = Math.max(...resumen.map((r) => r.cantOros));
  const ganadoresOros = resumen.filter((r) => r.cantOros === maxOros && maxOros > 0);
  if (ganadoresOros.length === 1) {
    ganadoresOros[0].puntosGanados += 1;
    ganadoresOros[0].detalles.push(`Mayoría de oros (${maxOros}) (+1)`);
  }

  // 4. Setenta (Primera): +1 punto (solo si hay ganador único sin empate)
  const maxSetenta = Math.max(...resumen.map((r) => r.puntajeSetenta));
  const ganadoresSetenta = resumen.filter((r) => r.puntajeSetenta === maxSetenta && maxSetenta > 0);
  if (ganadoresSetenta.length === 1) {
    ganadoresSetenta[0].puntosGanados += 1;
    ganadoresSetenta[0].detalles.push(`Setenta (${maxSetenta} pts) (+1)`);
  }

  return resumen;
}
