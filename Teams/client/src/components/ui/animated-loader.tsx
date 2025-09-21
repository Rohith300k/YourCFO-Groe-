import { motion } from "framer-motion";

interface AnimatedLoaderProps {
  type?: "dots" | "pulse" | "wave" | "bounce" | "spinner" | "typing";
  size?: "sm" | "md" | "lg";
  color?: string;
  text?: string;
}

export function AnimatedLoader({ 
  type = "dots", 
  size = "md", 
  color = "hsl(var(--primary))", 
  text 
}: AnimatedLoaderProps) {
  const sizeMap = {
    sm: { container: "h-8", dot: "h-2 w-2", text: "text-sm" },
    md: { container: "h-12", dot: "h-3 w-3", text: "text-base" },
    lg: { container: "h-16", dot: "h-4 w-4", text: "text-lg" }
  };

  const { container, dot, text: textSize } = sizeMap[size];

  const renderLoader = () => {
    switch (type) {
      case "dots":
        return (
          <div className={`flex items-center justify-center space-x-2 ${container}`}>
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className={`${dot} rounded-full`}
                style={{ backgroundColor: color }}
                animate={{
                  y: [0, -8, 0],
                  scale: [1, 1.1, 1],
                }}
                transition={{
                  duration: 0.6,
                  repeat: Infinity,
                  delay: i * 0.15,
                  ease: "easeInOut",
                  repeatType: "loop"
                }}
              />
            ))}
          </div>
        );

      case "pulse":
        return (
          <div className={`flex items-center justify-center ${container}`}>
            <motion.div
              className={`${dot} rounded-full`}
              style={{ backgroundColor: color }}
              animate={{
                scale: [1, 1.3, 1],
                opacity: [1, 0.6, 1],
              }}
              transition={{
                duration: 1.2,
                repeat: Infinity,
                ease: "easeInOut",
                repeatType: "loop"
              }}
            />
          </div>
        );

      case "wave":
        return (
          <div className={`flex items-center justify-center space-x-1 ${container}`}>
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.div
                key={i}
                className={`w-1 bg-current rounded-full`}
                style={{ color }}
                animate={{
                  height: ["20%", "100%", "20%"],
                }}
                transition={{
                  duration: 0.8,
                  repeat: Infinity,
                  delay: i * 0.08,
                  ease: "easeInOut",
                  repeatType: "loop"
                }}
              />
            ))}
          </div>
        );

      case "bounce":
        return (
          <div className={`flex items-center justify-center space-x-1 ${container}`}>
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className={`${dot} rounded-full`}
                style={{ backgroundColor: color }}
                animate={{
                  y: [0, -12, 0],
                }}
                transition={{
                  duration: 0.5,
                  repeat: Infinity,
                  delay: i * 0.08,
                  ease: "easeOut",
                  repeatType: "loop"
                }}
              />
            ))}
          </div>
        );

      case "spinner":
        return (
          <div className={`flex items-center justify-center ${container}`}>
            <motion.div
              className={`${dot} border-2 border-current border-t-transparent rounded-full`}
              style={{ borderColor: color, borderTopColor: "transparent" }}
              animate={{
                rotate: 360,
              }}
              transition={{
                duration: 0.8,
                repeat: Infinity,
                ease: "linear",
                repeatType: "loop"
              }}
            />
          </div>
        );

      case "typing":
        return (
          <div className={`flex items-center justify-center space-x-1 ${container}`}>
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className={`${dot} rounded-full`}
                style={{ backgroundColor: color }}
                animate={{
                  scale: [1, 1.3, 1],
                  opacity: [0.3, 1, 0.3],
                }}
                transition={{
                  duration: 1.4,
                  repeat: Infinity,
                  delay: i * 0.2,
                  ease: "easeInOut"
                }}
              />
            ))}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center justify-center space-y-2">
      {renderLoader()}
      {text && (
        <motion.p 
          className={`text-muted-foreground ${textSize}`}
          animate={{ opacity: [0.5, 1, 0.5] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
        >
          {text}
        </motion.p>
      )}
    </div>
  );
}

interface SkeletonLoaderProps {
  type?: "card" | "list" | "table" | "text" | "chart";
  count?: number;
  className?: string;
}

export function SkeletonLoader({ type = "card", count = 1, className = "" }: SkeletonLoaderProps) {
  const renderSkeleton = () => {
    switch (type) {
      case "card":
        return (
          <div className={`space-y-4 ${className}`}>
            {Array.from({ length: count }).map((_, i) => (
              <motion.div
                key={i}
                className="p-6 rounded-xl border bg-card"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="animate-pulse space-y-4">
                  <div className="h-4 bg-muted rounded-lg w-3/4" />
                  <div className="h-3 bg-muted rounded-lg w-1/2" />
                  <div className="space-y-2">
                    <div className="h-2 bg-muted rounded w-full" />
                    <div className="h-2 bg-muted rounded w-5/6" />
                  </div>
                  <div className="flex space-x-2">
                    <div className="h-6 bg-muted rounded-full w-16" />
                    <div className="h-6 bg-muted rounded-full w-20" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        );

      case "list":
        return (
          <div className={`space-y-3 ${className}`}>
            {Array.from({ length: count }).map((_, i) => (
              <motion.div
                key={i}
                className="flex items-center space-x-4 p-4 rounded-lg border bg-card"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <div className="animate-pulse flex items-center space-x-4 w-full">
                  <div className="h-10 w-10 bg-muted rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-muted rounded w-1/3" />
                    <div className="h-2 bg-muted rounded w-2/3" />
                  </div>
                  <div className="h-6 bg-muted rounded-full w-12" />
                </div>
              </motion.div>
            ))}
          </div>
        );

      case "table":
        return (
          <div className={`space-y-2 ${className}`}>
            {Array.from({ length: count }).map((_, i) => (
              <motion.div
                key={i}
                className="grid grid-cols-4 gap-4 p-4 rounded-lg border bg-card"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
              >
                <div className="animate-pulse space-y-2">
                  <div className="h-3 bg-muted rounded w-full" />
                </div>
                <div className="animate-pulse space-y-2">
                  <div className="h-3 bg-muted rounded w-3/4" />
                </div>
                <div className="animate-pulse space-y-2">
                  <div className="h-3 bg-muted rounded w-1/2" />
                </div>
                <div className="animate-pulse space-y-2">
                  <div className="h-6 bg-muted rounded-full w-16" />
                </div>
              </motion.div>
            ))}
          </div>
        );

      case "text":
        return (
          <div className={`space-y-2 ${className}`}>
            {Array.from({ length: count }).map((_, i) => (
              <motion.div
                key={i}
                className="animate-pulse space-y-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="h-4 bg-muted rounded w-full" />
                <div className="h-4 bg-muted rounded w-5/6" />
                <div className="h-4 bg-muted rounded w-4/6" />
              </motion.div>
            ))}
          </div>
        );

      default:
        return null;
    }
  };

  return renderSkeleton();
}