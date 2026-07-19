'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { WordRotate } from '@/components/ui/word-rotate';

gsap.registerPlugin(SplitText, useGSAP);

/**
 * Hero headline: line one cascades in per-character with GSAP SplitText
 * (masked rise), line two rotates through agent archetypes via the Magic UI
 * WordRotate component.
 */
export default function HeroTitle() {
  const lineRef = useRef<HTMLSpanElement>(null);

  useGSAP(() => {
    if (!lineRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const split = new SplitText(lineRef.current, { type: 'chars', mask: 'chars' });
    gsap.from(split.chars, {
      yPercent: 115,
      opacity: 0.001,
      duration: 1.15,
      ease: 'expo.out',
      stagger: 0.028,
      delay: 0.15,
    });
    return () => split.revert();
  });

  return (
    <h1
      style={{
        fontSize: 'clamp(40px, 7vw, 84px)',
        marginTop: 18,
        lineHeight: 1.02,
      }}
    >
      <span ref={lineRef} style={{ display: 'block' }}>
        A ticker symbol for
      </span>
      <WordRotate
        words={['every agent.', 'every oracle.', 'every executor.', 'every trader.']}
        duration={2600}
        className="text-accent-gradient"
        motionProps={{
          initial: { opacity: 0, y: 26, filter: 'blur(6px)' },
          animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
          exit: { opacity: 0, y: -26, filter: 'blur(6px)' },
          transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
        }}
      />
    </h1>
  );
}
