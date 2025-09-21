import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, AlertTriangle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FeedbackAnimationProps {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  isVisible: boolean;
  onClose?: () => void;
  duration?: number;
  position?: 'top' | 'bottom' | 'center';
}

const feedbackConfig = {
  success: {
    icon: Check,
    colors: 'bg-green-500 text-white',
    borderColor: 'border-green-500',
    animation: {
      scale: [1, 1.1, 1],
      rotate: [0, 5, -5, 0]
    }
  },
  error: {
    icon: X,
    colors: 'bg-red-500 text-white',
    borderColor: 'border-red-500',
    animation: {
      x: [-10, 10, -10, 10, 0]
    }
  },
  warning: {
    icon: AlertTriangle,
    colors: 'bg-yellow-500 text-white',
    borderColor: 'border-yellow-500',
    animation: {
      scale: [1, 1.05, 1],
      rotate: [0, 2, -2, 0]
    }
  },
  info: {
    icon: Info,
    colors: 'bg-blue-500 text-white',
    borderColor: 'border-blue-500',
    animation: {
      y: [-5, 5, -5, 5, 0]
    }
  }
};

export const FeedbackToast: React.FC<FeedbackAnimationProps> = ({
  type,
  message,
  isVisible,
  onClose,
  duration = 3000,
  position = 'top'
}) => {
  const config = feedbackConfig[type];
  const Icon = config.icon;

  React.useEffect(() => {
    if (isVisible && onClose && duration > 0) {
      const timer = setTimeout(onClose, duration);
      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose, duration]);

  const positionClasses = {
    top: 'top-4',
    bottom: 'bottom-4',
    center: 'top-1/2 -translate-y-1/2'
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className={cn(
            'fixed right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg backdrop-blur-sm',
            config.colors,
            positionClasses[position]
          )}
          initial={{ opacity: 0, x: 100, scale: 0.8 }}
          animate={{ 
            opacity: 1, 
            x: 0, 
            scale: 1,
            ...config.animation
          }}
          exit={{ opacity: 0, x: 100, scale: 0.8 }}
          transition={{ 
            duration: 0.4, 
            ease: 'easeOut',
            ...((type === 'success' || type === 'error') && {
              animation: { duration: 0.5, ease: 'easeInOut' }
            })
          }}
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.1, duration: 0.3, ease: 'backOut' }}
          >
            <Icon className="h-5 w-5" />
          </motion.div>
          
          <span className="font-medium">{message}</span>
          
          {onClose && (
            <motion.button
              onClick={onClose}
              className="ml-2 p-1 rounded-full hover:bg-white/20 transition-colors"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <X className="h-4 w-4" />
            </motion.button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Success checkmark animation
export const SuccessCheckmark: React.FC<{
  isVisible: boolean;
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}> = ({ isVisible, size = 'md', color = 'text-green-500' }) => {
  const sizeClasses = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className={cn('flex items-center justify-center', sizeClasses[size])}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          exit={{ scale: 0 }}
          transition={{ duration: 0.3, ease: 'backOut' }}
        >
          <motion.div
            className={cn('rounded-full bg-green-100 p-2', color)}
            animate={{
              scale: [1, 1.2, 1],
              rotate: [0, 10, -10, 0]
            }}
            transition={{ duration: 0.6, ease: 'easeInOut' }}
          >
            <motion.div
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
            >
              <Check className={cn('h-full w-full', color)} />
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Error shake animation
export const ErrorShake: React.FC<{
  children: React.ReactNode;
  trigger: boolean;
  intensity?: number;
}> = ({ children, trigger, intensity = 10 }) => {
  return (
    <motion.div
      animate={trigger ? {
        x: [-intensity, intensity, -intensity, intensity, 0],
        transition: { duration: 0.4, ease: 'easeInOut' }
      } : {}}
    >
      {children}
    </motion.div>
  );
};

// Floating action feedback
export const FloatingFeedback: React.FC<{
  isVisible: boolean;
  type: 'like' | 'dislike' | 'save' | 'share';
  position: { x: number; y: number };
}> = ({ isVisible, type, position }) => {
  const feedbackIcons = {
    like: '👍',
    dislike: '👎',
    save: '💾',
    share: '🔗'
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className="fixed z-50 pointer-events-none text-2xl"
          style={{ left: position.x, top: position.y }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{ 
            opacity: 1, 
            scale: [0, 1.2, 1],
            y: [-20, -40],
          }}
          exit={{ opacity: 0, scale: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        >
          {feedbackIcons[type]}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

// Progress celebration
export const ProgressCelebration: React.FC<{
  isVisible: boolean;
  progress: number;
}> = ({ isVisible, progress }) => {
  const isMilestone = progress % 25 === 0 && progress > 0;

  return (
    <AnimatePresence>
      {isVisible && isMilestone && (
        <motion.div
          className="fixed inset-0 pointer-events-none z-40"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Confetti particles */}
          {Array.from({ length: 20 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-gradient-to-r from-yellow-400 to-orange-500 rounded"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
              }}
              animate={{
                y: [0, -100, 100],
                x: [0, Math.random() * 200 - 100],
                rotate: [0, 360],
                scale: [1, 0]
              }}
              transition={{
                duration: 2,
                delay: i * 0.1,
                ease: 'easeOut'
              }}
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
};