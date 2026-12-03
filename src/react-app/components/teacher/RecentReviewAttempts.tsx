import { useState } from 'react';
import { useApi } from '../../hooks/useApi';
import LaTeXRenderer from '../LaTeXRenderer';
import StudentAnswer from '../StudentAnswer';
import QuestionReviewComment, { type QuestionReview } from '../QuestionReviewComment';

interface ReviewAttempt {
  attempt_id: number;
  exam_name: string;
  student_name: string;
  submitted_at: string | null;
  review_status: 'requested' | 'answered' | 'pending' | 'none';
}

interface ReviewQuestion extends QuestionReview {
  id: number;
  question_number: number;
  question: { question_text: string };
  student_answer: string;
  evaluation_status: string;
  marks_obtained: number | string;
  max_marks: number | string;
  requires_review?: boolean;
}

const statusLabels = {
  requested: 'Recheck requested',
  answered: 'Feedback given',
  pending: 'Grading pending',
  none: 'No review requested',
};

export function AttemptQuestions({ attempt, awaitingReply, onSaved }: {
  attempt: Pick<ReviewAttempt, 'attempt_id' | 'exam_name' | 'student_name'>;
  awaitingReply: boolean;
  onSaved: () => void;
}) {
  const { data, loading, error } = useApi<ReviewQuestion[]>(`/evaluation/attempts/${attempt.attempt_id}/questions/`);
  const [updates, setUpdates] = useState<Record<number, QuestionReview>>({});
  if (loading) return <p role="status">Loading questions…</p>;
  if (error) return <p role="alert" className="text-red-700">{error}</p>;
  const questions = (data ?? []).map((question) => ({ ...question, ...updates[question.id] }))
    .filter((question) => !awaitingReply || question.review_status === 'requested');
  if (!questions.length) return <p>{awaitingReply ? 'No unanswered questions in this attempt.' : 'No questions are available for this attempt.'}</p>;

  return (
    <section className="space-y-3" aria-label={`Questions for ${attempt.student_name}`}>
      <h3 className="font-semibold text-slate-900">{attempt.exam_name} · {attempt.student_name}</h3>
      {questions.map((question) => (
        <article key={question.id} className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="font-semibold">Question {question.question_number}</p>
            <p className="text-sm text-slate-600">Marks {question.marks_obtained}/{question.max_marks}</p>
            <p className="text-sm text-slate-600">
              {question.requires_review ? 'Needs review' : question.evaluation_status.replace(/_/g, ' ')}
            </p>
          </div>
          <LaTeXRenderer content={question.question.question_text} />
          <div className="space-y-1 break-words text-sm">
            <p className="font-semibold">Student answer</p>
            <StudentAnswer answer={question.student_answer} />
          </div>
          <QuestionReviewComment
            review={question}
            feedbackUrl={`/evaluation/questions/${question.id}/feedback/`}
            onSaved={(review) => {
              setUpdates((current) => ({ ...current, [question.id]: review }));
              onSaved();
            }}
          />
        </article>
      ))}
    </section>
  );
}

export default function RecentReviewAttempts({ awaitingReply = false, onQueueChanged }: {
  awaitingReply?: boolean;
  onQueueChanged?: () => void;
}) {
  const endpoint = awaitingReply ? '/evaluation/review-attempts/?awaiting_reply=true' : '/evaluation/review-attempts/';
  const { data, loading, error, refetch } = useApi<{ attempts: ReviewAttempt[] }>(endpoint);
  const refreshQueue = () => {
    void refetch();
    onQueueChanged?.();
  };
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const attempts = data?.attempts ?? [];
  const selected = attempts.find((attempt) => attempt.attempt_id === selectedId);

  return (
    <section className="space-y-4 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">{awaitingReply ? 'Awaiting Reply' : 'Recent submitted tests'}</h2>
        <button type="button" onClick={refreshQueue} disabled={loading} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium">Refresh</button>
      </div>
      {loading && <p role="status">Loading attempts…</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!loading && !error && data && !attempts.length && (
        <p>{awaitingReply ? 'No recheck requests awaiting a reply' : 'No submitted attempts are available for review.'}</p>
      )}
      {!error && attempts.length > 0 && (
        <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {attempts.map((attempt) => (
            <li key={attempt.attempt_id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold">{attempt.exam_name} · {attempt.student_name}</p>
                <p className="text-sm text-slate-600">
                  {awaitingReply ? 'Awaiting Reply' : statusLabels[attempt.review_status]}
                  {attempt.submitted_at && ` · ${new Date(attempt.submitted_at).toLocaleString()}`}
                </p>
              </div>
              <button type="button" aria-expanded={selectedId === attempt.attempt_id}
                onClick={() => setSelectedId(selectedId === attempt.attempt_id ? null : attempt.attempt_id)}
                className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700">
                {selectedId === attempt.attempt_id ? 'Close questions' : 'Review questions'}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!error && selected && (
        <AttemptQuestions key={selected.attempt_id} attempt={selected} awaitingReply={awaitingReply} onSaved={refreshQueue} />
      )}
    </section>
  );
}
