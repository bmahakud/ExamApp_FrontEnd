import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api, getErrorMessage } from '../../hooks/useApi';
import { AttemptQuestions } from './RecentReviewAttempts';
import LaTeXRenderer from '../LaTeXRenderer';

const views = [
  { id: 'evaluations', label: 'Completed Evaluations' },
  { id: 'tasks', label: 'Completed Tasks' },
  { id: 'all', label: 'All Activity' },
] as const;

type View = typeof views[number]['id'];
type Evaluator = 'ai' | 'teacher' | 'mixed' | 'auto';

interface Script {
  kind: 'evaluation';
  attempt_id: number;
  exam_name: string;
  student_name: string;
  batch_name: string | null;
  marks_obtained: number;
  total_marks: number;
  evaluated_by: Evaluator;
  completed_at: string | null;
  review_status: 'requested' | 'answered' | 'none';
}

interface Task {
  kind: 'task';
  id: string;
  name: string;
  task_type_label: string;
  scope_label: string | null;
  triggered_by: string | null;
  status: string;
  duration_seconds: number | null;
  completed_at: string | null;
  detail?: string | null;
  affected_scripts?: { attempt_id: number; student_name: string }[];
}

interface ActivityPage {
  results: (Script | Task)[];
  counts: Record<View, number>;
  count: number;
  next: string | null;
  previous: string | null;
  filters: {
    batches: { id: string; name: string }[];
    task_types: { id: string; name: string }[];
  };
}

const evaluatorLabels: Record<Evaluator, string> = {
  ai: 'AI', teacher: 'Teacher', mixed: 'AI + Teacher', auto: 'Auto-graded',
};

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString() : '—';
}

function duration(seconds: number | null) {
  if (seconds === null) return '';
  const rounded = Math.max(0, Math.round(seconds));
  return rounded < 60 ? `${rounded}s` : `${Math.floor(rounded / 60)}m ${rounded % 60}s`;
}

export default function CompletedEvaluationActivity({ examId, refreshKey, onQueueChanged }: {
  examId: string;
  refreshKey: number;
  onQueueChanged: () => void;
}) {
  const [view, setView] = useState<View>('evaluations');
  const [search, setSearch] = useState('');
  const [batch, setBatch] = useState('');
  const [evaluator, setEvaluator] = useState('');
  const [taskType, setTaskType] = useState('');
  const [page, setPage] = useState(1);
  const [script, setScript] = useState<Script | null>(null);
  const [task, setTask] = useState<Task | null>(null);
  const params = new URLSearchParams({ view, page: String(page), page_size: '15' });
  if (search.trim()) params.set('search', search.trim());
  if (view === 'evaluations' && batch) params.set('batch', batch);
  if (view === 'evaluations' && evaluator) params.set('evaluator', evaluator);
  if (view === 'tasks' && taskType) params.set('task_type', taskType);
  const [revision, setRevision] = useState(0);
  const [response, setResponse] = useState<{ key: string; data?: ActivityPage; error?: string }>();
  const endpoint = examId ? `/evaluation/exams/${examId}/completed-activity/?${params}` : '';
  const requestKey = `${endpoint}:${refreshKey}:${revision}`;
  const loading = Boolean(endpoint && response?.key !== requestKey);
  const error = loading ? undefined : response?.error;
  const data = response?.data;
  const refetch = () => setRevision((current) => current + 1);

  useEffect(() => {
    if (!endpoint) return;
    const controller = new AbortController();
    api.get<ActivityPage>(endpoint, { signal: controller.signal }).then(({ data }) => {
      if (!controller.signal.aborted) setResponse({ key: requestKey, data });
    }).catch((err) => {
      if (!controller.signal.aborted) {
        setResponse({ key: requestKey, error: getErrorMessage(err, 'Could not load completed activity.') });
      }
    });
    return () => controller.abort();
  }, [endpoint, requestKey]);
  const control = 'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm';
  const action = 'rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50';
  const headers = view === 'evaluations'
    ? ['Student Name', 'Batch', 'Score', 'Evaluated By', 'Completed At', 'View Script']
    : ['Task Name / Type', 'Scope / Batch', 'Triggered By', 'Status & Duration', 'Completed At', 'Action'];

  function resetDetails() {
    setPage(1);
    setScript(null);
    setTask(null);
  }

  function scriptActions(row: Script) {
    return (
      <div className="flex flex-wrap gap-2">
        <Link className={action} to={`/exam-results/${row.attempt_id}`}>View Script</Link>
        <button type="button" className={action} onClick={() => { setTask(null); setScript(row); }}>
          Review questions
        </button>
      </div>
    );
  }

  function taskAction(row: Task) {
    return <button type="button" className={action} onClick={() => { setScript(null); setTask(row); }}>View details</button>;
  }

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5" aria-label="Completed activity">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="Completed view">
          {views.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={view === id}
              className={`rounded-lg px-3 py-2 text-sm font-semibold ${view === id ? 'bg-blue-600 text-white' : 'text-slate-700 hover:bg-white'}`}
              onClick={() => { setView(id); setSearch(''); resetDetails(); }}>
              {label}{!error && data ? ` (${data.counts[id]})` : ''}
            </button>
          ))}
        </div>
        <button type="button" className={action} disabled={!examId || loading} onClick={refetch}>Refresh activity</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <input className={control} value={search} aria-label="Search completed activity"
          placeholder={view === 'evaluations' ? 'Student name or roll number' : view === 'tasks' ? 'Task name' : 'Student name or task'}
          onChange={(event) => { setSearch(event.target.value); resetDetails(); }} />
        {view === 'evaluations' && <>
          <select className={control} aria-label="Batch" value={batch}
            onChange={(event) => { setBatch(event.target.value); resetDetails(); }}>
            <option value="">All Batches</option>
            {data?.filters.batches.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
          <select className={control} aria-label="Evaluator" value={evaluator}
            onChange={(event) => { setEvaluator(event.target.value); resetDetails(); }}>
            <option value="">All Evaluators</option>
            <option value="ai">AI</option><option value="teacher">Teacher</option>
            <option value="mixed">AI + Teacher</option><option value="auto">Auto-graded</option>
          </select>
        </>}
        {view === 'tasks' && <select className={control} aria-label="Task type" value={taskType}
          onChange={(event) => { setTaskType(event.target.value); resetDetails(); }}>
          <option value="">All Task Types</option>
          {data?.filters.task_types.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>}
      </div>
      {!examId && <p>Select an exam to see completed activity.</p>}
      {examId && loading && <p role="status">Loading completed activity…</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">Completed activity is unavailable. {error}</p>}
      {!loading && !error && data && (
        data.results.length === 0 ? <p className="py-6 text-sm text-slate-600">No matching completed activity.</p> :
          view === 'all' ? <ol className="divide-y divide-slate-200 rounded-xl border border-slate-200">
            {data.results.map((row) => (
              <li key={row.kind === 'evaluation' ? `evaluation-${row.attempt_id}` : `task-${row.id}`}
                className="flex flex-wrap items-center gap-3 p-3">
                <span className={`rounded-full px-2 py-1 text-xs font-bold ${row.kind === 'evaluation' ? 'bg-blue-100 text-blue-800' : 'bg-violet-100 text-violet-800'}`}>
                  {row.kind === 'evaluation' ? 'EVALUATION' : 'TASK'}
                </span>
                <span className="flex-1 font-medium">{row.kind === 'evaluation' ? row.student_name : row.name}</span>
                <time className="text-sm text-slate-600" dateTime={row.completed_at ?? undefined}>{formatDate(row.completed_at)}</time>
                {row.kind === 'evaluation' ? scriptActions(row) : taskAction(row)}
              </li>
            ))}
          </ol> : <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-700"><tr>{headers.map((label) => <th scope="col" key={label} className="whitespace-nowrap p-3">{label}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-200">
                {data.results.map((row) => row.kind === 'evaluation' ? <tr key={row.attempt_id}>
                  <td className="p-3 font-semibold">{row.student_name}
                    {row.review_status === 'requested' && <p className="text-xs text-amber-800">Awaiting Reply</p>}
                    {row.review_status === 'answered' && <p className="text-xs text-emerald-800">Replied</p>}
                  </td>
                  <td className="p-3">{row.batch_name || '—'}</td>
                  <td className="whitespace-nowrap p-3">{row.marks_obtained} / {row.total_marks}</td>
                  <td className="p-3">{evaluatorLabels[row.evaluated_by]}</td>
                  <td className="whitespace-nowrap p-3">{formatDate(row.completed_at)}</td>
                  <td className="p-3">{scriptActions(row)}</td>
                </tr> : <tr key={row.id}>
                  <td className="p-3 font-semibold">{row.name}<p className="text-xs font-normal text-slate-600">{row.task_type_label}</p></td>
                  <td className="p-3">{row.scope_label || '—'}</td>
                  <td className="p-3">{row.triggered_by || '—'}</td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-1 font-medium ${row.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'}`}>
                      {row.status.replace(/_/g, ' ')}
                    </span>
                    {row.duration_seconds !== null && <p className="mt-1">{duration(row.duration_seconds)}</p>}
                  </td>
                  <td className="whitespace-nowrap p-3">{formatDate(row.completed_at)}</td>
                  <td className="p-3">{taskAction(row)}</td>
                </tr>)}
              </tbody>
            </table>
          </div>
      )}
      {!loading && !error && data && (data.previous || data.next) && (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <span className="text-sm text-slate-600">Page {page} · {data.count} results</span>
          <button className={action} type="button" disabled={!data.previous} onClick={() => { setScript(null); setTask(null); setPage(page - 1); }}>Previous</button>
          <button className={action} type="button" disabled={!data.next} onClick={() => { setScript(null); setTask(null); setPage(page + 1); }}>Next</button>
        </div>
      )}
      {script && <div className="space-y-3 rounded-xl border border-slate-200 p-4">
        <button type="button" className={action} onClick={() => setScript(null)}>Close questions</button>
        <AttemptQuestions key={script.attempt_id} attempt={script} awaitingReply={false} onSaved={() => {
          refetch();
          onQueueChanged();
        }} />
      </div>}
      {task && <section className="space-y-2 rounded-xl border border-slate-200 p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-semibold">{task.name}</h3>
          <button type="button" className={action} onClick={() => setTask(null)}>Close details</button>
        </div>
        {task.detail ? (
          <LaTeXRenderer content={task.detail} className="break-words text-sm" />
        ) : (
          <p className="text-sm">No additional details were recorded.</p>
        )}
        {Boolean(task.affected_scripts?.length) && (
          <div>
            <h4 className="text-sm font-semibold">Affected scripts</h4>
            <ul className="mt-1 space-y-1">
              {task.affected_scripts?.map(({ attempt_id, student_name }) => (
                <li key={attempt_id}><Link className="text-sm text-blue-700 underline" to={`/exam-results/${attempt_id}`}>{student_name}</Link></li>
              ))}
            </ul>
          </div>
        )}
      </section>}
    </section>
  );
}
