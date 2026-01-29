import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { 
  X, 
  ArrowRight, 
  ArrowLeft,
  LayoutDashboard,
  Beaker,
  FileCheck,
  FolderOpen,
  Users,
  Sparkles
} from 'lucide-react';

interface TourStep {
  id: string;
  title: string;
  description: string;
  icon: typeof LayoutDashboard;
  highlight?: string;
  position: 'center' | 'left' | 'right';
}

const tourSteps: TourStep[] = [
  {
    id: 'welcome',
    title: 'Welcome to ChemStock Pro! 🎉',
    description: 'Let us show you around. This quick tour will help you get the most out of your dashboard.',
    icon: Sparkles,
    position: 'center'
  },
  {
    id: 'dashboard',
    title: 'Your Dashboard',
    description: 'Get a quick overview of key metrics, pending requests, and recent activity all in one place.',
    icon: LayoutDashboard,
    position: 'center'
  },
  {
    id: 'solvents',
    title: 'Inventory Management',
    description: 'Track and manage all solvents in your inventory. Monitor stock levels and receive low-stock alerts.',
    icon: Beaker,
    position: 'left'
  },
  {
    id: 'requests',
    title: 'Request System',
    description: 'Submit, track, and manage solvent requests. Approvals flow seamlessly from employees to admins.',
    icon: FileCheck,
    position: 'right'
  },
  {
    id: 'documents',
    title: 'Document Hub',
    description: 'Store, organize, and verify important documents. Keep compliance records easily accessible.',
    icon: FolderOpen,
    position: 'left'
  },
  {
    id: 'team',
    title: 'Team Management',
    description: 'Manage employees, assign roles, and oversee approval workflows across your organization.',
    icon: Users,
    position: 'right'
  }
];

const TOUR_STORAGE_KEY = 'chemstock_onboarding_complete';

interface OnboardingTourProps {
  onComplete?: () => void;
  forceShow?: boolean;
  onClose?: () => void;
}

export function OnboardingTour({ onComplete, forceShow, onClose }: OnboardingTourProps) {
  const [isActive, setIsActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (forceShow) {
      setCurrentStep(0);
      setIsActive(true);
      return;
    }
    
    const hasCompletedTour = localStorage.getItem(TOUR_STORAGE_KEY);
    if (!hasCompletedTour) {
      // Slight delay to let the dashboard render first
      const timer = setTimeout(() => setIsActive(true), 800);
      return () => clearTimeout(timer);
    }
  }, [forceShow]);

  const completeTour = useCallback(() => {
    localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    setIsActive(false);
    onComplete?.();
    onClose?.();
  }, [onComplete, onClose]);

  const handleNext = () => {
    if (currentStep < tourSteps.length - 1) {
      setCurrentStep(prev => prev + 1);
    } else {
      completeTour();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSkip = () => {
    completeTour();
  };

  const step = tourSteps[currentStep];
  const isLastStep = currentStep === tourSteps.length - 1;
  const isFirstStep = currentStep === 0;

  if (!isActive) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center"
      >
        {/* Backdrop with animated gradient */}
        <motion.div 
          className="absolute inset-0 bg-background/80 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={handleSkip}
        />
        
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div
            className="absolute -top-20 -left-20 w-96 h-96 rounded-full bg-primary/10 blur-3xl"
            animate={{
              x: [0, 50, 0],
              y: [0, 30, 0],
            }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            className="absolute -bottom-20 -right-20 w-96 h-96 rounded-full bg-accent/10 blur-3xl"
            animate={{
              x: [0, -50, 0],
              y: [0, -30, 0],
            }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>

        {/* Main Card */}
        <motion.div
          key={step.id}
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: -20 }}
          transition={{ type: "spring", duration: 0.5 }}
          className="relative z-10 w-full max-w-lg mx-4"
        >
          <div className="bg-card rounded-2xl border shadow-2xl overflow-hidden">
            {/* Progress Bar */}
            <div className="h-1 bg-muted">
              <motion.div
                className="h-full bg-gradient-to-r from-primary to-accent"
                initial={{ width: 0 }}
                animate={{ width: `${((currentStep + 1) / tourSteps.length) * 100}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>

            {/* Header with close button */}
            <div className="flex items-center justify-between p-4 pb-0">
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium">
                  Step {currentStep + 1} of {tourSteps.length}
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full"
                onClick={handleSkip}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Content */}
            <div className="p-6 pt-4">
              {/* Icon with animation */}
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", duration: 0.6, delay: 0.1 }}
                className="mb-6 flex justify-center"
              >
                <div className="relative">
                  <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg">
                    <step.icon className="h-10 w-10 text-primary-foreground" />
                  </div>
                  {/* Sparkle effects */}
                  <motion.div
                    className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-accent"
                    animate={{ scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                  <motion.div
                    className="absolute -bottom-1 -left-1 h-3 w-3 rounded-full bg-primary/60"
                    animate={{ scale: [1, 1.4, 1], opacity: [0.5, 0.8, 0.5] }}
                    transition={{ duration: 2.5, repeat: Infinity, delay: 0.5 }}
                  />
                </div>
              </motion.div>

              {/* Title */}
              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="text-2xl font-display font-bold text-center mb-3"
              >
                {step.title}
              </motion.h2>

              {/* Description */}
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-muted-foreground text-center leading-relaxed"
              >
                {step.description}
              </motion.p>
            </div>

            {/* Footer with navigation */}
            <div className="p-4 pt-2 flex items-center justify-between border-t bg-muted/30">
              <Button
                variant="ghost"
                onClick={handleSkip}
                className="text-muted-foreground hover:text-foreground"
              >
                Skip Tour
              </Button>

              <div className="flex items-center gap-2">
                {!isFirstStep && (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handlePrev}
                    className="h-10 w-10 rounded-full"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  onClick={handleNext}
                  className="rounded-full px-6 gap-2 bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70"
                >
                  {isLastStep ? 'Get Started' : 'Next'}
                  {!isLastStep && <ArrowRight className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            {/* Step indicators */}
            <div className="flex justify-center gap-2 pb-4">
              {tourSteps.map((_, index) => (
                <motion.button
                  key={index}
                  onClick={() => setCurrentStep(index)}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    index === currentStep 
                      ? 'w-6 bg-primary' 
                      : index < currentStep 
                        ? 'w-2 bg-primary/50' 
                        : 'w-2 bg-muted-foreground/30'
                  }`}
                  whileHover={{ scale: 1.2 }}
                  whileTap={{ scale: 0.9 }}
                />
              ))}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// Hook to reset the tour (useful for testing)
export function useOnboardingTour() {
  const resetTour = () => {
    localStorage.removeItem(TOUR_STORAGE_KEY);
    window.location.reload();
  };

  const hasCompletedTour = () => {
    return localStorage.getItem(TOUR_STORAGE_KEY) === 'true';
  };

  return { resetTour, hasCompletedTour };
}
