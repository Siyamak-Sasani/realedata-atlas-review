import React, { useState, useEffect } from 'react';
import { X, ChevronLeft, ChevronRight, Check } from 'lucide-react';

export interface TourStep {
  id: string;
  title: string;
  description: string;
  targetElement?: string;
  action?: string;
}

interface OnboardingTourProps {
  tourId: string;
  steps: TourStep[];
  onComplete?: () => void;
  autoStart?: boolean;
}

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  tourId,
  steps,
  onComplete,
  autoStart = true,
}) => {
  const [isActive, setIsActive] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const storageKey = `tour-completed-${tourId}`;

  useEffect(() => {
    const isCompleted = localStorage.getItem(storageKey);
    if (!isCompleted && autoStart) {
      setTimeout(() => setIsActive(true), 500);
    }
  }, [tourId, autoStart, storageKey]);

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    localStorage.setItem(storageKey, 'true');
    setIsActive(false);
    setCurrentStep(0);
    onComplete?.();
  };

  const handleSkip = () => {
    localStorage.setItem(storageKey, 'true');
    setIsActive(false);
    setCurrentStep(0);
  };

  if (!isActive || steps.length === 0) return null;

  const step = steps[currentStep];
  const isLastStep = currentStep === steps.length - 1;

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={handleSkip} />
      
      {/* Mobile Optimized Modal */}
      <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 w-[90vw] sm:w-full sm:max-w-md md:max-w-lg">
        <div className="bg-white rounded-lg shadow-2xl p-4 sm:p-6 max-h-[90vh] overflow-y-auto" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))', paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          <div className="flex justify-between items-start mb-4">
            <div className="flex-1 pr-2">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <h3 className="text-lg sm:text-xl font-bold text-gray-900">{step.title}</h3>
                <span className="text-xs sm:text-sm text-gray-500 flex-shrink-0">
                  {currentStep + 1} / {steps.length}
                </span>
              </div>
              <div className="flex gap-1 mb-4">
                {steps.map((_, index) => (
                  <div
                    key={index}
                    className={`h-1 flex-1 rounded ${
                      index <= currentStep ? 'bg-blue-600' : 'bg-gray-200'
                    }`}
                  />
                ))}
              </div>
            </div>
            <button
              onClick={handleSkip}
              className="text-gray-400 hover:text-gray-600 flex-shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center -mr-2"
              aria-label="Close tour"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className="text-gray-600 mb-4 sm:mb-6 text-sm sm:text-base">{step.description}</p>

          {step.action && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 sm:mb-6">
              <p className="text-xs sm:text-sm text-blue-800">
                <strong>Try it:</strong> {step.action}
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
            <button
              onClick={handleSkip}
              className="text-gray-500 hover:text-gray-700 text-sm font-medium min-h-[44px] sm:min-h-0"
            >
              Skip Tour
            </button>

            <div className="flex gap-2">
              {currentStep > 0 && (
                <button
                  onClick={handlePrevious}
                  className="flex items-center justify-center gap-1 px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors min-h-[44px] flex-1 sm:flex-initial"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="sm:inline">Back</span>
                </button>
              )}
              
              <button
                onClick={handleNext}
                className="flex items-center justify-center gap-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors min-h-[44px] flex-1 sm:flex-initial"
              >
                {isLastStep ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Finish</span>
                  </>
                ) : (
                  <>
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export const resetTour = (tourId: string) => {
  localStorage.removeItem(`tour-completed-${tourId}`);
};

export const isTourCompleted = (tourId: string): boolean => {
  return localStorage.getItem(`tour-completed-${tourId}`) === 'true';
};
