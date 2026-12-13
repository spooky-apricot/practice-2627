const canvas = document.querySelector('.gravity-grid');
const cursorRing = document.querySelector('.cursor-ring');

if (canvas) {
  const context = canvas.getContext('2d');
  const finePointer = window.matchMedia('(pointer: fine)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const interactiveSelector = 'a, button, input, textarea, select, summary, [role="button"], [tabindex]:not([tabindex="-1"])';

  let width = 0;
  let height = 0;
  let cursor = { x: window.innerWidth * 0.75, y: window.innerHeight * 0.5 };
  let target = { ...cursor };
  let active = false;
  let ringVisible = false;
  let ringPosition = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  let ringTarget = { ...ringPosition };
  let resizeFrame = 0;

  function resize() {
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * scale;
    canvas.height = height * scale;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(scale, 0, 0, scale, 0, 0);
  }

  function warpPoint(x, y) {
    if (!active) return { x, y };

    const dx = cursor.x - x;
    const dy = cursor.y - y;
    const distance = Math.hypot(dx, dy);
    const radius = Math.min(width, height) * 0.58;

    if (distance >= radius) return { x, y };

    const pull = Math.pow(1 - distance / radius, 2) * 16;
    return {
      x: x + (dx / Math.max(distance, 1)) * pull,
      y: y + (dy / Math.max(distance, 1)) * pull
    };
  }

  function drawLine(startX, startY, endX, endY) {
    context.beginPath();
    context.moveTo(startX, startY);

    const steps = 18;
    for (let index = 1; index <= steps; index += 1) {
      const progress = index / steps;
      const x = startX + (endX - startX) * progress;
      const y = startY + (endY - startY) * progress;
      const point = warpPoint(x, y);
      context.lineTo(point.x, point.y);
    }

    context.stroke();
  }

  function draw() {
    context.clearRect(0, 0, width, height);

    context.strokeStyle = 'rgba(29, 233, 255, 0.065)';
    context.lineWidth = 1;

    const spacing = 56;
    for (let x = spacing; x < width; x += spacing) {
      drawLine(x, 0, x, height);
    }

    for (let y = spacing; y < height; y += spacing) {
      drawLine(0, y, width, y);
    }

    if (active && !reduceMotion.matches) {
      cursor.x += (target.x - cursor.x) * 0.05;
      cursor.y += (target.y - cursor.y) * 0.05;
    }

    if (!reduceMotion.matches && !document.hidden) {
      requestAnimationFrame(draw);
    }
  }

  function updateRing() {
    ringPosition.x += (ringTarget.x - ringPosition.x) * (reduceMotion.matches ? 1 : 0.18);
    ringPosition.y += (ringTarget.y - ringPosition.y) * (reduceMotion.matches ? 1 : 0.18);

    cursorRing.style.transform = `translate3d(${ringPosition.x}px, ${ringPosition.y}px, 0) translate(-50%, -50%)`;

    if (!reduceMotion.matches && !document.hidden) {
      requestAnimationFrame(updateRing);
    }
  }

  window.addEventListener('resize', () => {
    window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(resize);
  });
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    target.x = event.clientX;
    target.y = event.clientY;
    active = true;

    if (reduceMotion.matches) {
      cursor = { ...target };
      draw();
    }

    if (finePointer.matches) {
      ringTarget = { x: event.clientX, y: event.clientY };
      ringVisible = true;
      cursorRing.classList.add('is-visible');

      if (reduceMotion.matches) {
        ringPosition = { ...ringTarget };
        updateRing();
      }
    }
  });

  document.documentElement.addEventListener('mouseleave', () => {
    active = false;
    if (reduceMotion.matches) draw();

    ringVisible = false;
    cursorRing.classList.remove('is-visible');
  });

  document.addEventListener('pointerover', (event) => {
    const interactive = event.target.closest?.(interactiveSelector);
    cursorRing.classList.toggle('is-active', Boolean(interactive));
  });

  document.addEventListener('pointerdown', () => {
    cursorRing.classList.add('is-pressed');
  });

  document.addEventListener('pointerup', () => {
    cursorRing.classList.remove('is-pressed');
  });

  resize();
  draw();
  if (!reduceMotion.matches) updateRing();
}
