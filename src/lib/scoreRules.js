// How staff record a term a student did not sit. Used by every score upload
// page and template so the wording is identical everywhere.
//   empty  -> nothing recorded: the student was not in school that term, so the
//             term is NOT counted in their session average (e.g. joined later)
//   ABS    -> the student was in school but did not sit: recorded as 0 and the
//             term DOES count (e.g. missed the exam)
export const SCORE_RULE_CSV_LINE =
    '# EMPTY scores = student was NOT in school this term (not counted in their average). ' +
    'Type ABS = student WAS in school but did not sit (counts as 0)\n';
