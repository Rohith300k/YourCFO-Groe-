import React from 'react';
import { motion } from 'framer-motion';
import { useButtonInteractions } from '@/hooks/use-micro-interactions';
import { Button, ButtonProps } from '@/components/ui/button';
import { Loader2, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InteractiveButtonProps extends ButtonProps {
  isLoading?: boolean;
  showSuccess?: boolean;
  successDuration?: number;
  microAnimations?: boolean;
  rippleEffect?: boolean;
}

export const InteractiveButton = React.forwardRef<
  HTMLButtonElement,
  InteractiveButtonProps
>(({
  children,
  className,
  isLoading = false,
  showSuccess = false,
  successDuration = 2000,
  microAnimations = true,
  rippleEffect = true,
  onClick,
  disabled,
  ...props
}, ref) => {
  const {
    buttonState,
    controls,
    onHover,
    onPress,
    onRelease,
    showSuccess: triggerSuccess,
    setLoading
  } = useButtonInteractions();

  const [ripples, setRipples] = React.useState<Array<{ id: number; x: number; y: number }>>([]);

  React.useEffect(() => {
    setLoading(isLoading);
  }, [isLoading, setLoading]);

  React.useEffect(() => {
    if (showSuccess) {
      triggerSuccess();
    }
  }, [showSuccess, triggerSuccess]);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || isLoading) return;

    // Create ripple effect
    if (rippleEffect) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const newRipple = { id: Date.now(), x, y };
      
      setRipples(prev => [...prev, newRipple]);
      
      // Remove ripple after animation
      setTimeout(() => {
        setRipples(prev => prev.filter(ripple => ripple.id !== newRipple.id));
      }, 600);
    }

    onClick?.(e);
  };

  const buttonContent = () => {
    if (buttonState === 'loading' || isLoading) {
      return (
        <motion.div
          className="flex items-center gap-2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
        >
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading...</span>
        </motion.div>
      );
    }

    if (buttonState === 'success' || showSuccess) {
      return (
        <motion.div
          className="flex items-center gap-2"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
        >
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.1, duration: 0.3, ease: 'backOut' }}
          >
            <Check className="h-4 w-4 text-green-600" />
          </motion.div>
          <span>Success!</span>
        </motion.div>
      );
    }

    return children;
  };

  return (
    <motion.div
      animate={microAnimations ? controls : undefined}
      whileHover={microAnimations ? { scale: 1.02, y: -1 } : undefined}
      whileTap={microAnimations ? { scale: 0.98 } : undefined}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="relative overflow-hidden"
    >
      <Button
        ref={ref}
        className={cn(
          'relative transition-all duration-200',
          'hover:shadow-lg focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50',
          buttonState === 'success' && 'bg-green-600 hover:bg-green-700',
          className
        )}
        onClick={handleClick}
        onMouseEnter={microAnimations ? onHover : undefined}
        onMouseDown={microAnimations ? onPress : undefined}
        onMouseUp={microAnimations ? onRelease : undefined}
        onMouseLeave={microAnimations ? onRelease : undefined}
        disabled={disabled || isLoading}
        {...props}
      >
        {/* Ripple effects */}
        {ripples.map(ripple => (
          <motion.span
            key={ripple.id}
            className="absolute rounded-full bg-white/30 pointer-events-none"
            style={{
              left: ripple.x - 20,
              top: ripple.y - 20,
              width: 40,
              height: 40,
            }}
            initial={{ scale: 0, opacity: 1 }}
            animate={{ scale: 4, opacity: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        ))}
        
        {/* Button content */}
        <motion.div
          key={buttonState}
          layout
          transition={{ duration: 0.2 }}
        >
          {buttonContent()}
        </motion.div>
      </Button>
    </motion.div>
  );
});

InteractiveButton.displayName = 'InteractiveButton';