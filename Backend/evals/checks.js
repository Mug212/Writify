const numbersIn = (text) => text.match(/\d+(?:[.,:]\d+)*/g) ?? [];

/**
 * Automatic checks: they catch clear failures, not bad wording or lost meaning.
 * Returns a list of problems, empty if the summary passes.
 */
export const checkSummary = ({ text, mustInclude = [], allowLonger = false }, summary) => {
  const problems = [];
  if (!summary.trim()) {
    return ['empty summary'];
  }
  if (!allowLonger && summary.length >= text.length) {
    problems.push('not shorter than the original');
  }
  for (const fact of mustInclude) {
    if (!summary.toLowerCase().includes(fact.toLowerCase())) {
      problems.push(`missing "${fact}"`);
    }
  }
  const known = new Set(numbersIn(text));
  for (const number of numbersIn(summary)) {
    if (!known.has(number)) {
      problems.push(`number not in the original: ${number}`);
    }
  }
  return problems;
};
