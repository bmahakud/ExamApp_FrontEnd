import LaTeXRenderer from './LaTeXRenderer';

export default function StudentAnswer({ answer }: { answer: string }) {
  // Check for empty or whitespace-only answers
  if (!answer || answer.trim() === '') {
    return <span className="text-slate-400 italic">Not attempted</span>;
  }

  try {
    const parsed = JSON.parse(answer);
    if (typeof parsed === 'object' && parsed !== null) {
      if (parsed.selected_choice) {
        return (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded uppercase">Selected: {parsed.selected_choice}</span>
            </div>

            {parsed.parts && parsed.parts[parsed.selected_choice] ? (
              <div className="space-y-3 pl-3 border-l-2 border-slate-200">
                {Object.entries(parsed.parts[parsed.selected_choice]).map(([key, value]: [string, any]) => (
                  <div key={key}>
                    <span className="text-[10px] font-bold text-slate-500 uppercase">Part {parseInt(key) + 1}</span>
                    <div className="text-sm text-slate-900 mt-1">
                      {value ? <LaTeXRenderer content={String(value)} /> : <span className="text-slate-400 italic">No answer provided</span>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-slate-900">
                {parsed.text ? <LaTeXRenderer content={parsed.text} /> : <span className="text-slate-400 italic">No text response provided</span>}
              </div>
            )}
          </div>
        );
      }
    }
  } catch {
    // Not a JSON or not our structured format, fall back to LaTeX rendering
  }

  // Render with LaTeX support for math formulas
  return <LaTeXRenderer content={answer} />;
}
