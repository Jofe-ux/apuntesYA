"use client";

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";

/**
 * Hace aparecer su contenido (sube y se desvanece hacia adentro) cuando entra en pantalla al hacer scroll.
 * Sin JavaScript, o con "reducir movimiento" activado, el contenido se ve de inmediato (ver globals.css).
 * `delay` (0, 1, 2…) escalona varios elementos que aparecen juntos.
 */
export function Reveal({
  children,
  delay = 0,
  className = "",
  as,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: ElementType;
}) {
  const ref = useRef<HTMLElement>(null);
  const Tag = (as ?? "div") as ElementType;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") return void el.classList.add("in");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.classList.add("in");
        io.disconnect();
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag ref={ref} className={`reveal ${className}`} style={{ ["--d" as string]: delay } as CSSProperties}>
      {children}
    </Tag>
  );
}
