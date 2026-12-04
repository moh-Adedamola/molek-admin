/** The empty-vs-ABS rule, shown on every score upload page. */
export function ScoreEntryRule() {
    return (
        <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">Student not in school vs. did not sit</p>
            <ul className="mt-2 space-y-1 list-disc pl-5">
                <li><strong>Leave all scores empty</strong> when the student was <strong>not in school</strong> that term (for example, joined later). Nothing is recorded and the term is <strong>not counted</strong> in their session average.</li>
                <li>Type <strong>ABS</strong> when the student <strong>was in school but did not sit</strong> (missed the test or exam). It is recorded as 0 and the term <strong>counts</strong>.</li>
                <li>Example: CA1 12, CA2 10, OBJ ABS, Theory ABS = sat the class tests, missed the exam (total 22).</li>
            </ul>
        </div>
    );
}
