"use client";

import { useEffect, useRef, type RefObject } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  opacity: number;
  color: string;
  life: number;
  maxLife: number;
}

export default function ParticleField({ heroRef }: { heroRef: RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animFrameRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const hero = heroRef.current;
    if (!canvas || !hero) return;

    // Auf Mobile komplett deaktivieren
    const isMobile = window.innerWidth < 768;
    if (isMobile) return;

    // Reduced-motion: ebenfalls deaktivieren
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let viewportWidth = window.innerWidth;
    let viewportHeight = window.innerHeight;
    let heroVisible = false;
    let lastFrameTime = 0;

    const colors = [
      "rgba(245, 158, 11,",
      "rgba(251, 191, 36,",
      "rgba(249, 115, 22,",
      "rgba(56, 189, 248,",
      "rgba(34, 211, 238,",
      "rgba(254, 243, 199,",
    ];

    const resize = () => {
      viewportWidth = window.innerWidth;
      viewportHeight = window.innerHeight;
      const pixelRatio = Math.min(window.devicePixelRatio, 1.5);
      canvas.width = Math.round(viewportWidth * pixelRatio);
      canvas.height = Math.round(viewportHeight * pixelRatio);
      canvas.style.width = `${viewportWidth}px`;
      canvas.style.height = `${viewportHeight}px`;
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const spawn = (): Particle => {
      const maxLife = 120 + Math.random() * 200;
      return {
        x: Math.random() * viewportWidth,
        y: viewportHeight + 10,
        vx: (Math.random() - 0.5) * 0.4,
        vy: -(0.3 + Math.random() * 0.7),
        size: 0.5 + Math.random() * 2.5,
        opacity: 0,
        color: colors[Math.floor(Math.random() * colors.length)],
        life: 0,
        maxLife,
      };
    };

    // Weniger initiale Partikel auf Desktop
    const initialCount = 40;
    for (let i = 0; i < initialCount; i++) {
      const p = spawn();
      p.y = Math.random() * viewportHeight;
      p.life = Math.random() * p.maxLife;
      particlesRef.current.push(p);
    }

    const animate = (timestamp: number) => {
      animFrameRef.current = 0;
      if (!heroVisible || document.hidden) return;
      const delta = lastFrameTime === 0 ? 1 : Math.min((timestamp - lastFrameTime) / (1000 / 30), 2);
      lastFrameTime = timestamp;

      ctx.clearRect(0, 0, viewportWidth, viewportHeight);

      // Spawn-Rate reduziert
      if (Math.random() < 0.25 * delta) {
        particlesRef.current.push(spawn());
      }

      particlesRef.current = particlesRef.current.filter((p) => {
        p.life += delta;
        p.x += (p.vx + Math.sin(p.life * 0.02) * 0.3) * delta;
        p.y += p.vy * delta;

        const progress = p.life / p.maxLife;
        if (progress < 0.2) {
          p.opacity = (progress / 0.2) * 0.7;
        } else if (progress > 0.8) {
          p.opacity = ((1 - progress) / 0.2) * 0.7;
        } else {
          p.opacity = 0.7;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `${p.color}${p.opacity})`;
        ctx.fill();

        return p.life < p.maxLife && p.y > -10;
      });

      animFrameRef.current = requestAnimationFrame(animate);
    };

    const syncAnimation = () => {
      if (heroVisible && !document.hidden) {
        if (!animFrameRef.current) {
          animFrameRef.current = requestAnimationFrame(animate);
        }
        return;
      }

      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = 0;
      lastFrameTime = 0;
    };

    const observer = new IntersectionObserver((entries) => {
      heroVisible = entries.some((entry) => entry.target === hero && entry.isIntersecting);
      syncAnimation();
    });

    const handleVisibilityChange = () => syncAnimation();
    observer.observe(hero);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      observer.disconnect();
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = 0;
      particlesRef.current = [];
    };
  }, [heroRef]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-10 hidden md:block"
      style={{ mixBlendMode: "screen" }}
    />
  );
}
