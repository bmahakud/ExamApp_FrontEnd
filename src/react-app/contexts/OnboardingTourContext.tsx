import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import OnboardingOverlay from '@/react-app/components/onboarding/OnboardingOverlay';
import { getOnboardingStepsForRole, OnboardingStep } from '@/react-app/components/onboarding/tourSteps';
import { useAuthContext } from '@/react-app/contexts/AuthContext';

interface OnboardingTourContextValue {
  steps: OnboardingStep[];
  currentStepIndex: number;
  currentStep: OnboardingStep | null;
  isActive: boolean;
  hasCompleted: boolean;
  isPaused: boolean;
  ctaLabel: string;
  ctaTone: 'primary' | 'outline' | 'success';
  startTour: () => void;
  resumeTour: () => void;
  restartTour: () => void;
  nextStep: () => void;
  prevStep: () => void;
  skipTour: () => void;
  completeTour: () => void;
  totalSteps: number;
}

const OnboardingTourContext = createContext<OnboardingTourContextValue | undefined>(undefined);

const STORAGE_KEY = 'dashoexams:onboarding-tour';

interface StoredTourState {
  hasCompleted: boolean;
  lastStepIndex: number;
  isPaused: boolean;
}

const safeWindow = typeof window !== 'undefined' ? window : undefined;

export function OnboardingTourProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthContext();
  const roleKey = (user?.role || 'guest').toLowerCase();
  const storageKey = `${STORAGE_KEY}:${roleKey}`;

  const [isActive, setIsActive] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [hasCompleted, setHasCompleted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const pendingRouteRef = useRef<string | null>(null);

  const steps = useMemo(() => getOnboardingStepsForRole(user?.role), [user?.role]);
  const totalSteps = steps.length;
  const safeIndex = Math.min(currentStepIndex, Math.max(0, totalSteps - 1));
  const currentStep = steps[safeIndex] ?? null;

  // Hydrate from localStorage on mount or role change
  useEffect(() => {
    if (!safeWindow) return;
    setHydrated(false);
    try {
      const stored = safeWindow.localStorage.getItem(storageKey);
      if (stored) {
        const parsed: StoredTourState = JSON.parse(stored);
        setHasCompleted(Boolean(parsed.hasCompleted));
        setCurrentStepIndex(parsed.lastStepIndex ?? 0);
        setIsPaused(Boolean(parsed.isPaused));
      } else {
        setHasCompleted(false);
        setCurrentStepIndex(0);
        setIsPaused(false);
      }
    } catch (error) {
      console.warn('Failed to hydrate onboarding tour state', error);
    } finally {
      setHydrated(true);
    }
  }, [storageKey]);

  // Persist state
  useEffect(() => {
    if (!hydrated || !safeWindow) return;
    const derivedPaused =
      !isActive && !hasCompleted && (currentStepIndex > 0 || isPaused) ? true : isPaused;
    const payload: StoredTourState = {
      hasCompleted,
      lastStepIndex: currentStepIndex,
      isPaused: derivedPaused,
    };
    safeWindow.localStorage.setItem(storageKey, JSON.stringify(payload));
  }, [hydrated, hasCompleted, currentStepIndex, isActive, isPaused, storageKey]);

  // Automatically mark as paused if the user leaves mid-way
  useEffect(() => {
    if (!isActive && !hasCompleted && currentStepIndex > 0) {
      setIsPaused(true);
    }
  }, [isActive, hasCompleted, currentStepIndex]);

  // Ensure we land on the route that the step expects
  useEffect(() => {
    if (!isActive || !currentStep) return;
    const desired = currentStep.route.replace(/\/$/, '');
    const currentPath = location.pathname.replace(/\/$/, '');

    // Only navigate if we're not already on the correct route
    if (currentPath !== desired && !currentPath.startsWith(desired)) {
      if (pendingRouteRef.current === desired) return;
      pendingRouteRef.current = desired;
      // Small delay to prevent rapid navigation
      setTimeout(() => {
        navigate(currentStep.route);
      }, 100);
    }
  }, [isActive, currentStep, location.pathname, navigate]);

  // Clear pending flag once navigation is complete
  useEffect(() => {
    if (!pendingRouteRef.current) return;
    if (location.pathname.replace(/\/$/, '').startsWith(pendingRouteRef.current)) {
      pendingRouteRef.current = null;
    }
  }, [location.pathname]);

  const startTour = useCallback(() => {
    setCurrentStepIndex(0);
    setHasCompleted(false);
    setIsPaused(false);
    setIsActive(true);
  }, []);

  const resumeTour = useCallback(() => {
    setIsPaused(false);
    setIsActive(true);
  }, []);

  const restartTour = useCallback(() => {
    setCurrentStepIndex(0);
    setHasCompleted(false);
    setIsPaused(false);
    setIsActive(true);
  }, []);

  const completeTour = useCallback(() => {
    setIsActive(false);
    setHasCompleted(true);
    setIsPaused(false);
    setCurrentStepIndex(totalSteps - 1);
  }, [totalSteps]);

  const skipTour = useCallback(() => {
    setIsActive(false);
    setIsPaused(true);
  }, []);

  const nextStep = useCallback(() => {
    setCurrentStepIndex((prev) => {
      if (prev >= totalSteps - 1) {
        completeTour();
        return totalSteps - 1;
      }
      return prev + 1;
    });
  }, [totalSteps, completeTour]);

  const prevStep = useCallback(() => {
    setCurrentStepIndex((prev) => Math.max(prev - 1, 0));
  }, []);

  const status = useMemo(() => {
    if (isActive) return 'active';
    if (hasCompleted) return 'completed';
    if (isPaused || currentStepIndex > 0) return 'paused';
    return 'idle';
  }, [isActive, hasCompleted, currentStepIndex, isPaused]);

  const ctaLabel = useMemo(() => {
    switch (status) {
      case 'active':
        return 'Tour running';
      case 'completed':
        return 'Restart onboarding';
      case 'paused':
        return 'Resume onboarding';
      default:
        return 'Start onboarding';
    }
  }, [status]);

  const ctaTone: OnboardingTourContextValue['ctaTone'] = useMemo(() => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'paused':
        return 'outline';
      case 'active':
      default:
        return 'primary';
    }
  }, [status]);

  const contextValue = useMemo<OnboardingTourContextValue>(
    () => ({
      steps,
      currentStepIndex,
      currentStep,
      isActive,
      hasCompleted,
      isPaused: status === 'paused',
      ctaLabel,
      ctaTone,
      startTour,
      resumeTour,
      restartTour,
      nextStep,
      prevStep,
      skipTour,
      completeTour,
      totalSteps,
    }),
    [
      steps,
      currentStepIndex,
      currentStep,
      isActive,
      hasCompleted,
      status,
      ctaLabel,
      ctaTone,
      startTour,
      resumeTour,
      restartTour,
      nextStep,
      prevStep,
      skipTour,
      completeTour,
      totalSteps,
    ],
  );

  return (
    <OnboardingTourContext.Provider value={contextValue}>
      {children}
      <OnboardingOverlay
        controller={{
          isActive,
          currentStep,
          currentStepIndex,
          totalSteps,
          nextStep,
          prevStep,
          skipTour,
          completeTour,
        }}
      />
    </OnboardingTourContext.Provider>
  );
}

export function useOnboardingTour() {
  const context = useContext(OnboardingTourContext);
  if (!context) {
    throw new Error('useOnboardingTour must be used within OnboardingTourProvider');
  }
  return context;
}

