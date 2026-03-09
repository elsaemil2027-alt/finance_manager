const searchInput = document.getElementById("txSearch");
const txTable = document.getElementById("transactionsTable");
const progressFills = document.querySelectorAll(".progress-fill[data-width]");

progressFills.forEach((fill) => {
  const width = Number(fill.dataset.width || 0);
  const clamped = Math.max(0, Math.min(100, width));
  fill.style.width = `${clamped}%`;
});

if (searchInput && txTable) {
  searchInput.addEventListener("input", () => {
    const query = searchInput.value.trim().toLowerCase();
    const rows = txTable.querySelectorAll("tbody tr");
    rows.forEach((row) => {
      const text = row.dataset.search || "";
      row.style.display = text.includes(query) ? "" : "none";
    });
  });
}

const counters = document.querySelectorAll(".count-up");
counters.forEach((counter) => {
  const target = Number(counter.dataset.value || 0);
  const duration = 700;
  const steps = 24;
  const increment = target / steps;
  let current = 0;
  let frame = 0;

  const timer = setInterval(() => {
    frame += 1;
    current += increment;
    if (frame >= steps) {
      current = target;
      clearInterval(timer);
    }
    const formatter = new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    counter.textContent = formatter.format(current);
  }, duration / steps);
});

const tiltCards = document.querySelectorAll(".tilt");
tiltCards.forEach((card) => {
  card.addEventListener("mousemove", (event) => {
    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const rotateY = ((x / rect.width) - 0.5) * 8;
    const rotateX = (0.5 - (y / rect.height)) * 8;
    card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
  });
  card.addEventListener("mouseleave", () => {
    card.style.transform = "";
  });
});

const canvas = document.getElementById("bgCanvas");
if (canvas) {
  const ctx = canvas.getContext("2d");
  let particles = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function setup() {
    particles = Array.from({ length: 42 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 1 + Math.random() * 3,
      vx: -0.3 + Math.random() * 0.6,
      vy: -0.3 + Math.random() * 0.6
    }));
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(101, 194, 255, 0.4)";
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    });
    requestAnimationFrame(render);
  }

  resize();
  setup();
  render();
  window.addEventListener("resize", () => {
    resize();
    setup();
  });
}
