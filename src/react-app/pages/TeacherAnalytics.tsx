import { useState, useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router';
import {
  BookOpen,
  TrendingUp,
  AlertCircle,
  Eye,
  BarChart3,
  FileText,
  ArrowLeft,
  Users,
  Award,
} from 'lucide-react';
import { api, useApi } from '../hooks/useApi';

interface ExamItem {
  id: number;
  title: string;
  status: string;
  start_date: string;
  end_date: string;
  total_questions: number;
  total_marks: number;
}

interface AnalyticsDashboardData {
  exam?: {
    id: number;
    title: string;
    total_questions?: number;
    total_marks?: number;
  };
  statistics?: {
    total_attempts?: number;
    completed_attempts?: number;
    average_score?: number;
    average_percentage?: number;
    highest_score?: number;
    lowest_score?: number;
    pass_rate?: number;
  };
  histogram_data?: Array<{ range?: string; label?: string; count?: number }>;
  question_analytics?: Array<{
    question_id?: number;
    question_number?: number;
    question_text?: string;
    correct_rate?: number;
    accuracy?: number;
    attempts_count?: number;
  }>;
}

export default function TeacherAnalytics() {
  const { examId: paramExamId } = useParams<{ examId: string }>();
  const { data: examsData, loading: examsLoading, error: examsError } = useApi<
    { results?: ExamItem[] } | ExamItem[]
  >('/exams/exams/');

  const examsList: ExamItem[] = useMemo(
    () =>
      Array.isArray(examsData)
        ? examsData
        : Array.isArray(examsData?.results)
          ? examsData.results
          : [],
    [examsData]
  );

  const [selectedExamId, setSelectedExamId] = useState<string>(paramExamId || '');
  const [dashboard, setDashboard] = useState<AnalyticsDashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  useEffect(() => {
    if (paramExamId) {
      setSelectedExamId(paramExamId);
    } else if (!selectedExamId && examsList.length > 0) {
      setSelectedExamId(String(examsList[0].id));
    }
  }, [paramExamId, examsList, selectedExamId]);

  useEffect(() => {
    if (!selectedExamId) {
      setDashboardLoading(false);
      return;
    }
    const controller = new AbortController();
    setDashboardLoading(true);
    setDashboardError(null);

    api
      .get<AnalyticsDashboardData>(`/exams/exams/${selectedExamId}/analytics-dashboard/`, {
        signal: controller.signal,
      })
      .then((res) => {
        if (!controller.signal.aborted) {
          setDashboard(res.data || {});
        }
      })
      .catch((err) => {
        if (controller.signal.aborted || err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
          return;
        }
        console.error('Failed to load exam analytics dashboard:', err);
        setDashboardError('Unable to load analytics for the selected exam.');
        setDashboard(null);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setDashboardLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, [selectedExamId]);

  const stats = dashboard?.statistics || {};
  const selectedExam = examsList.find((e) => String(e.id) === selectedExamId);

  if (examsLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600 text-sm">Loading exams...</p>
        </div>
      </div>
    );
  }

  if (examsError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-slate-900 mb-2">Error Loading Analytics</h2>
          <p className="text-sm text-slate-600 mb-4">{examsError}</p>
          <Link
            to="/teacher/dashboard"
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
        {/* Header & Exam Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/teacher/dashboard"
              className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
              aria-label="Back to Dashboard"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Exam Analytics</h1>
              <p className="text-sm text-slate-600">
                Performance statistics and question insights
              </p>
            </div>
          </div>

          {examsList.length > 0 && (
            <div className="flex items-center gap-2">
              <label htmlFor="teacher-analytics-exam" className="text-xs font-medium text-slate-500">
                Exam:
              </label>
              <select
                id="teacher-analytics-exam"
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="text-sm border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {examsList.map((ex) => (
                  <option key={ex.id} value={String(ex.id)}>
                    {ex.title}
                  </option>
                ))}
              </select>
              {selectedExamId && (
                <Link
                  to={`/exams/${selectedExamId}/results-analytics`}
                  className="px-3 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Full Dashboard
                </Link>
              )}
            </div>
          )}
        </div>

        {examsList.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h2 className="text-base font-semibold text-slate-900">No exams found</h2>
            <p className="text-sm text-slate-500 mt-1">Create an exam to view analytics.</p>
          </div>
        ) : dashboardLoading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600 mx-auto mb-3"></div>
            <p className="text-sm text-slate-600">Loading exam analytics...</p>
          </div>
        ) : dashboardError ? (
          <div className="bg-white rounded-xl border border-red-200 p-8 text-center">
            <AlertCircle className="w-8 h-8 text-red-500 mx-auto mb-2" />
            <p className="text-sm text-red-700">{dashboardError}</p>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
                <div className="p-2.5 bg-blue-50 rounded-lg text-blue-600">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Total Attempts</p>
                  <p className="text-xl font-bold text-slate-900">{stats.total_attempts ?? 0}</p>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
                <div className="p-2.5 bg-emerald-50 rounded-lg text-emerald-600">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Average Score</p>
                  <p className="text-xl font-bold text-slate-900">
                    {stats.average_percentage != null
                      ? `${Number(stats.average_percentage).toFixed(1)}%`
                      : stats.average_score != null
                        ? Number(stats.average_score).toFixed(1)
                        : '0.0%'}
                  </p>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
                <div className="p-2.5 bg-amber-50 rounded-lg text-amber-600">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Highest Score</p>
                  <p className="text-xl font-bold text-slate-900">{stats.highest_score ?? 0}</p>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-3">
                <div className="p-2.5 bg-purple-50 rounded-lg text-purple-600">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Questions</p>
                  <p className="text-xl font-bold text-slate-900">
                    {dashboard?.exam?.total_questions ?? selectedExam?.total_questions ?? 0}
                  </p>
                </div>
              </div>
            </div>

            {/* Score Distribution */}
            {Array.isArray(dashboard?.histogram_data) && dashboard.histogram_data.length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-blue-600" />
                  Score Distribution
                </h2>
                <div className="space-y-2">
                  {dashboard.histogram_data.map((bin, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-xs">
                      <span className="w-24 text-slate-600 font-medium truncate">
                        {bin.range || bin.label || `Bin ${idx + 1}`}
                      </span>
                      <div className="flex-1 bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div
                          className="bg-blue-600 h-full rounded-full"
                          style={{ width: `${Math.min(100, (bin.count ?? 0) * 10)}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-semibold text-slate-700">
                        {bin.count ?? 0}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
