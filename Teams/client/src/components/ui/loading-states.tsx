import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

// Skeleton loader with shimmer effect
export const SkeletonLoader: React.FC<{
  className?: string;
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
  lines?: number;
}> = ({ 
  className, 
  variant = 'rectangular', 
  width = '100%', 
  height = '20px',
  lines = 1 
}) => {
  const skeletonVariants = {
    text: 'h-4 rounded',
    circular: 'rounded-full aspect-square',
    rectangular: 'rounded-md'
  };

  if (variant === 'text' && lines > 1) {
    return (
      <div className="space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <motion.div
            key={i}
            className={cn(
              'bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200',
              'dark:from-gray-700 dark:via-gray-600 dark:to-gray-700',
              skeletonVariants[variant],
              i === lines - 1 && 'w-3/4', // Last line shorter
              className
            )}
            style={{ width: i === lines - 1 ? '75%' : width, height }}
            animate={{
              backgroundPosition: ['0% 50%', '100% 50%', '0% 50%']
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'linear'
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <motion.div
      className={cn(
        'bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200',
        'dark:from-gray-700 dark:via-gray-600 dark:to-gray-700',
        skeletonVariants[variant],
        className
      )}
      style={{ width, height }}
      animate={{
        backgroundPosition: ['0% 50%', '100% 50%', '0% 50%']
      }}
      transition={{
        duration: 2,
        repeat: Infinity,
        ease: 'linear'
      }}
    />
  );
};

// Pulsing dots loader
export const DotsLoader: React.FC<{
  className?: string;
  dotCount?: number;
  size?: 'sm' | 'md' | 'lg';
}> = ({ className, dotCount = 3, size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4'
  };

  return (
    <div className={cn('flex space-x-1', className)}>
      {Array.from({ length: dotCount }).map((_, i) => (
        <motion.div
          key={i}
          className={cn(
            'bg-blue-500 rounded-full',
            sizeClasses[size]
          )}
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.7, 1, 0.7]
          }}
          transition={{
            duration: 0.8,
            repeat: Infinity,
            delay: i * 0.1,
            ease: 'easeInOut'
          }}
        />
      ))}
    </div>
  );
};

// Spinning loader
export const SpinLoader: React.FC<{
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}> = ({ className, size = 'md', color = 'border-blue-500' }) => {
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-2',
    lg: 'w-8 h-8 border-3'
  };

  return (
    <motion.div
      className={cn(
        'rounded-full border-t-transparent',
        sizeClasses[size],
        color,
        className
      )}
      animate={{ rotate: 360 }}
      transition={{
        duration: 1,
        repeat: Infinity,
        ease: 'linear'
      }}
    />
  );
};

// Progress bar with animation
export const AnimatedProgressBar: React.FC<{
  progress: number;
  className?: string;
  height?: string;
  showPercentage?: boolean;
  color?: string;
}> = ({ 
  progress, 
  className, 
  height = 'h-2', 
  showPercentage = false,
  color = 'bg-blue-500' 
}) => {
  return (
    <div className={cn('w-full', className)}>
      {showPercentage && (
        <div className="flex justify-between mb-1">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            Progress
          </span>
          <motion.span
            className="text-sm font-medium text-gray-700 dark:text-gray-300"
            key={progress}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            {Math.round(progress)}%
          </motion.span>
        </div>
      )}
      <div className={cn('w-full bg-gray-200 rounded-full dark:bg-gray-700', height)}>
        <motion.div
          className={cn('rounded-full', height, color)}
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(progress, 100)}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
};

// Card loading state
export const CardSkeleton: React.FC<{
  className?: string;
  showAvatar?: boolean;
  lines?: number;
}> = ({ className, showAvatar = false, lines = 3 }) => {
  return (
    <div className={cn('p-6 space-y-4', className)}>
      {showAvatar && (
        <div className="flex items-center space-x-4">
          <SkeletonLoader variant="circular" width={40} height={40} />
          <div className="space-y-2 flex-1">
            <SkeletonLoader width="60%" height="16px" />
            <SkeletonLoader width="40%" height="14px" />
          </div>
        </div>
      )}
      
      <div className="space-y-2">
        <SkeletonLoader variant="text" lines={lines} />
      </div>
      
      <div className="flex space-x-2">
        <SkeletonLoader width="80px" height="32px" />
        <SkeletonLoader width="80px" height="32px" />
      </div>
    </div>
  );
};

// Loading overlay
export const LoadingOverlay: React.FC<{
  isVisible: boolean;
  message?: string;
  children?: React.ReactNode;
}> = ({ isVisible, message = 'Loading...', children }) => {
  if (!isVisible) return null;

  return (
    <motion.div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
    >
      <motion.div
        className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-xl max-w-sm w-full mx-4"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        <div className="text-center">
          <div className="mb-4">
            {children || <SpinLoader size="lg" />}
          </div>
          <p className="text-gray-600 dark:text-gray-400">{message}</p>
        </div>
      </motion.div>
    </motion.div>
  );
};