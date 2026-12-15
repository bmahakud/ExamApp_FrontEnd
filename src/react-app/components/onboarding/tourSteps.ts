export type TourStepPlacement = 'top' | 'bottom' | 'left' | 'right' | 'center';

export interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  selector: string;
  route: string;
  placement?: TourStepPlacement;
  nextButtonText?: string;
}

export type TourStepId = string;

// Simple 5-step tour that follows the natural workflow
export const onboardingTourSteps: OnboardingStep[] = [
  {
    id: 'step-1',
    title: '👋 Welcome to DashoExams!',
    description: 'This quick tour will show you how to create exams. The workflow is: Patterns → Exams → Results. Let\'s start!',
    selector: '[data-tour-id="nav-patterns"]',
    route: '/dashboard',
    placement: 'right',
    nextButtonText: 'Next',
  },
  {
    id: 'step-2',
    title: '📐 Step 1: Patterns',
    description: 'First, create a Pattern. Patterns define your exam structure - subjects, sections, question types, and marking schemes.',
    selector: '[data-tour-id="cta-create-pattern"]',
    route: '/patterns',
    placement: 'bottom',
    nextButtonText: 'Next',
  },
  {
    id: 'step-3',
    title: '📝 Step 2: Exams',
    description: 'After creating a pattern, create Exams using it. Each exam uses a pattern but can have different questions.',
    selector: '[data-tour-id="cta-create-exam"]',
    route: '/exams',
    placement: 'bottom',
    nextButtonText: 'Next',
  },
  {
    id: 'step-4',
    title: '📅 Scheduling',
    description: 'Schedule your exams and send invitations to students. Set time windows and configure access settings.',
    selector: '[data-tour-id="panel-scheduling"]',
    route: '/exams',
    placement: 'bottom',
    nextButtonText: 'Next',
  },
  {
    id: 'step-5',
    title: '🎉 You\'re Ready!',
    description: 'That\'s it! Create Pattern → Create Exam → Add Questions → Schedule → View Results. Start by creating your first pattern!',
    selector: '[data-tour-id="nav-patterns"]',
    route: '/exams',
    placement: 'right',
    nextButtonText: 'Finish',
  },
];

export const studentTourSteps: OnboardingStep[] = [
  {
    id: 'student-1',
    title: '👋 Welcome to DashoExams!',
    description: 'This quick tour shows how your Student Portal works: My Exams → Results → Analytics. Let\'s start!',
    selector: '',
    route: '/student-dashboard',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'student-2',
    title: '📝 My Exams',
    description: 'View all upcoming, ongoing, and completed exams assigned to you or joined via Public Access Link.',
    selector: '',
    route: '/student-exams',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'student-3',
    title: '📊 Exam Results',
    description: 'Check your scores, percentage, grade, section breakdown, and question-by-question review after results are released.',
    selector: '',
    route: '/results',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'student-4',
    title: '📈 Performance Analytics',
    description: 'Track your accuracy, speed, and subject-wise strengths across all attempted tests.',
    selector: '',
    route: '/student-analytics',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'student-5',
    title: '🎉 You\'re All Set!',
    description: 'Update your profile anytime here, or head back to My Exams whenever you\'re ready for your next test.',
    selector: '',
    route: '/student-profile',
    placement: 'center',
    nextButtonText: 'Finish',
  },
];

export const teacherTourSteps: OnboardingStep[] = [
  {
    id: 'teacher-1',
    title: '👋 Welcome, Teacher!',
    description: 'Your Teacher Portal lets you manage exams, evaluate subjective answers, track batches, and review student insights.',
    selector: '',
    route: '/teacher/dashboard',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'teacher-2',
    title: '📝 Assigned Exams',
    description: 'View and manage exams, question sets, and schedules for your classes.',
    selector: '',
    route: '/teacher/exams',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'teacher-3',
    title: '✍️ Answer Sheet Evaluation',
    description: 'Grade subjective answers, review recheck requests, and publish finalized scores.',
    selector: '',
    route: '/teacher/evaluation',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'teacher-4',
    title: '👥 My Batches',
    description: 'Monitor student batches, attendance, and batch-level exam participation.',
    selector: '',
    route: '/teacher/batches',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'teacher-5',
    title: '🎉 Insights Ready!',
    description: 'Use Insights to spot topic gaps and track student progress across exams.',
    selector: '',
    route: '/teacher/analytics',
    placement: 'center',
    nextButtonText: 'Finish',
  },
];

export const centerAdminTourSteps: OnboardingStep[] = [
  {
    id: 'center-1',
    title: '👋 Welcome, Centre Admin!',
    description: 'Manage your centre\'s exams, students, teachers, and batches from this portal.',
    selector: '',
    route: '/center-admin/dashboard',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'center-2',
    title: '📝 Centre Exams',
    description: 'Monitor scheduled exams, public access links, and live exam activity for your centre.',
    selector: '',
    route: '/center-admin/exams',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'center-3',
    title: '👥 People Management',
    description: 'Add and manage students, teachers, and centre staff.',
    selector: '',
    route: '/center-admin/people',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'center-4',
    title: '📚 Batches',
    description: 'Organize students into batches for targeted exam scheduling and reporting.',
    selector: '',
    route: '/center-admin/batches',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'center-5',
    title: '⚙️ Centre Settings',
    description: 'Configure your centre preferences and notifications anytime.',
    selector: '',
    route: '/center-admin/settings',
    placement: 'center',
    nextButtonText: 'Finish',
  },
];

export const superAdminTourSteps: OnboardingStep[] = [
  {
    id: 'superadmin-1',
    title: '👋 Welcome, Super Admin!',
    description: 'Manage institutes, users, exams, batches, and billing across the platform from this console.',
    selector: '',
    route: '/superadmin/dashboard',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'superadmin-2',
    title: '🏫 Institutes & Centers',
    description: 'Create and verify institutes, assign subdomains, and manage center hierarchies.',
    selector: '',
    route: '/superadmin/institutes',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'superadmin-3',
    title: '👥 User Management',
    description: 'View and manage students, teachers, center admins, and role permissions.',
    selector: '',
    route: '/superadmin/users',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'superadmin-4',
    title: '📝 Platform Exams',
    description: 'Monitor exams, schedules, and activity across all institutes.',
    selector: '',
    route: '/superadmin/exams',
    placement: 'center',
    nextButtonText: 'Next',
  },
  {
    id: 'superadmin-5',
    title: '💳 Billing & Finance',
    description: 'Configure global rates and generate or review institute invoices.',
    selector: '',
    route: '/superadmin/billing',
    placement: 'center',
    nextButtonText: 'Finish',
  },
];

export function getOnboardingStepsForRole(role?: string | null): OnboardingStep[] {
  const normalized = (role || '').toLowerCase();
  if (normalized === 'student') return studentTourSteps;
  if (normalized === 'teacher') return teacherTourSteps;
  if (normalized === 'center_admin' || normalized === 'centre_admin') return centerAdminTourSteps;
  if (normalized === 'super_admin' || normalized === 'platform_owner') return superAdminTourSteps;
  return onboardingTourSteps;
}

export const getTotalSteps = (steps: OnboardingStep[] = onboardingTourSteps) => steps.length;

export const getProgressPercentage = (currentIndex: number, totalSteps = onboardingTourSteps.length) => {
  if (totalSteps <= 0) return 0;
  return Math.round(((currentIndex + 1) / totalSteps) * 100);
};
