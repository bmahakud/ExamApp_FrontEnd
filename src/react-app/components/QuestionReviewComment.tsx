import { useState } from 'react';
import { api, getErrorMessage } from '../hooks/useApi';

export interface QuestionReview {
  teacher_feedback?: string;
  review_request?: string;
  review_status?: string;
}

interface Props {
  review: QuestionReview;
  requestUrl?: string;
  feedbackUrl?: string;
  onSaved?: (review: QuestionReview) => void;
}

export default function QuestionReviewComment({ review, requestUrl, feedbackUrl, onSaved }: Props) {
  const [draft, setDraft] = useState(review.teacher_feedback ?? '');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const canRequest = requestUrl && !review.review_request && !review.review_status;
  const url = feedbackUrl || (canRequest ? requestUrl : undefined);
  const label = feedbackUrl ? 'Teacher feedback' : 'Explain what should be rechecked';

  async function save() {
    if (!url || saving || !draft.trim()) return;
    setSaving(true);
    setError('');
    try {
      const field = feedbackUrl ? 'teacher_feedback' : 'review_request';
      const { data } = await api.post<QuestionReview>(url, { [field]: draft.trim() });
      onSaved?.(data);
      setEditing(false);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not save the comment.'));
    } finally {
      setSaving(false);
    }
  }

  if (!url && !review.review_request && !review.teacher_feedback) return null;

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
      {review.review_request && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">Student recheck request</p>
            {review.review_status === 'requested' && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">Awaiting Reply</span>
            )}
          </div>
          <p className="mt-1 whitespace-pre-wrap break-words">{review.review_request}</p>
        </div>
      )}
      {review.teacher_feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-semibold">Teacher feedback</p>
            {review.review_status === 'answered' && (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900">Replied</span>
            )}
          </div>
          <p className="mt-1 whitespace-pre-wrap break-words">{review.teacher_feedback}</p>
        </div>
      )}
      {url && (editing ? (
        <form className="space-y-2" onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <label className="block font-medium">
            {label}
            <textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={4000}
              rows={3} required disabled={saving} className="mt-1 block w-full rounded-lg border border-slate-300 bg-white p-2" />
          </label>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <div className="flex gap-3">
            <button type="submit" disabled={saving || !draft.trim()}
              className="rounded-lg bg-blue-600 px-3 py-2 font-medium text-white disabled:opacity-50">
              {saving ? 'Saving…' : feedbackUrl ? 'Save feedback' : 'Send recheck request'}
            </button>
            <button type="button" disabled={saving} onClick={() => setEditing(false)} className="px-2">Cancel</button>
          </div>
        </form>
      ) : (
        <button type="button" className="font-semibold text-blue-700 hover:underline print:hidden"
          onClick={() => { setDraft(feedbackUrl ? review.teacher_feedback ?? '' : ''); setError(''); setEditing(true); }}>
          {feedbackUrl ? (review.teacher_feedback ? 'Edit feedback' : 'Write feedback') : 'Request recheck'}
        </button>
      ))}
    </div>
  );
}
