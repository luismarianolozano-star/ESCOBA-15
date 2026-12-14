const STORAGE_KEY = "truco_avatar_guardado";

export const AVATARES_BASE = [
  { id: "gaucho", emoji: "🤠", label: "Gaucho" },
  { id: "mate", emoji: "🧉", label: "Matero" },
  { id: "espada", emoji: "⚔️", label: "Ancho" },
  { id: "carpincho", emoji: "🦫", label: "Carpincho" }
];

// Comprime cualquier foto o selfie a un cuadrado liviano de 120x120 px
export function procesarFotoArchivo(archivo) {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();
    lector.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const tam = 120;
        canvas.width = tam;
        canvas.height = tam;
        const ctx = canvas.getContext("2d");

        // Recorte cuadrado centrado
        const lado = Math.min(img.width, img.height);
        const sx = (img.width - lado) / 2;
        const sy = (img.height - lado) / 2;

        ctx.drawImage(img, sx, sy, lado, lado, 0, 0, tam, tam);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
        localStorage.setItem(STORAGE_KEY, dataUrl);
        resolve(dataUrl);
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    lector.onerror = reject;
    lector.readAsDataURL(archivo);
  });
}

export function guardarAvatarPreset(emoji) {
  localStorage.setItem(STORAGE_KEY, emoji);
  return emoji;
}

export function obtenerAvatarGuardado() {
  return localStorage.getItem(STORAGE_KEY) || "🤠";
}
