// Animated star field canvas background

(function() {
  const canvas = document.getElementById('star-field');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let stars = [];
  let mouseX = 0;
  let mouseY = 0;
  let animationId;

  const STAR_COUNT = 300;
  const MAX_SIZE = 2;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function createStars() {
    stars = [];
    for (let i = 0; i < STAR_COUNT; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * MAX_SIZE + 0.5,
        opacity: Math.random() * 0.7 + 0.3,
        twinkleSpeed: Math.random() * 0.02 + 0.005,
        twinkleOffset: Math.random() * Math.PI * 2,
        parallaxFactor: Math.random() * 0.3 + 0.1
      });
    }
  }

  function draw(time) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const dx = (mouseX - centerX) / centerX;
    const dy = (mouseY - centerY) / centerY;

    for (const star of stars) {
      const twinkle = Math.sin(time * star.twinkleSpeed + star.twinkleOffset);
      const opacity = star.opacity * (0.6 + 0.4 * twinkle);

      const px = star.x + dx * star.parallaxFactor * 15;
      const py = star.y + dy * star.parallaxFactor * 15;

      ctx.beginPath();
      ctx.arc(px, py, star.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(230, 237, 243, ${opacity})`;
      ctx.fill();

      // Add a subtle glow to larger stars
      if (star.size > 1.3) {
        ctx.beginPath();
        ctx.arc(px, py, star.size * 3, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(230, 237, 243, ${opacity * 0.08})`;
        ctx.fill();
      }
    }

    animationId = requestAnimationFrame(draw);
  }

  function init() {
    resize();
    createStars();
    animationId = requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => {
    resize();
    createStars();
  });

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  // Reduce animation when tab is not visible
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(animationId);
    } else {
      animationId = requestAnimationFrame(draw);
    }
  });

  init();
})();
