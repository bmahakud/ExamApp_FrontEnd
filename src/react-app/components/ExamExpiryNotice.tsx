interface ExamExpiryNoticeProps {
  status: 'submitting' | 'confirmed' | 'unconfirmed';
  onViewResults: () => void;
}

export default function ExamExpiryNotice({ status, onViewResults }: ExamExpiryNoticeProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-6 text-center dark:bg-slate-950">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Assessment Expired</h1>
      <div role="status" className="max-w-md space-y-2 text-slate-600 dark:text-slate-400">
        <p>The allotted time for this test has ended. Please contact the administrator.</p>
        {status === 'submitting' && <p>Submitting your answers…</p>}
        {status === 'unconfirmed' && <p>We could not confirm that your test was submitted.</p>}
      </div>
      {status === 'confirmed' && (
        <button type="button" onClick={onViewResults} className="rounded-xl bg-blue-600 px-8 py-3 font-bold text-white hover:bg-blue-700">
          View Results
        </button>
      )}
    </main>
  );
}
