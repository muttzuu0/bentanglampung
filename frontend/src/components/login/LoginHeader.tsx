import { motion } from 'framer-motion';

export function LoginHeader({ title = 'Masuk Administrator' }: { title?: string }) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.1 }}
      className="mb-6 text-center"
    >
      <h2 className="text-[13px] font-medium tracking-[0.1em] text-white/60 uppercase">
        {title}
      </h2>
    </motion.header>
  );
}
