import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  PlayCircle, 
  Clock, 
  Calendar, 
  BarChart3, 
  CheckCircle, 
  ArrowRight, 
  ArrowLeft,
  Target,
  Users,
  Timer,
  FileText
} from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface OnboardingStep {
  id: number;
  title: string;
  description: string;
  icon: React.ComponentType<any>;
  content: React.ReactNode;
  highlightSelector?: string;
}

interface OnboardingWizardProps {
  isOpen: boolean;
  onComplete: () => void;
  onSkip: () => void;
}

export function OnboardingWizard({ isOpen, onComplete, onSkip }: OnboardingWizardProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  const steps: OnboardingStep[] = [
    {
      id: 1,
      title: "Welcome to yourCFO",
      description: "Let's get you started with time tracking and task management",
      icon: PlayCircle,
      content: (
        <div className="text-center space-y-4">
          <div className="mx-auto w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center">
            <PlayCircle className="w-12 h-12 text-primary" />
          </div>
          <h3 className="text-2xl font-semibold">Welcome to yourCFO!</h3>
          <p className="text-muted-foreground">
            yourCFO is your complete time tracking and task management solution. 
            This quick tour will help you get familiar with the key features.
          </p>
          <div className="grid grid-cols-2 gap-4 mt-6">
            <div className="p-4 bg-accent/50 rounded-lg">
              <Timer className="w-8 h-8 text-primary mb-2" />
              <p className="text-sm font-medium">Time Tracking</p>
            </div>
            <div className="p-4 bg-accent/50 rounded-lg">
              <Target className="w-8 h-8 text-primary mb-2" />
              <p className="text-sm font-medium">Task Management</p>
            </div>
            <div className="p-4 bg-accent/50 rounded-lg">
              <Calendar className="w-8 h-8 text-primary mb-2" />
              <p className="text-sm font-medium">Calendar View</p>
            </div>
            <div className="p-4 bg-accent/50 rounded-lg">
              <BarChart3 className="w-8 h-8 text-primary mb-2" />
              <p className="text-sm font-medium">Analytics</p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 2,
      title: "Time Tracking",
      description: "Learn how to log your work hours effectively",
      icon: Clock,
      content: (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <Clock className="w-8 h-8 text-primary" />
            <h3 className="text-xl font-semibold">Time Tracking Made Simple</h3>
          </div>
          <p className="text-muted-foreground mb-6">
            Track time spent on tasks and activities to understand your productivity patterns.
          </p>
          
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">1</div>
              <div>
                <p className="font-medium">Quick Time Entry</p>
                <p className="text-sm text-muted-foreground">Use the "Time Entry" tab to log hours for specific tasks or general activities</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-4 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">2</div>
              <div>
                <p className="font-medium">Activity Classification</p>
                <p className="text-sm text-muted-foreground">Organize your time by groups and activities for better reporting</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-4 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">3</div>
              <div>
                <p className="font-medium">Edit & Delete</p>
                <p className="text-sm text-muted-foreground">Easily modify or remove time entries from the Calendar view</p>
              </div>
            </div>
          </div>
          
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
            <p className="text-sm text-blue-800 dark:text-blue-200">
              💡 <strong>Pro Tip:</strong> Log time regularly throughout the day for more accurate tracking!
            </p>
          </div>
        </div>
      ),
      highlightSelector: '[data-testid="time-entry-tab"]'
    },
    {
      id: 3,
      title: "Task Management",
      description: "Organize and track your tasks efficiently",
      icon: Target,
      content: (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <Target className="w-8 h-8 text-primary" />
            <h3 className="text-xl font-semibold">Stay Organized with Tasks</h3>
          </div>
          <p className="text-muted-foreground mb-6">
            Create, manage, and track tasks to stay on top of your workload.
          </p>
          
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">1</div>
              <div>
                <p className="font-medium">Create Tasks</p>
                <p className="text-sm text-muted-foreground">Add new tasks with descriptions, groups, and estimated hours</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-4 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">2</div>
              <div>
                <p className="font-medium">Track Progress</p>
                <p className="text-sm text-muted-foreground">Mark tasks as pending, in progress, or completed</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-4 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">3</div>
              <div>
                <p className="font-medium">Favorites</p>
                <p className="text-sm text-muted-foreground">Star frequently used tasks for quick access</p>
              </div>
            </div>
          </div>
          
          <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg border border-green-200 dark:border-green-800">
            <p className="text-sm text-green-800 dark:text-green-200">
              💡 <strong>Pro Tip:</strong> Use groups and subgroups to organize related tasks together!
            </p>
          </div>
        </div>
      ),
      highlightSelector: '[data-testid="tasks-tab"]'
    },
    {
      id: 4,
      title: "Calendar Overview",
      description: "View your time entries and schedule at a glance",
      icon: Calendar,
      content: (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <Calendar className="w-8 h-8 text-primary" />
            <h3 className="text-xl font-semibold">Calendar & Timeline View</h3>
          </div>
          <p className="text-muted-foreground mb-6">
            Get a visual overview of your time entries and schedule.
          </p>
          
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">1</div>
              <div>
                <p className="font-medium">Daily View</p>
                <p className="text-sm text-muted-foreground">See all time entries for any selected date</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-4 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">2</div>
              <div>
                <p className="font-medium">Quick Actions</p>
                <p className="text-sm text-muted-foreground">Edit or delete time entries directly from the calendar</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-4 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">3</div>
              <div>
                <p className="font-medium">Visual Summary</p>
                <p className="text-sm text-muted-foreground">See total hours and activity breakdown for each day</p>
              </div>
            </div>
          </div>
          
          <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg border border-purple-200 dark:border-purple-800">
            <p className="text-sm text-purple-800 dark:text-purple-200">
              💡 <strong>Pro Tip:</strong> Click on any date to quickly add time entries or view details!
            </p>
          </div>
        </div>
      ),
      highlightSelector: '[data-testid="calendar-tab"]'
    },
    {
      id: 5,
      title: "Reports & Analytics",
      description: "Gain insights into your productivity patterns",
      icon: BarChart3,
      content: (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mb-4">
            <BarChart3 className="w-8 h-8 text-primary" />
            <h3 className="text-xl font-semibold">Insights & Reports</h3>
          </div>
          <p className="text-muted-foreground mb-6">
            Analyze your time usage and productivity with detailed reports.
          </p>
          
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">1</div>
              <div>
                <p className="font-medium">Hours by Activity</p>
                <p className="text-sm text-muted-foreground">See how you spend time across different activities and groups</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-4 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">2</div>
              <div>
                <p className="font-medium">Time Trends</p>
                <p className="text-sm text-muted-foreground">Track productivity patterns over days, weeks, and months</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-4 bg-accent/50 rounded-lg">
              <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">3</div>
              <div>
                <p className="font-medium">Export Reports</p>
                <p className="text-sm text-muted-foreground">Download detailed reports for sharing or record keeping</p>
              </div>
            </div>
          </div>
          
          <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg border border-orange-200 dark:border-orange-800">
            <p className="text-sm text-orange-800 dark:text-orange-200">
              💡 <strong>Pro Tip:</strong> Regular report reviews help identify areas for productivity improvement!
            </p>
          </div>
        </div>
      ),
      highlightSelector: '[data-testid="reports-tab"]'
    },
    {
      id: 6,
      title: "You're All Set!",
      description: "Ready to start tracking time and managing tasks",
      icon: CheckCircle,
      content: (
        <div className="text-center space-y-6">
          <div className="mx-auto w-24 h-24 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
            <CheckCircle className="w-12 h-12 text-green-600" />
          </div>
          <h3 className="text-2xl font-semibold">Congratulations!</h3>
          <p className="text-muted-foreground">
            You're now ready to make the most of yourCFO. Start by adding your first task or time entry.
          </p>
          
          <div className="grid grid-cols-1 gap-4 mt-6">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-primary" />
                <div className="text-left">
                  <p className="font-medium">Need Help?</p>
                  <p className="text-sm text-muted-foreground">Access this tutorial anytime from your profile menu</p>
                </div>
              </div>
            </Card>
            
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <Users className="w-6 h-6 text-primary" />
                <div className="text-left">
                  <p className="font-medium">Team Collaboration</p>
                  <p className="text-sm text-muted-foreground">Admins can manage team tasks and view reports</p>
                </div>
              </div>
            </Card>
          </div>
          
          <div className="bg-gradient-to-r from-primary/10 to-secondary/10 p-6 rounded-lg">
            <h4 className="font-semibold mb-2">Quick Start Actions</h4>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>1. Create your first task in the Tasks tab</p>
              <p>2. Log some time in the Time Entry tab</p>
              <p>3. Check your Calendar view to see the entries</p>
              <p>4. Explore Reports to see your productivity insights</p>
            </div>
          </div>
        </div>
      )
    }
  ];

  const progress = ((currentStep + 1) / steps.length) * 100;
  const currentStepData = steps[currentStep];

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCompletedSteps(prev => [...prev, currentStep]);
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    setCompletedSteps(prev => [...prev, currentStep]);
    onComplete();
  };

  // Add highlight effect to targeted elements
  useEffect(() => {
    if (currentStepData.highlightSelector && isOpen) {
      const element = document.querySelector(currentStepData.highlightSelector);
      if (element) {
        element.classList.add('onboarding-highlight');
        return () => {
          element.classList.remove('onboarding-highlight');
        };
      }
    }
  }, [currentStep, currentStepData.highlightSelector, isOpen]);

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0" data-testid="onboarding-wizard">
        <Card className="border-0 shadow-none">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <currentStepData.icon className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">{currentStepData.title}</CardTitle>
                  <p className="text-sm text-muted-foreground">{currentStepData.description}</p>
                </div>
              </div>
              <Badge variant="secondary" data-testid="step-counter">
                {currentStep + 1} of {steps.length}
              </Badge>
            </div>
            <div className="mt-4">
              <div className="flex justify-between text-sm text-muted-foreground mb-2">
                <span>Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" data-testid="onboarding-progress" />
            </div>
          </CardHeader>
          
          <CardContent className="pb-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
                className="min-h-[400px]"
              >
                {currentStepData.content}
              </motion.div>
            </AnimatePresence>
            
            <div className="flex items-center justify-between mt-8 pt-6 border-t">
              <div className="flex gap-2">
                <Button 
                  variant="outline" 
                  onClick={onSkip}
                  data-testid="button-skip-tutorial"
                >
                  Skip Tutorial
                </Button>
                {currentStep > 0 && (
                  <Button 
                    variant="outline" 
                    onClick={prevStep}
                    data-testid="button-previous-step"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Previous
                  </Button>
                )}
              </div>
              
              <div className="flex gap-2">
                {currentStep < steps.length - 1 ? (
                  <Button 
                    onClick={nextStep}
                    data-testid="button-next-step"
                  >
                    Next
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button 
                    onClick={handleComplete}
                    className="bg-green-600 hover:bg-green-700"
                    data-testid="button-complete-tutorial"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Get Started
                  </Button>
                )}
              </div>
            </div>
            
            {/* Step indicators */}
            <div className="flex justify-center gap-2 mt-6">
              {steps.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentStep(index)}
                  className={cn(
                    "w-3 h-3 rounded-full transition-colors",
                    index === currentStep 
                      ? "bg-primary" 
                      : completedSteps.includes(index)
                        ? "bg-primary/60"
                        : "bg-muted"
                  )}
                  data-testid={`step-indicator-${index}`}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  );
}