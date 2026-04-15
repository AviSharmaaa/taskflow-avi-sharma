import type { Transition, Variants } from "framer-motion";

export const easeOutQuart: [number, number, number, number] = [
  0.32, 0.72, 0, 1,
];
export const easeOutExpo: [number, number, number, number] = [
  0.16, 1, 0.3, 1,
];

export const fast: Transition = { duration: 0.2, ease: easeOutQuart };
export const normal: Transition = { duration: 0.4, ease: easeOutQuart };
export const slow: Transition = { duration: 0.6, ease: easeOutExpo };

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: normal },
};

export const stagger = (delay = 0.04): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren: delay } },
});

export const pageTransition: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: normal },
  exit: { opacity: 0, transition: fast },
};

export const tapScale = {
  whileTap: { scale: 0.97 },
  transition: { duration: 0.12, ease: easeOutQuart },
};
