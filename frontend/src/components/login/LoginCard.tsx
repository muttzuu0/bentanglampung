import { motion } from 'framer-motion';
import { LoginHeader } from './LoginHeader';
import { LoginForm, type LoginCredentials } from './LoginForm';
import { LoginFooter } from './LoginFooter';

interface LoginCardProps {
  onSubmit: (credentials: LoginCredentials) => void;
  isLoading?: boolean;
  error?: string | null;
}

export function LoginCard({ onSubmit, isLoading, error }: LoginCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 }}
      className="w-full max-w-[352px] rounded-[24px] border border-white/10 bg-[#04357E] px-10 py-10 shadow-[0_24px_56px_rgba(2,6,23,0.36)]"
    >
      <LoginHeader />
      <LoginForm onSubmit={onSubmit} isLoading={isLoading} error={error} />
      <LoginFooter />
    </motion.div>
  );
}

export type { LoginCredentials };
