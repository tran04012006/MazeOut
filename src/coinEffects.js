function center(element) {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

export function createCoinDisplay(walletElement, initialBalance) {
  const label = walletElement.querySelector("#coin-balance");
  const icon = walletElement.querySelector(".coin");
  label.textContent = initialBalance;
  let counterFrame;

  async function transfer(from, to, balance) {
    cancelAnimationFrame(counterFrame);
    if (!icon.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      label.textContent = balance;
      return;
    }

    const start = center(from);
    const end = center(to);
    const duration = 600;
    const stagger = 60;
    const flights = [-1, 0, 1].map((side, index) => {
      const coin = icon.cloneNode();
      coin.classList.add("flying-coin");
      document.body.append(coin);
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const frames = Array.from({ length: 17 }, (_, step) => {
        const t = step / 16;
        const arc = Math.sin(Math.PI * t);
        const x = start.x + dx * t + arc * side * 42;
        const y = start.y + dy * t - arc * 48;
        return {
          transform: `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${360 * t}deg) scale(${0.8 + arc * 0.55})`,
          opacity: Math.min(1, t * 10, (1 - t) * 12),
        };
      });
      const animation = coin.animate(frames, {
        duration,
        delay: index * stagger,
        easing: "ease-in-out",
        fill: "both",
      });
      return animation.finished.finally(() => coin.remove());
    });

    const before = Number(label.textContent);
    const started = performance.now();
    function count(now) {
      const progress = Math.min(1, Math.max(0, (now - started) / duration));
      label.textContent = Math.round(before + (balance - before) * progress);
      if (progress < 1) counterFrame = requestAnimationFrame(count);
    }
    counterFrame = requestAnimationFrame(count);
    // A cancelled decorative animation must not prevent the next Tết level.
    await Promise.allSettled(flights);
  }

  return {
    earn: (board, balance) => transfer(board, icon, balance),
    spend: (button, balance) => transfer(icon, button, balance),
  };
}
