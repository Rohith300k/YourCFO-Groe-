import { useCallback, useState } from 'react';
import { motion, AnimationControls, useAnimation } from 'framer-motion';

// Micro-interaction animation presets
export const microAnimations = {
  // Button interactions
  buttonHover: {
    scale: 1.02,
    y: -1,
    transition: { duration: 0.2, ease: 'easeOut' }
  },
  buttonTap: {
    scale: 0.98,
    y: 0,
    transition: { duration: 0.1, ease: 'easeInOut' }
  },
  buttonSuccess: {
    scale: [1, 1.05, 1],
    transition: { duration: 0.3, ease: 'easeInOut' }
  },

  // Form field interactions
  fieldFocus: {
    scale: 1.02,
    boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.1)',
    transition: { duration: 0.2, ease: 'easeOut' }
  },
  fieldError: {
    x: [-2, 2, -2, 2, 0],
    transition: { duration: 0.4, ease: 'easeInOut' }
  },
  fieldSuccess: {
    scale: [1, 1.02, 1],
    borderColor: '#10b981',
    transition: { duration: 0.3, ease: 'easeOut' }
  },

  // Card interactions
  cardHover: {
    y: -4,
    scale: 1.02,
    boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
    transition: { duration: 0.3, ease: 'easeOut' }
  },
  cardTap: {
    scale: 0.98,
    transition: { duration: 0.1, ease: 'easeInOut' }
  },

  // Loading states
  pulse: {
    scale: [1, 1.05, 1],
    opacity: [0.7, 1, 0.7],
    transition: { duration: 1.5, repeat: Infinity, ease: 'easeInOut' }
  },
  shimmer: {
    x: [-100, 100],
    transition: { duration: 1.5, repeat: Infinity, ease: 'linear' }
  },

  // Success/error feedback
  successBounce: {
    scale: [1, 1.2, 1],
    rotate: [0, 5, -5, 0],
    transition: { duration: 0.5, ease: 'easeInOut' }
  },
  errorShake: {
    x: [-10, 10, -10, 10, 0],
    transition: { duration: 0.4, ease: 'easeInOut' }
  },

  // Navigation transitions
  slideIn: {
    x: [20, 0],
    opacity: [0, 1],
    transition: { duration: 0.3, ease: 'easeOut' }
  },
  fadeIn: {
    opacity: [0, 1],
    y: [10, 0],
    transition: { duration: 0.4, ease: 'easeOut' }
  },

  // Chart animations
  chartBarGrow: (delay = 0) => ({
    scaleY: [0, 1],
    transition: { duration: 0.6, delay, ease: 'easeOut' }
  }),
  chartLineTrace: {
    pathLength: [0, 1],
    transition: { duration: 1.2, ease: 'easeInOut' }
  }
};

// Hook for managing micro-interactions
export const useMicroInteractions = () => {
  const [isAnimating, setIsAnimating] = useState(false);
  const controls = useAnimation();

  const trigger = useCallback(async (animation: any, onComplete?: () => void) => {
    setIsAnimating(true);
    try {
      await controls.start(animation);
      onComplete?.();
    } finally {
      setIsAnimating(false);
    }
  }, [controls]);

  const reset = useCallback(() => {
    controls.stop();
    controls.set({ scale: 1, x: 0, y: 0, rotate: 0, opacity: 1 });
    setIsAnimating(false);
  }, [controls]);

  return {
    controls,
    trigger,
    reset,
    isAnimating
  };
};

// Hook for form field micro-interactions
export const useFieldInteractions = () => {
  const [fieldState, setFieldState] = useState<'idle' | 'focus' | 'error' | 'success'>('idle');
  const controls = useAnimation();

  const onFocus = useCallback(() => {
    setFieldState('focus');
    controls.start(microAnimations.fieldFocus);
  }, [controls]);

  const onBlur = useCallback(() => {
    setFieldState('idle');
    controls.start({ scale: 1, boxShadow: 'none' });
  }, [controls]);

  const showError = useCallback(() => {
    setFieldState('error');
    controls.start(microAnimations.fieldError);
  }, [controls]);

  const showSuccess = useCallback(() => {
    setFieldState('success');
    controls.start(microAnimations.fieldSuccess);
  }, [controls]);

  return {
    fieldState,
    controls,
    onFocus,
    onBlur,
    showError,
    showSuccess
  };
};

// Hook for button interactions
export const useButtonInteractions = () => {
  const [buttonState, setButtonState] = useState<'idle' | 'hover' | 'pressed' | 'loading' | 'success'>('idle');
  const controls = useAnimation();

  const onHover = useCallback(() => {
    if (buttonState !== 'loading') {
      setButtonState('hover');
      controls.start(microAnimations.buttonHover);
    }
  }, [controls, buttonState]);

  const onPress = useCallback(() => {
    if (buttonState !== 'loading') {
      setButtonState('pressed');
      controls.start(microAnimations.buttonTap);
    }
  }, [controls, buttonState]);

  const onRelease = useCallback(() => {
    if (buttonState !== 'loading') {
      setButtonState('idle');
      controls.start({ scale: 1, y: 0 });
    }
  }, [controls, buttonState]);

  const showSuccess = useCallback(() => {
    setButtonState('success');
    controls.start(microAnimations.buttonSuccess);
    setTimeout(() => {
      setButtonState('idle');
      controls.start({ scale: 1 });
    }, 1000);
  }, [controls]);

  const setLoading = useCallback((loading: boolean) => {
    setButtonState(loading ? 'loading' : 'idle');
    if (loading) {
      controls.start(microAnimations.pulse);
    } else {
      controls.start({ scale: 1, opacity: 1 });
    }
  }, [controls]);

  return {
    buttonState,
    controls,
    onHover,
    onPress,
    onRelease,
    showSuccess,
    setLoading
  };
};