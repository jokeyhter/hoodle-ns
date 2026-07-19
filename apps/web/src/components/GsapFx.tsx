'use client';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { usePathname } from 'next/navigation';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/**
 * Global GSAP layer:
 *  - magnetic buttons (.btn drifts toward the cursor, springs back on leave)
 *  - panels rise in with a blur-dissolve as they enter the viewport
 *  - section headings get a subtle scrubbed parallax
 */
export default function GsapFx() {
  const pathname = usePathname();

  useGSAP(
    () => {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

      // ── magnetic buttons ────────────────────────────────────────────────
      if (fine) {
        gsap.utils.toArray<HTMLElement>('.btn').forEach((el) => {
          const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3.out' });
          const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3.out' });
          const onMove = (e: MouseEvent) => {
            const r = el.getBoundingClientRect();
            xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
            yTo((e.clientY - (r.top + r.height / 2)) * 0.32);
          };
          const onLeave = () => {
            gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.35)' });
          };
          el.addEventListener('mousemove', onMove);
          el.addEventListener('mouseleave', onLeave);
        });
      }

      // ── panels: blur-dissolve rise on enter ────────────────────────────
      ScrollTrigger.batch('.panel', {
        start: 'top 92%',
        once: true,
        onEnter: (batch) =>
          gsap.fromTo(
            batch,
            { y: 30, autoAlpha: 0, filter: 'blur(8px)' },
            {
              y: 0,
              autoAlpha: 1,
              filter: 'blur(0px)',
              duration: 0.9,
              ease: 'expo.out',
              stagger: 0.07,
              overwrite: true,
              clearProps: 'filter',
            },
          ),
      });

      // ── heading parallax (scrubbed) ────────────────────────────────────
      gsap.utils.toArray<HTMLElement>('section h2').forEach((h) => {
        gsap.fromTo(
          h,
          { yPercent: 24 },
          {
            yPercent: -8,
            ease: 'none',
            scrollTrigger: { trigger: h, start: 'top 100%', end: 'top 30%', scrub: 0.6 },
          },
        );
      });
    },
    { dependencies: [pathname], revertOnUpdate: true },
  );

  return null;
}
