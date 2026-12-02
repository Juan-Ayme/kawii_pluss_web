import * as THREE from "three";

/** ¿Este equipo puede dibujar 3D? Algunos Android antiguos, PCs con la aceleración gráfica
 *  apagada o navegadores de oficina no tienen WebGL. */
export function hayWebgl(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") ?? canvas.getContext("webgl");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext(); // liberar el contexto de prueba
    return true;
  } catch {
    return false;
  }
}

/** Renderer de las escenas 3D, más liviano en celulares y tablets. Devuelve null si WebGL falla. */
export function crearRenderer(): THREE.WebGLRenderer | null {
  const dpr = window.devicePixelRatio || 1;
  const tactil = window.matchMedia("(pointer: coarse)").matches;
  try {
    const renderer = new THREE.WebGLRenderer({
      // En pantallas de alta densidad los bordes ya se ven finos: el suavizado solo gasta batería
      antialias: dpr < 2,
      alpha: true,
      powerPreference: tactil ? "low-power" : "default",
    });
    renderer.setPixelRatio(Math.min(dpr, tactil ? 1.5 : 2));
    return renderer;
  } catch {
    return null;
  }
}
