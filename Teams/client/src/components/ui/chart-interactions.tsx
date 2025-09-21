import React from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, BarChart, Bar, ResponsiveContainer, Tooltip, Cell } from 'recharts';
import { cn } from '@/lib/utils';

// Interactive bar chart with hover animations
export const InteractiveBarChart: React.FC<{
  data: any[];
  dataKey: string;
  className?: string;
  color?: string;
  height?: number;
}> = ({ data, dataKey, className, color = '#3b82f6', height = 200 }) => {
  const [hoveredIndex, setHoveredIndex] = React.useState<number | null>(null);

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data}>
          <Tooltip
            content={({ active, payload, label }) => {
              if (active && payload && payload.length) {
                return (
                  <motion.div
                    className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.2 }}
                  >
                    <p className="font-medium">{label}</p>
                    <p className="text-blue-600">
                      {`${payload[0].name}: ${payload[0].value}`}
                    </p>
                  </motion.div>
                );
              }
              return null;
            }}
          />
          <Bar 
            dataKey={dataKey}
            onMouseEnter={(_, index) => setHoveredIndex(index)}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={hoveredIndex === index ? '#1d4ed8' : color}
                style={{
                  filter: hoveredIndex === index ? 'brightness(1.1)' : 'none',
                  transition: 'all 0.2s ease'
                }}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
};

// Interactive line chart with point hover
export const InteractiveLineChart: React.FC<{
  data: any[];
  dataKey: string;
  className?: string;
  color?: string;
  height?: number;
}> = ({ data, dataKey, className, color = '#10b981', height = 200 }) => {
  const [hoveredPoint, setHoveredPoint] = React.useState<number | null>(null);

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data}>
          <Tooltip
            content={({ active, payload, label }) => {
              if (active && payload && payload.length) {
                return (
                  <motion.div
                    className="bg-white dark:bg-gray-800 p-3 rounded-lg shadow-lg border"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <p className="font-medium">{label}</p>
                    <p className="text-green-600">
                      {`${payload[0].name}: ${payload[0].value}`}
                    </p>
                  </motion.div>
                );
              }
              return null;
            }}
          />
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={3}
            dot={{
              fill: color,
              strokeWidth: 2,
              r: 4
            }}
            activeDot={{
              r: 6,
              fill: color,
              stroke: '#fff',
              strokeWidth: 2
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </motion.div>
  );
};

// Animated progress circle
export const InteractiveProgressCircle: React.FC<{
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  backgroundColor?: string;
  children?: React.ReactNode;
}> = ({ 
  progress, 
  size = 100, 
  strokeWidth = 8, 
  color = '#3b82f6',
  backgroundColor = '#e5e7eb',
  children 
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <motion.div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ duration: 0.5, ease: 'backOut' }}
    >
      <svg
        width={size}
        height={size}
        className="transform -rotate-90"
      >
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={backgroundColor}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        
        {/* Progress circle */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </svg>
      
      {/* Center content */}
      <motion.div
        className="absolute inset-0 flex items-center justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.3 }}
      >
        {children || (
          <span className="text-sm font-bold text-gray-700 dark:text-gray-300">
            {Math.round(progress)}%
          </span>
        )}
      </motion.div>
    </motion.div>
  );
};

// Animated tab indicator
export const TabIndicator: React.FC<{
  activeTab: string;
  tabs: Array<{ value: string; width: number; left: number }>;
}> = ({ activeTab, tabs }) => {
  const activeTabData = tabs.find(tab => tab.value === activeTab);

  if (!activeTabData) return null;

  return (
    <motion.div
      className="absolute bottom-0 h-0.5 bg-blue-500 rounded-full"
      animate={{
        width: activeTabData.width,
        x: activeTabData.left
      }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    />
  );
};

// Breadcrumb transition
export const AnimatedBreadcrumb: React.FC<{
  items: Array<{ label: string; href?: string; isActive?: boolean }>;
  separator?: React.ReactNode;
}> = ({ items, separator = '/' }) => {
  return (
    <motion.nav
      className="flex items-center space-x-2 text-sm"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
    >
      {items.map((item, index) => (
        <React.Fragment key={index}>
          <motion.div
            initial={{ opacity: 0, x: -5 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1, duration: 0.3 }}
          >
            {item.href && !item.isActive ? (
              <motion.a
                href={item.href}
                className="text-blue-600 hover:text-blue-800 transition-colors"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                {item.label}
              </motion.a>
            ) : (
              <span className={cn(
                'text-gray-500',
                item.isActive && 'text-gray-900 dark:text-gray-100 font-medium'
              )}>
                {item.label}
              </span>
            )}
          </motion.div>
          
          {index < items.length - 1 && (
            <motion.span
              className="text-gray-400"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: index * 0.1 + 0.15, duration: 0.2 }}
            >
              {separator}
            </motion.span>
          )}
        </React.Fragment>
      ))}
    </motion.nav>
  );
};

// Floating action button with micro-interactions
export const FloatingActionButton: React.FC<{
  children: React.ReactNode;
  onClick?: () => void;
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
  size?: 'sm' | 'md' | 'lg';
  color?: string;
}> = ({ 
  children, 
  onClick, 
  position = 'bottom-right', 
  size = 'md',
  color = 'bg-blue-500'
}) => {
  const positionClasses = {
    'bottom-right': 'bottom-6 right-6',
    'bottom-left': 'bottom-6 left-6',
    'top-right': 'top-6 right-6',
    'top-left': 'top-6 left-6'
  };

  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-14 h-14',
    lg: 'w-16 h-16'
  };

  return (
    <motion.button
      className={cn(
        'fixed rounded-full shadow-lg text-white flex items-center justify-center z-50',
        positionClasses[position],
        sizeClasses[size],
        color
      )}
      onClick={onClick}
      initial={{ scale: 0, rotate: -180 }}
      animate={{ scale: 1, rotate: 0 }}
      whileHover={{ 
        scale: 1.1, 
        boxShadow: '0 10px 30px rgba(0, 0, 0, 0.3)',
        rotate: 5
      }}
      whileTap={{ scale: 0.9 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      <motion.div
        whileHover={{ rotate: 90 }}
        transition={{ duration: 0.3 }}
      >
        {children}
      </motion.div>
    </motion.button>
  );
};