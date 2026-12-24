// Summarizes every case with the real AI, so it needs OPENAI_API_KEY and costs a little.
import 'dotenv/config';
import { mkdir, writeFile } from 'node:fs/promises';
import { getModel } from '../services/aiProvider.js';
import { summarizeText } from '../services/summarize.js';
import { cases } from './cases.js';
import { checkSummary } from './checks.js';

const results = await Promise.all(
  cases.map(async (item) => {
    try {
      const summary = await summarizeText(item.text);
      return { ...item, summary, problems: checkSummary(item, summary) };
    } catch (error) {
      return { ...item, summary: '', problems: [error.message] };
    }
  })
);

const passed = results.filter((result) => result.problems.length === 0).length;
const now = new Date().toISOString();
const report = [
  '# Summary evaluation',
  '',
  `Model: ${getModel()}. Run: ${now}. Automatic checks passed: ${passed}/${results.length}.`,
  '',
  'Automatic checks cannot judge meaning. Fill in each manual review.',
  ...results.flatMap(({ name, pass, summary, problems }) => [
    '',
    `## ${name}`,
    '',
    `- **Automatic:** ${problems.length ? `FAIL: ${problems.join('; ')}` : 'pass'}`,
    `- **What a pass looks like:** ${pass}`,
    '- **Manual review:** ',
    '',
    `> ${summary.replace(/\n/g, '\n> ')}`,
  ]),
  '',
].join('\n');

const folder = new URL('./results/', import.meta.url);
const file = `${now.replace(/[:.]/g, '-')}.md`;
await mkdir(folder, { recursive: true });
await writeFile(new URL(file, folder), report);

for (const { name, problems } of results) {
  console.log(problems.length ? `FAIL  ${name}: ${problems.join('; ')}` : `pass  ${name}`);
}
console.log(`\n${passed}/${results.length} passed. Review the wording in Backend/evals/results/${file}`);
process.exitCode = passed === results.length ? 0 : 1;
