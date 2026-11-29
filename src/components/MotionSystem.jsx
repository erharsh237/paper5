import React, { useRef, useState, useEffect } from 'react';
import {
  motion,
  MotionConfig,
  useScroll,
  useTransform,
} from 'framer-motion';

export const MOTION_EASE = [0.22, 1, 0.36, 1];

export const MOTION_VIEWPORT = {
  once: false,
  amount: 0.12,
};

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 768px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  return isMobile;
}

export function MotionProvider({ children }) {
  return <MotionConfig reducedMotion="never">{children}</MotionConfig>;
}

export function FadeUp({
  children,
  className = '',
  delay = 0,
  duration = 0.85,
  y = 48,
  once = false,
  amount = 0.12,
  style,
  ...props
}) {
  const isMobile = useIsMobile();
  const offsetY = isMobile ? Math.min(Math.round(y * 0.35), 18) : y;
  const activeDuration = isMobile ? Math.min(duration, 0.5) : duration;
  const activeAmount = isMobile ? 'some' : amount;

  return (
    <motion.div
      className={className}
      style={{ willChange: 'transform', ...style }}
      initial={{ opacity: 1, y: offsetY }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount: activeAmount }}
      transition={{
        duration: activeDuration,
        delay: isMobile ? Math.min(delay, 0.06) : delay,
        ease: MOTION_EASE,
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export const ScrollReveal = FadeUp;

export function FadeLeft({
  children,
  className = '',
  delay = 0,
  duration = 0.8,
  x = -40,
  once = false,
  amount = 0.12,
  style,
  ...props
}) {
  const isMobile = useIsMobile();
  const offsetX = isMobile ? 0 : x;
  const offsetY = isMobile ? 14 : 0;
  const activeDuration = isMobile ? Math.min(duration, 0.5) : duration;
  const activeAmount = isMobile ? 'some' : amount;

  return (
    <motion.div
      className={className}
      style={{ willChange: 'transform', ...style }}
      initial={{ opacity: 1, x: offsetX, y: offsetY }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once, amount: activeAmount }}
      transition={{
        duration: activeDuration,
        delay: isMobile ? Math.min(delay, 0.06) : delay,
        ease: MOTION_EASE,
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function FadeRight({
  children,
  className = '',
  delay = 0,
  duration = 0.8,
  x = 40,
  once = false,
  amount = 0.12,
  style,
  ...props
}) {
  const isMobile = useIsMobile();
  const offsetX = isMobile ? 0 : x;
  const offsetY = isMobile ? 14 : 0;
  const activeDuration = isMobile ? Math.min(duration, 0.5) : duration;
  const activeAmount = isMobile ? 'some' : amount;

  return (
    <motion.div
      className={className}
      style={{ willChange: 'transform', ...style }}
      initial={{ opacity: 1, x: offsetX, y: offsetY }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once, amount: activeAmount }}
      transition={{
        duration: activeDuration,
        delay: isMobile ? Math.min(delay, 0.06) : delay,
        ease: MOTION_EASE,
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function ScaleReveal({
  children,
  className = '',
  delay = 0,
  duration = 0.85,
  scale = 0.94,
  y = 32,
  once = false,
  amount = 0.12,
  style,
  ...props
}) {
  const isMobile = useIsMobile();
  const offsetY = isMobile ? Math.min(Math.round(y * 0.35), 18) : y;
  const activeDuration = isMobile ? Math.min(duration, 0.5) : duration;
  const activeAmount = isMobile ? 'some' : amount;

  return (
    <motion.div
      className={className}
      style={{ willChange: 'transform', ...style }}
      initial={{
        opacity: 1,
        scale,
        y: offsetY,
      }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once, amount: activeAmount }}
      transition={{
        duration: activeDuration,
        delay: isMobile ? Math.min(delay, 0.06) : delay,
        ease: MOTION_EASE,
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function ClipReveal({
  children,
  className = '',
  delay = 0,
  duration = 0.85,
  y = 20,
  once = false,
  amount = 0.12,
  style,
  ...props
}) {
  const isMobile = useIsMobile();

  return (
    <motion.div
      className={className}
      style={{ willChange: 'transform', ...style }}
      initial={{
        opacity: 1,
        y: isMobile ? Math.round(y * 0.5) : y,
        scale: 0.97,
      }}
      whileInView={{
        opacity: 1,
        y: 0,
        scale: 1,
      }}
      viewport={{ once, amount: isMobile ? 0.04 : amount }}
      transition={{
        duration: isMobile ? Math.min(duration, 0.55) : duration,
        delay: isMobile ? Math.min(delay, 0.06) : delay,
        ease: MOTION_EASE,
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function FadeIn({
  children,
  className = '',
  delay = 0,
  duration = 0.75,
  once = false,
  amount = 0.12,
  style,
  ...props
}) {
  return (
    <motion.div
      className={className}
      style={{ willChange: 'transform', ...style }}
      initial={{ opacity: 1, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, amount }}
      transition={{
        duration,
        delay,
        ease: MOTION_EASE,
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  className = '',
  staggerDelay = 0.12,
  delayChildren = 0.04,
  once = false,
  amount = 0.1,
  style,
  ...props
}) {
  const isMobile = useIsMobile();
  const activeStagger = isMobile ? Math.min(staggerDelay, 0.06) : staggerDelay;
  const activeAmount = 'some';

  return (
    <motion.div
      className={className}
      style={style}
      initial="hidden"
      whileInView="visible"
      viewport={{ once, amount: activeAmount }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: activeStagger,
            delayChildren: isMobile ? 0.02 : delayChildren,
          },
        },
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
  y = 40,
  x = 0,
  scale = 0.96,
  duration = 0.8,
  style,
  ...props
}) {
  const isMobile = useIsMobile();
  const offsetY = isMobile ? Math.min(Math.round(y * 0.35), 16) : y;
  const offsetX = isMobile ? 0 : x;
  const activeDuration = isMobile ? Math.min(duration, 0.45) : duration;

  return (
    <motion.div
      className={className}
      style={{ willChange: 'transform', ...style }}
      variants={{
        hidden: {
          opacity: 1,
          y: offsetY,
          x: offsetX,
          scale,
        },
        visible: {
          opacity: 1,
          y: 0,
          x: 0,
          scale: 1,
          transition: {
            duration: activeDuration,
            ease: MOTION_EASE,
          },
        },
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedCard({
  children,
  className = '',
  delay = 0,
  duration = 0.8,
  y = 44,
  scale = 0.95,
  once = false,
  amount = 0.12,
  hoverY = -4,
  style,
  ...props
}) {
  const isMobile = useIsMobile();
  const offsetY = isMobile ? Math.round(y * 0.5) : y;

  return (
    <motion.div
      className={className}
      style={{ willChange: 'transform', ...style }}
      initial={{
        opacity: 1,
        y: offsetY,
        scale,
      }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: hoverY }}
      viewport={{ once, amount: isMobile ? 0.04 : amount }}
      transition={{
        duration: isMobile ? Math.min(duration, 0.5) : duration,
        delay,
        ease: MOTION_EASE,
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function ScrollParallax({
  children,
  className = '',
  yRange = [-30, 30],
  scaleRange,
  opacityRange,
  offset = ['start end', 'end start'],
  style,
  ...props
}) {
  const ref = useRef(null);
  const isMobile = useIsMobile();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset,
  });

  const activeYRange = isMobile
    ? [Math.round(yRange[0] * 0.45), Math.round(yRange[1] * 0.45)]
    : yRange;

  const y = useTransform(scrollYProgress, [0, 1], activeYRange);
  const scale = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    scaleRange || [1, 1, 1]
  );
  const opacity = useTransform(
    scrollYProgress,
    [0, 0.25, 0.75, 1],
    opacityRange || [1, 1, 1, 1]
  );

  return (
    <div ref={ref} className={className} style={style} {...props}>
      <motion.div
        style={{
          y,
          scale: scaleRange ? scale : undefined,
          opacity: opacityRange ? opacity : undefined,
          willChange: 'transform',
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function AmbientGlow({ className = '', style }) {
  return (
    <motion.div
      aria-hidden="true"
      className={className}
      style={{ pointerEvents: 'none', ...style }}
      animate={{
        opacity: [0.35, 0.65, 0.35],
        scale: [0.98, 1.05, 0.98],
      }}
      transition={{
        duration: 8,
        repeat: Infinity,
        ease: 'easeInOut',
      }}
    />
  );
}
