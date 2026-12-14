const DIBUJOS_PALO = {
  espada: `
    <svg viewBox="0 0 64 64" class="svg-palo">
      <path d="M32 4 L38 14 L35 44 L29 44 L26 14 Z" fill="#3b82f6" stroke="#1e3a8a" stroke-width="2"/>
      <rect x="20" y="44" width="24" height="5" rx="2" fill="#eab308" stroke="#854d0e" stroke-width="1.5"/>
      <rect x="29" y="49" width="6" height="10" rx="2" fill="#78350f"/>
      <circle cx="32" cy="60" r="3.5" fill="#eab308"/>
    </svg>`,
  basto: `
    <svg viewBox="0 0 64 64" class="svg-palo">
      <path d="M27 56 C25 38 24 20 28 8 C30 5 35 6 36 10 C39 22 38 40 36 56 Z" fill="#854d0e" stroke="#451a03" stroke-width="2"/>
      <path d="M26 22 L20 17 M37 28 L44 23 M26 38 L19 34" stroke="#16a34a" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="20" cy="17" r="3" fill="#22c55e"/>
      <circle cx="44" cy="23" r="3" fill="#22c55e"/>
    </svg>`,
  oro: `
    <svg viewBox="0 0 64 64" class="svg-palo">
      <circle cx="32" cy="32" r="24" fill="#facc15" stroke="#a16207" stroke-width="3"/>
      <circle cx="32" cy="32" r="17" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
      <polygon points="32,19 35,28 44,28 37,34 40,43 32,37 24,43 27,34 20,28 29,28" fill="#d97706"/>
    </svg>`,
  copa: `
    <svg viewBox="0 0 64 64" class="svg-palo">
      <path d="M18 10 H46 L43 30 C42 38 22 38 21 30 Z" fill="#dc2626" stroke="#7f1d1d" stroke-width="2"/>
      <rect x="29" y="36" width="6" height="14" fill="#eab308" stroke="#854d0e" stroke-width="1.5"/>
      <path d="M20 50 H44 L47 56 H17 Z" fill="#eab308" stroke="#854d0e" stroke-width="1.5"/>
    </svg>`
};

const TITULO_FIGURA = { 10: "SOTA", 11: "CABALLO", 12: "REY" };

export function dibujarNaipeHTML(carta, { chica = false, habilitada = false, seleccionada = false } = {}) {
  const clases = ["naipe", `palo-${carta.palo}`];
  if (chica) clases.push("chica");
  else clases.push(habilitada ? "habilitada" : "bloqueada");
  if (seleccionada) clases.push("seleccionada");

  const etiquetaCentro = TITULO_FIGURA[carta.numero] || carta.palo.toUpperCase();

  return `
    <div class="${clases.join(" ")}" data-id="${carta.id}">
      <div class="naipe-borde">
        <div class="naipe-esquina sup">
          <span>${carta.numero}</span>
        </div>
        <div class="naipe-centro">
          ${DIBUJOS_PALO[carta.palo]}
          <span class="naipe-etiqueta">${etiquetaCentro}</span>
        </div>
        <div class="naipe-esquina inf">
          <span>${carta.numero}</span>
        </div>
      </div>
    </div>
  `;
}
