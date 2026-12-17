import { motion } from 'framer-motion';

export function LoginFooter() {
  return (
    <motion.p
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.35 }}
      className="mt-5 text-center text-xs leading-5 text-white/60"
    >
      Sistem ini hanya dapat diakses oleh pengguna yang memiliki hak akses.
    </motion.p>
  );
}
