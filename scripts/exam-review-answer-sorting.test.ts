import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  resolveAnswerMarks,
  resolveExamScoreSummary,
  sortDetailedAnswersByQuestionNumber,
} from '../src/react-app/utils/examResultsUtils.ts';

test('sorted review rows retain question text, options and zero marks', () => {
  const rows = sortDetailedAnswersByQuestionNumber({
    later: { question_number: 2, question_text: 'Second', options: [], user_marks: 2 },
    first: { question_number: 1, question_text: 'First', options: [{ text: 'A' }], user_marks: 0 },
  });

  const text: string = rows[0].question_text;
  const option: string = rows[0].options[0].text;

  assert.deepEqual(rows.map((row) => row.key), ['first', 'later']);
  assert.equal(text, 'First');
  assert.equal(option, 'A');
  assert.equal(resolveAnswerMarks(rows[0]).marksObtained, 0);
});

test('review score uses awarded marks even when the correct-answer count differs', () => {
  const result = {
    overall_score: 21,
    marks_obtained: 84,
    total_marks: 100,
    percentage: 84,
  };

  assert.equal(resolveExamScoreSummary(result).marksObtained, 84);
  assert.equal(resolveExamScoreSummary({ ...result, marks_obtained: 0 }).marksObtained, 0);
  assert.equal(resolveExamScoreSummary({ ...result, marks_obtained: null }).isPending, true);
});
