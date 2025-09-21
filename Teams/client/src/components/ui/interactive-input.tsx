import React from 'react';
import { motion } from 'framer-motion';
import { useFieldInteractions } from '@/hooks/use-micro-interactions';
import { Input } from '@/components/ui/input';
import { Check, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface InteractiveInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  error?: string;
  success?: boolean;
  microAnimations?: boolean;
  showValidationIcons?: boolean;
}

export const InteractiveInput = React.forwardRef<
  HTMLInputElement,
  InteractiveInputProps
>(({
  className,
  error,
  success = false,
  microAnimations = true,
  showValidationIcons = true,
  onFocus,
  onBlur,
  ...props
}, ref) => {
  const {
    fieldState,
    controls,
    onFocus: handleFocus,
    onBlur: handleBlur,
    showError,
    showSuccess
  } = useFieldInteractions();

  React.useEffect(() => {
    if (error) {
      showError();
    } else if (success) {
      showSuccess();
    }
  }, [error, success, showError, showSuccess]);

  const handleFocusEvent = (e: React.FocusEvent<HTMLInputElement>) => {
    if (microAnimations) handleFocus();
    onFocus?.(e);
  };

  const handleBlurEvent = (e: React.FocusEvent<HTMLInputElement>) => {
    if (microAnimations) handleBlur();
    onBlur?.(e);
  };

  return (
    <motion.div
      className="relative"
      animate={microAnimations ? controls : undefined}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <div className="relative">
        <Input
          ref={ref}
          className={cn(
            'pr-10 transition-all duration-200',
            'focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500',
            error && 'border-red-500 focus:border-red-500 focus:ring-red-500/20',
            success && 'border-green-500 focus:border-green-500 focus:ring-green-500/20',
            'hover:shadow-md focus:shadow-lg',
            className
          )}
          onFocus={handleFocusEvent}
          onBlur={handleBlurEvent}
          {...props}
        />
        
        {/* Validation icons */}
        {showValidationIcons && (
          <motion.div
            className="absolute right-3 top-1/2 -translate-y-1/2"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ 
              opacity: error || success ? 1 : 0,
              scale: error || success ? 1 : 0
            }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            {error && (
              <motion.div
                initial={{ rotate: -10 }}
                animate={{ rotate: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              >
                <AlertCircle className="h-4 w-4 text-red-500" />
              </motion.div>
            )}
            {success && !error && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3, ease: 'backOut' }}
              >
                <Check className="h-4 w-4 text-green-500" />
              </motion.div>
            )}
          </motion.div>
        )}
      </div>
      
      {/* Error message */}
      {error && (
        <motion.div
          className="mt-1 text-sm text-red-600"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {error}
        </motion.div>
      )}
      
      {/* Focus indicator */}
      <motion.div
        className="absolute inset-0 rounded-md pointer-events-none"
        initial={{ opacity: 0 }}
        animate={{ 
          opacity: fieldState === 'focus' ? 0.1 : 0,
          background: fieldState === 'focus' ? 'linear-gradient(45deg, #3b82f6, #1d4ed8)' : 'transparent'
        }}
        transition={{ duration: 0.2 }}
      />
    </motion.div>
  );
});

InteractiveInput.displayName = 'InteractiveInput';