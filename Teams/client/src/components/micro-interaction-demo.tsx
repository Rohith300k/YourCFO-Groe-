import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { InteractiveButton } from '@/components/ui/interactive-button';
import { InteractiveInput } from '@/components/ui/interactive-input';
import { FeedbackToast, SuccessCheckmark, FloatingFeedback } from '@/components/ui/feedback-animations';
import { SkeletonLoader, DotsLoader, AnimatedProgressBar } from '@/components/ui/loading-states';
import { InteractiveProgressCircle } from '@/components/ui/chart-interactions';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Play, Heart, Star, CheckCircle, Zap } from 'lucide-react';

export const MicroInteractionDemo: React.FC = () => {
  const [showToast, setShowToast] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [inputError, setInputError] = useState('');
  const [inputSuccess, setInputSuccess] = useState(false);
  const [floatingFeedback, setFloatingFeedback] = useState<{
    type: 'like' | 'dislike' | 'save' | 'share';
    position: { x: number; y: number };
  } | null>(null);

  const triggerSuccess = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setShowSuccess(true);
      setShowToast(true);
      setTimeout(() => {
        setShowSuccess(false);
        setShowToast(false);
      }, 3000);
    }, 2000);
  };

  const simulateProgress = () => {
    setProgress(0);
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 10;
      });
    }, 300);
  };

  const handleValidation = (value: string) => {
    if (!value) {
      setInputError('This field is required');
      setInputSuccess(false);
    } else if (value.length < 3) {
      setInputError('Must be at least 3 characters');
      setInputSuccess(false);
    } else {
      setInputError('');
      setInputSuccess(true);
    }
  };

  const handleFloatingFeedback = (
    e: React.MouseEvent,
    type: 'like' | 'dislike' | 'save' | 'share'
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setFloatingFeedback({
      type,
      position: { x: rect.left + rect.width / 2, y: rect.top }
    });
    setTimeout(() => setFloatingFeedback(null), 1000);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-blue-600 to-green-600 bg-clip-text text-transparent">
          Micro-Interaction Design System
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-8">
          Experience delightful animations and feedback throughout Mr.Tracker
        </p>
      </motion.div>

      {/* Button Interactions */}
      <motion.section
        className="space-y-4"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
      >
        <h2 className="text-xl font-semibold mb-4">Interactive Buttons</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <InteractiveButton
            onClick={triggerSuccess}
            className="bg-blue-500 hover:bg-blue-600 text-white"
            isLoading={isLoading}
            showSuccess={showSuccess}
            rippleEffect={true}
          >
            <Play className="h-4 w-4 mr-2" />
            Success Demo
          </InteractiveButton>

          <button className="btn-interactive bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-lg">
            <Zap className="h-4 w-4 mr-2 inline" />
            CSS Animation
          </button>

          <button className="btn-interactive micro-bounce bg-purple-500 hover:bg-purple-600 text-white px-4 py-2 rounded-lg">
            <Heart className="h-4 w-4 mr-2 inline" />
            Micro Bounce
          </button>
        </div>
      </motion.section>

      {/* Form Interactions */}
      <motion.section
        className="space-y-4"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
      >
        <h2 className="text-xl font-semibold mb-4">Form Field Interactions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InteractiveInput
            placeholder="Type here to see validation..."
            error={inputError}
            success={inputSuccess}
            onChange={(e) => handleValidation(e.target.value)}
            showValidationIcons={true}
          />
          <input
            className="field-interactive px-3 py-2 border rounded-lg focus:outline-none"
            placeholder="CSS-based field interaction"
          />
        </div>
      </motion.section>

      {/* Loading States */}
      <motion.section
        className="space-y-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
      >
        <h2 className="text-xl font-semibold mb-4">Loading Animations</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="card-interactive p-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Skeleton Loader</CardTitle>
            </CardHeader>
            <CardContent>
              <SkeletonLoader variant="text" lines={3} />
            </CardContent>
          </Card>

          <Card className="card-interactive p-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Dots Loader</CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center">
              <DotsLoader size="lg" />
            </CardContent>
          </Card>

          <Card className="card-interactive p-4">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Progress Circle</CardTitle>
            </CardHeader>
            <CardContent className="flex justify-center">
              <InteractiveProgressCircle progress={progress} size={80} />
            </CardContent>
          </Card>
        </div>

        <div className="mt-4">
          <button
            onClick={simulateProgress}
            className="btn-interactive bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg mb-4"
          >
            Simulate Progress
          </button>
          <AnimatedProgressBar
            progress={progress}
            showPercentage={true}
            color="bg-gradient-to-r from-orange-500 to-pink-500"
          />
        </div>
      </motion.section>

      {/* Feedback Animations */}
      <motion.section
        className="space-y-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.5 }}
      >
        <h2 className="text-xl font-semibold mb-4">Feedback Animations</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {(['like', 'dislike', 'save', 'share'] as const).map((type) => (
            <motion.button
              key={type}
              className="btn-interactive p-3 bg-gray-100 hover:bg-gray-200 rounded-lg capitalize"
              onClick={(e) => handleFloatingFeedback(e, type)}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              {type}
            </motion.button>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <SuccessCheckmark isVisible={showSuccess} size="lg" />
          <div className="space-x-2">
            <Badge className="micro-pulse">Pulsing Badge</Badge>
            <Badge className="micro-glow">Glowing Badge</Badge>
            <Badge className="micro-float">Floating Badge</Badge>
          </div>
        </div>
      </motion.section>

      {/* Card Interactions */}
      <motion.section
        className="space-y-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.5 }}
      >
        <h2 className="text-xl font-semibold mb-4">Card Interactions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { title: 'Hover Card', desc: 'Hover for 3D effect', color: 'bg-blue-100' },
            { title: 'Bounce Card', desc: 'Click for bounce', color: 'bg-green-100' },
            { title: 'Pulse Card', desc: 'Continuous pulse', color: 'bg-purple-100' }
          ].map((card, i) => (
            <motion.div
              key={card.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1, duration: 0.5 }}
            >
              <Card 
                className={`card-interactive p-4 cursor-pointer ${card.color} ${
                  i === 1 ? 'micro-bounce' : i === 2 ? 'micro-pulse' : ''
                }`}
                onClick={i === 1 ? () => setShowToast(true) : undefined}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    {card.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600">{card.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Toast Notifications */}
      <FeedbackToast
        type="success"
        message="Micro-interactions working perfectly! ✨"
        isVisible={showToast}
        onClose={() => setShowToast(false)}
        position="top"
      />

      {/* Floating Feedback */}
      {floatingFeedback && (
        <FloatingFeedback
          isVisible={true}
          type={floatingFeedback.type}
          position={floatingFeedback.position}
        />
      )}
    </div>
  );
};