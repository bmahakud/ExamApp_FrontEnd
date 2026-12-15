import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle,
  CheckCircle2,
  Clock,
  Globe,
  Mail,
  Phone,
  Play,
  Shield,
  ShieldOff,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import { api, getErrorMessage, extractApiError } from '../hooks/useApi';

interface PublicExam {
  id: number;
  exam_id: number;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  duration_minutes: number;
  total_questions: number;
  total_marks: number;
  max_attempts: number;
  is_public: boolean;
  institute_name: string;
  pattern: {
    id: number;
    name: string;
    total_questions: number;
    total_duration: number;
    total_marks: number;
  };
  created_by_name: string;
  public_allow_multiple_devices: boolean;
  public_allowed_ip_ranges: string[];
  public_token_expires_at?: string | null;
}

interface ExamAccessForm {
  first_name: string;
  last_name: string;
  email: string;
  phone?: string;
  student_id?: string;
  agree_to_terms: boolean;
}

interface AccessGrantedPayload {
  access_token: string;
  refresh_token: string;
  device_session?: { device_fingerprint?: string };
  exam_id: number;
  exam: {
    id: number;
    title: string;
    duration_minutes: number;
    total_questions: number;
    total_marks: number;
  };
  user: {
    id: number;
    email: string;
    first_name?: string;
    last_name?: string;
    role: string;
    institute?: {
      id: number;
      name: string;
    };
  };
  message: string;
}

export default function PublicExamAccess() {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const [exam, setExam] = useState<PublicExam | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [formData, setFormData] = useState<ExamAccessForm>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    student_id: '',
    agree_to_terms: false,
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [accessPayload, setAccessPayload] = useState<AccessGrantedPayload | null>(null);
  const [startingExam, setStartingExam] = useState(false);
  const [startExamError, setStartExamError] = useState<string | null>(null);

  // Fetch exam details
  useEffect(() => {
    const fetchExam = async () => {
      try {
        setLoading(true);
        if (!token) {
          setError('Invalid exam link');
          return;
        }

        const response = await api.get(`/exams/public-access/${token}/`);
        const examData = response.data;

        setExam({
          ...examData,
          id: examData.exam_id,
        });
      } catch (err: any) {
        const apiErr = extractApiError(err);
        const fallbackMessage = apiErr.status === 0
          ? 'We could not connect to the exam server. Please check your connection and try again.'
          : 'Failed to load exam details';
        setError(apiErr.status > 0 ? (apiErr.detail || fallbackMessage) : fallbackMessage);
        console.error('Error fetching exam:', err);
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      fetchExam();
    }
  }, [token]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.agree_to_terms) {
      setSubmitError('You must agree to the terms and conditions');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(null);

    try {
      const response = await api.post<AccessGrantedPayload>('/exams/public-access/', {
        token: token || '',
        ...formData,
      });

      const data: AccessGrantedPayload = response.data;

      if (!data.access_token || !data.refresh_token || !data.user?.id) {
        setSubmitError('Exam verification returned an incomplete session. Please try again.');
        return;
      }

      // AuthProvider needs both the access token and cached user after the setup redirect.
      localStorage.setItem('access_token', data.access_token);
      localStorage.setItem('refresh_token', data.refresh_token);
      localStorage.setItem('user_data', JSON.stringify(data.user));
      if (data.device_session?.device_fingerprint) {
        localStorage.setItem('device_fingerprint', data.device_session.device_fingerprint);
      } else {
        localStorage.removeItem('device_fingerprint');
      }
      localStorage.setItem(
        'public_exam_user',
        JSON.stringify({
          ...data.user,
          accessed_at: new Date().toISOString(),
          exam_id: data.exam_id,
        })
      );

      setAccessPayload(data);
      setSubmitSuccess('Great! You are verified for this session. When you are ready, continue to the secure exam.');
      setSubmitError(null);
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Unable to register for this exam. Check your connection and try again.'));
      console.error('Error registering for public exam:', extractApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleContinueToExam = async () => {
    if (!exam || !accessPayload) return;

    setStartingExam(true);
    setStartExamError(null);

    try {
      const response = await api.post('/exams/start-exam/', {
        exam_id: exam.id,
      });

      const attemptId = response?.data?.attempt?.id;

      if (attemptId) {
        // Persist metadata to restore context if tab reloads
        sessionStorage.setItem(
          'active_public_exam_session',
          JSON.stringify({
            examId: exam.id,
            attemptId,
            title: exam.title,
            startedAt: new Date().toISOString(),
          })
        );

        // Use hard redirect so AuthContext rehydrates with new tokens immediately
        window.location.href = `/exam-setup/${exam.id}?attempt=${attemptId}&public=1`;
      } else {
        setStartExamError('We received an unexpected response. Please try again.');
      }
    } catch (err: any) {
      console.error('Failed to initiate secure exam:', err);
      setStartExamError(getErrorMessage(err, 'Unable to create an exam session right now.'));
    } finally {
      setStartingExam(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const examMetrics = useMemo(() => {
    if (!exam) return [];

    return [
      {
        label: 'Duration',
        value: `${exam.duration_minutes} mins`,
        icon: Clock,
      },
      {
        label: 'Questions',
        value: exam.total_questions,
        icon: BookOpen,
      },
      {
        label: 'Total Marks',
        value: exam.total_marks,
        icon: Target,
      },
      {
        label: 'Max Attempts',
        value: exam.max_attempts,
        icon: Shield,
      },
    ];
  }, [exam]);

  const timeline = [
    {
      title: 'Access & Verification',
      description: 'Complete identity verification and accept integrity guidelines.',
    },
    {
      title: 'Secure Exam Environment',
      description: 'System checks your device, webcam and network before launch.',
    },
    {
      title: 'Attempt the Exam',
      description: 'Answer all questions within the allotted time under supervision.',
    },
    {
      title: 'Submit & Confirmation',
      description: 'Review your responses, submit and receive confirmation instantly.',
    },
    {
      title: 'Results & Feedback',
      description: 'Track your performance once evaluation is complete.',
    },
  ];

  const errorExperience = useMemo(() => {
    if (!error) return null;

    const normalized = error.toLowerCase();

    if (normalized.includes('ended')) {
      return {
        title: 'This exam session has concluded',
        subtitle: 'The examination window is closed and no longer accepts new candidates.',
        badge: 'Exam ended',
        icon: CheckCircle,
        tone: 'ended'
      };
    }

    if (normalized.includes('not started')) {
      return {
        title: 'You’re a bit early!',
        subtitle: 'The secure exam environment will be available once the scheduled start time arrives.',
        badge: 'Exam not started',
        icon: Calendar,
        tone: 'upcoming'
      };
    }

    if (normalized.includes('expired')) {
      return {
        title: 'This link has expired',
        subtitle: 'The public access link you used is no longer valid. Request a fresh access link from the exam organiser.',
        badge: 'Link expired',
        icon: ShieldOff,
        tone: 'expired'
      };
    }

    if (normalized.includes('not publicly accessible')) {
      return {
        title: 'Restricted access exam',
        subtitle: 'This assessment is limited to invited candidates only. Please contact your invigilator for access.',
        badge: 'Restricted exam',
        icon: Shield,
        tone: 'restricted'
      };
    }

    return {
      title: 'We couldn’t load this exam',
      subtitle: 'Something unexpected happened while preparing your exam experience. Refresh the page or try again shortly.',
      badge: 'Try again',
      icon: AlertCircle,
      tone: 'default'
    };
  }, [error]);

  if (loading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-white to-blue-50">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.12),_transparent_60%)]" />
        <div className="relative text-center text-slate-600">
          <div className="mx-auto mb-6 h-14 w-14 animate-spin rounded-full border-4 border-blue-500/60 border-t-transparent" />
          <p className="text-sm font-medium uppercase tracking-[0.25em] text-blue-600/80">
            Preparing your exam experience…
          </p>
        </div>
      </div>
    );
  }

  if (error || !exam) {
    return (
      <div className="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-white to-blue-50 px-4 py-16">
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute left-1/2 top-10 h-72 w-72 -translate-x-1/2 rounded-full bg-blue-100/60 blur-3xl" />
          <div className="absolute bottom-10 right-12 h-80 w-80 rounded-full bg-slate-100 blur-3xl" />
        </div>
        <div className="relative w-full max-w-2xl rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-2xl shadow-blue-100/50">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-blue-50 text-blue-600">
            {errorExperience?.icon ? (
              <errorExperience.icon className="h-10 w-10" />
            ) : (
              <AlertCircle className="h-10 w-10" />
            )}
          </div>
          <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-blue-600">
            {errorExperience?.badge || 'Status update'}
          </div>
          <h1 className="mt-6 text-2xl font-semibold text-slate-900">
            {errorExperience?.title || 'Exam not available'}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {errorExperience?.subtitle || error}
          </p>
          {error && errorExperience?.subtitle !== error && (
            <p className="mt-2 text-xs text-slate-400">({error})</p>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => navigate('/')}
              className="inline-flex items-center justify-center rounded-2xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/30 transition hover:bg-blue-500"
            >
              Go to dashboard
            </button>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50"
          >
              Try again
          </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh w-full bg-slate-50 lg:h-dvh lg:overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-48 left-1/2 h-[560px] w-[560px] -translate-x-1/2 rounded-full bg-blue-100/60 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-96 w-96 translate-x-24 bg-sky-100/50 blur-3xl" />
      </div>

      <div className="relative flex min-h-dvh w-full flex-col lg:h-full">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-3 py-3 sm:px-6 sm:py-4 border-b border-slate-200 bg-white/80 backdrop-blur-sm">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-blue-700 shadow-sm transition hover:bg-blue-50 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm sm:tracking-[0.2em]"
          >
            <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            Back
          </button>
          <span className="text-right text-[11px] uppercase tracking-wider text-slate-500 sm:text-sm">
            Secure Candidate Portal
          </span>
        </div>

        {/* Main Content - Full Width Grid */}
        <div className="min-h-0 flex-1 lg:overflow-hidden">
          <div className="grid w-full grid-cols-1 gap-4 p-3 sm:p-4 lg:h-full lg:grid-cols-12">
            {/* Left Column - Exam Info */}
            <div className="scrollbar-hide flex min-w-0 flex-col gap-3 lg:col-span-7 lg:overflow-y-auto lg:pr-2">
              {/* Exam Header Card */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-lg shadow-blue-100/40 flex-shrink-0">
                <div className="flex items-start justify-between gap-3 sm:gap-4">
                  <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                    <div className="rounded-xl bg-blue-50 p-2 sm:p-2.5 text-blue-600 shrink-0">
                      <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-[0.25em] text-blue-500">
                        Public Exam Access
                      </p>
                      <h1 className="mt-0.5 sm:mt-1 text-lg sm:text-2xl font-semibold text-slate-900 truncate">{exam.title}</h1>
                      {exam.institute_name && (
                        <p className="mt-0.5 text-xs sm:text-sm text-slate-500 truncate">
                          Hosted by {exam.institute_name}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="rounded-xl border border-blue-100 bg-blue-50 px-2.5 py-1 sm:px-3 sm:py-2 text-[11px] sm:text-xs font-medium uppercase tracking-wider sm:tracking-[0.2em] text-blue-600 whitespace-nowrap shrink-0">
                    ID #{exam.exam_id}
                  </div>
                </div>

                {exam.description && (
                  <p className="mt-4 text-sm leading-relaxed text-slate-600 line-clamp-2">
                    {exam.description}
                  </p>
                )}

                <div className="mt-4 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-4">
                  {examMetrics.map(({ label, value, icon: Icon }) => (
                    <div
                      key={label}
                      className="flex items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/80 px-3 py-2"
                    >
                      <div className="rounded-lg bg-white p-1.5 shadow-sm">
                        <Icon className="h-3.5 w-3.5 text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wider sm:tracking-[0.15em] text-blue-500 truncate">
                          {label}
                        </p>
                        <p className="text-sm sm:text-base font-semibold text-slate-900 truncate">{value}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-blue-600 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Opens</p>
                      <p className="break-words text-sm font-medium text-slate-900">{formatDate(exam.start_date)}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-blue-600 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Closes</p>
                      <p className="break-words text-sm font-medium text-slate-900">{formatDate(exam.end_date)}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Security Info - Compact */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-lg shadow-slate-200/60 flex-shrink-0">
                <div className="flex items-center gap-2 text-slate-900 mb-3">
                  <Shield className="h-5 w-5 text-blue-600" />
                  <h2 className="text-base font-semibold">Security & Integrity</h2>
                </div>
                <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 text-sm">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 mb-1">
                      <ShieldCheck className="h-4 w-4 text-blue-600" />
                      Proctored
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600">
                      AI monitoring ensures authentic participation.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 mb-1">
                      <Users className="h-4 w-4 text-blue-600" />
                      Verified
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600">
                      Identity validation before access.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 mb-1">
                      <Target className="h-4 w-4 text-blue-600" />
                      Timed
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600">
                      Timer starts immediately, cannot pause.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 mb-1">
                      <Globe className="h-4 w-4 text-blue-600" />
                      Controlled
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600">
                      Restricted to approved networks.
                    </p>
                  </div>
                </div>
              </div>

              {/* Timeline - Compact */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-lg shadow-slate-200/60 flex-shrink-0">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Sparkles className="h-5 w-5 text-blue-600" />
                  What Happens Next
                </h3>
                <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-2 sm:grid-cols-5">
                  {timeline.map((item, idx) => (
                    <div key={item.title} className="text-center">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700 mx-auto mb-1.5">
                        {idx + 1}
                      </div>
                      <h4 className="text-xs font-semibold text-slate-900 mb-1">{item.title}</h4>
                      <p className="text-[10px] leading-tight text-slate-600">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column - Form */}
            <div className="scrollbar-hide flex min-w-0 flex-col gap-3 lg:col-span-5 lg:overflow-y-auto">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-blue-100/40 flex-shrink-0">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold text-slate-900">Confirm Your Identity</h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    Provide accurate details to access the exam.
                  </p>
                </div>

                {!accessPayload ? (
                  <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="first_name"
                          className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500"
                        >
                          First Name *
                        </label>
                        <input
                          type="text"
                          id="first_name"
                          name="first_name"
                          required
                          value={formData.first_name}
                          onChange={handleInputChange}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 min-h-11 py-2 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-100"
                          placeholder="First name"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="last_name"
                          className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500"
                        >
                          Last Name *
                        </label>
                        <input
                          type="text"
                          id="last_name"
                          name="last_name"
                          required
                          value={formData.last_name}
                          onChange={handleInputChange}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 min-h-11 py-2 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-100"
                          placeholder="Last name"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="email"
                        className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500"
                      >
                        Email Address *
                      </label>
                      <div className="relative">
                        <Mail className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="email"
                          id="email"
                          name="email"
                          required
                          value={formData.email}
                          onChange={handleInputChange}
                          className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 min-h-11 py-2 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-100"
                          placeholder="you@example.com"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="phone"
                          className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500"
                        >
                          Phone
                        </label>
                        <div className="relative">
                          <Phone className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            type="tel"
                            id="phone"
                            name="phone"
                            value={formData.phone}
                            onChange={handleInputChange}
                            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 min-h-11 py-2 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-100"
                            placeholder="Optional"
                          />
                        </div>
                      </div>
                      <div>
                        <label
                          htmlFor="student_id"
                          className="mb-1 block text-xs font-semibold uppercase tracking-[0.15em] text-slate-500"
                        >
                          Student ID
                        </label>
                        <input
                          type="text"
                          id="student_id"
                          name="student_id"
                          value={formData.student_id}
                          onChange={handleInputChange}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 min-h-11 py-2 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-100"
                          placeholder="Optional"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                      <label className="flex items-start gap-2 text-xs text-slate-600">
                        <input
                          type="checkbox"
                          id="agree_to_terms"
                          name="agree_to_terms"
                          checked={formData.agree_to_terms}
                          onChange={handleInputChange}
                          className="mt-0.5 h-4 w-4 rounded border-blue-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span>
                          I confirm the information is accurate and agree to follow exam rules and proctoring requirements.
                        </span>
                      </label>
                    </div>

                    {submitError && (
                      <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                        <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
                        <p>{submitError}</p>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting || !formData.agree_to_terms}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-500/40 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {submitting ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          Verifying…
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4" />
                          Verify & Continue
                        </>
                      )}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
                      <CheckCircle2 className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                      <div>
                        <p className="font-semibold text-emerald-700">Access granted</p>
                        <p className="text-xs leading-relaxed text-emerald-600 mt-0.5">
                          {submitSuccess}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-slate-600">
                      <p className="font-semibold text-slate-900 mb-1.5">Next steps</p>
                      <ol className="space-y-1 list-decimal list-inside text-xs">
                        <li>Secure exam setup will launch</li>
                        <li>Complete camera & environment checks</li>
                        <li>Enter fullscreen to begin</li>
                      </ol>
                    </div>

                    {startExamError && (
                      <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                        <AlertCircle className="h-5 w-5 flex-shrink-0" />
                        <p>{startExamError}</p>
                      </div>
                    )}

                    <button
                      onClick={handleContinueToExam}
                      disabled={startingExam}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-400/40 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-slate-300"
                    >
                      {startingExam ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          Preparing…
                        </>
                      ) : (
                        <>
                          Enter Secure Exam
                          <Play className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4 text-slate-600 shadow-lg shadow-slate-200/60 flex-shrink-0">
                <h3 className="mb-2 text-sm font-semibold text-slate-900">Please remember</h3>
                <ul className="space-y-1 text-xs leading-relaxed">
                  <li>• Complete within allotted time</li>
                  <li>• Webcam & screen monitored</li>
                  <li>• No external resources allowed</li>
                  <li>• Violations may disqualify</li>
                  <li>• Details protected & secure</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
