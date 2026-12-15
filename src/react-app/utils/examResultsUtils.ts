export interface ExamScoreSummary {
  marksObtained: number | null;
  totalMarks: number;
  percentage: number | null;
  isPending: boolean;
  needsReview: boolean;
}

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null ? (value as UnknownRecord) : {};
}

export function toFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/**
 * Resolves authoritative marks_obtained, total_marks, percentage, pending status,
 * and needs_review strictly from the Results API response.
 * Note: overall_score is a correct-answer count and is never used as marksObtained.
 */
export function resolveExamScoreSummary(
  result: UnknownRecord | object | null | undefined
): ExamScoreSummary {
  if (!result) {
    return {
      marksObtained: null,
      totalMarks: 0,
      percentage: null,
      isPending: true,
      needsReview: false,
    };
  }

  const res = asRecord(result);
  const attempt = asRecord(res.attempt);
  const attemptExam = asRecord(attempt.exam);
  const sectionValues = Object.values(asRecord(res.section_results)).map(asRecord);

  // overall_score is a correct-answer count; only read marks_obtained or attempt.score
  const marksObtained =
    toFiniteNumber(res.marks_obtained) ?? toFiniteNumber(attempt.score);

  const percentage =
    toFiniteNumber(res.percentage) ?? toFiniteNumber(attempt.percentage);

  const apiTotalMarks = toFiniteNumber(res.total_marks);
  const examTotalMarks = toFiniteNumber(attemptExam.total_marks);
  const sectionSum = sectionValues.reduce(
    (sum, s) => sum + (toFiniteNumber(s.max_marks) ?? 0),
    0
  );

  let totalMarks = 0;
  if (apiTotalMarks !== null) {
    totalMarks = apiTotalMarks;
  } else if (examTotalMarks !== null) {
    totalMarks = examTotalMarks;
  } else if (sectionSum > 0) {
    totalMarks = sectionSum;
  }

  const gradingStatus = String(
    res.grading_status || res.status || attempt.status || ''
  ).toLowerCase();
  const hasPendingStatus =
    gradingStatus === 'pending' ||
    gradingStatus === 'pending_review' ||
    gradingStatus === 'evaluating';
  const hasAllPendingSections =
    sectionValues.length > 0 &&
    sectionValues.every((s) => String(s.status || '').toLowerCase() === 'pending_review');

  const isPending =
    marksObtained === null ||
    ((hasPendingStatus || hasAllPendingSections) &&
      toFiniteNumber(res.marks_obtained) === null);

  return {
    marksObtained,
    totalMarks,
    percentage,
    isPending,
    needsReview: Boolean(res.needs_review),
  };
}

/**
 * Formats attempt label using attempt_number when available, otherwise Attempt ID #<id>.
 */
export function formatAttemptLabel(
  result: UnknownRecord | object | null | undefined
): string {
  const res = asRecord(result);
  const attempt = asRecord(res.attempt);
  const attemptNumber =
    toFiniteNumber(attempt.attempt_number) ?? toFiniteNumber(res.attempt_number);
  if (attemptNumber !== null) {
    return `Attempt #${attemptNumber}`;
  }
  const dbId = attempt.id ?? res.id ?? '';
  return `Attempt ID #${String(dbId)}`;
}

/**
 * Formats question number using question_number only. Never substitutes question_id.
 */
export function formatQuestionNumberLabel(
  questionNumber: unknown,
  prefix: 'Q' | 'Question ' = 'Q'
): string {
  const num = toFiniteNumber(questionNumber);
  if (num !== null) {
    return `${prefix}${num}`;
  }
  return prefix === 'Q' ? 'Q# unavailable' : 'Question number unavailable';
}

export interface ReviewAnswerLike {
  key: string;
  question_id?: number;
  question_number?: number | null;
  marks?: number | null;
  max_marks?: number | null;
  user_marks?: number | null;
  marks_obtained?: number | null;
  evaluation_status?: string | null;
  status?: string | null;
  [k: string]: unknown;
}

/**
 * Sorts detailed_answers entries by API question_number (missing numbers last).
 * Never drops rows based on exam total_marks cap.
 */
export function sortDetailedAnswersByQuestionNumber<
  T extends Pick<ReviewAnswerLike, 'question_id' | 'question_number'>
>(
  detailedAnswers: Record<string, T> | null | undefined
): (T & { key: string })[] {
  if (!detailedAnswers) return [];
  const entries = Object.entries(detailedAnswers).map(([key, value]) => ({
    key,
    ...value,
  }));

  return entries.sort((a, b) => {
    const numA = toFiniteNumber(a.question_number);
    const numB = toFiniteNumber(b.question_number);
    if (numA !== null && numB !== null && numA !== numB) {
      return numA - numB;
    }
    if (numA !== null && numB === null) return -1;
    if (numA === null && numB !== null) return 1;
    const idA = toFiniteNumber(a.question_id) ?? 0;
    const idB = toFiniteNumber(b.question_id) ?? 0;
    if (idA !== idB) return idA - idB;
    return a.key.localeCompare(b.key);
  });
}

/**
 * Resolves question max_marks, marks_obtained (preserving 0), and pending status.
 */
export function resolveAnswerMarks(answer: ReviewAnswerLike): {
  maxMarks: number | null;
  marksObtained: number | null;
  isPending: boolean;
} {
  const maxMarks = toFiniteNumber(answer.max_marks) ?? toFiniteNumber(answer.marks);
  const marksObtained =
    toFiniteNumber(answer.marks_obtained) ?? toFiniteNumber(answer.user_marks);
  const evalStatus = String(
    answer.evaluation_status || answer.status || ''
  ).toLowerCase();
  const isPending =
    evalStatus === 'pending' ||
    evalStatus === 'pending_review' ||
    evalStatus === 'ungraded' ||
    marksObtained === null;

  return { maxMarks, marksObtained, isPending };
}
