/** Hace volar una copia de la foto hasta el botón del carrito y lo hace rebotar al llegar. */
export function volarAlCarrito(foto: HTMLImageElement | null | undefined) {
  const carrito = document.querySelector<HTMLElement>("[data-carrito]");
  if (!carrito || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const rebote = () =>
    carrito.animate(
      [{ scale: "1" }, { scale: "1.22", rotate: "-6deg" }, { scale: "0.94", rotate: "4deg" }, { scale: "1" }],
      { duration: 450, easing: "ease-out" },
    );
  if (!foto) {
    rebote();
    return;
  }

  const a = foto.getBoundingClientRect();
  const b = carrito.getBoundingClientRect();
  const lado = Math.min(a.width, a.height, 200);
  const x = a.left + (a.width - lado) / 2;
  const y = a.top + (a.height - lado) / 2;
  const dx = b.left + b.width / 2 - (x + lado / 2);
  const dy = b.top + b.height / 2 - (y + lado / 2);

  const copia = document.createElement("img");
  copia.src = foto.currentSrc || foto.src;
  copia.alt = "";
  copia.className = "volador";
  copia.style.cssText = `left:${x}px;top:${y}px;width:${lado}px;height:${lado}px`;
  document.body.append(copia);

  // Primero se levanta un poco y luego cae en curva dentro del carrito.
  const vuelo = copia.animate(
    [
      { transform: "none", opacity: 1, easing: "ease-out" },
      { transform: "translateY(-24px) scale(0.9)", opacity: 1, offset: 0.2, easing: "ease-in-out" },
      { transform: `translate(${dx * 0.6}px, ${dy * 0.8 - 40}px) scale(0.45) rotate(10deg)`, opacity: 1, offset: 0.7, easing: "ease-in" },
      { transform: `translate(${dx}px, ${dy}px) scale(0.1) rotate(20deg)`, opacity: 0.4 },
    ],
    { duration: 850 },
  );
  vuelo.onfinish = () => {
    copia.remove();
    rebote();
  };
  vuelo.oncancel = () => copia.remove();
}
