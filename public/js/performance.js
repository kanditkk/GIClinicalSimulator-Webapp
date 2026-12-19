import { completedAssessments } from './assessment-storage.js';
import { sampleStageResult } from './sample-assessment.js';

const stageNames = ['History', 'Physical Exam', 'DDx', 'Investigations', 'Diagnosis'];
const records = completedAssessments().map((record) => {
  const scores = record.stages.map((stage) => ({ ...sampleStageResult(stage), ...stage }));
  return {
    ...record,
    scores,
    total: scores.reduce((sum, stage) => sum + stage.score, 0),
    maximum: scores.reduce((sum, stage) => sum + stage.maxScore, 0),
  };
});

const count = records.length;
document.querySelector('#completed-count').textContent = `${count} completed ${count === 1 ? 'case' : 'cases'}`;
document.querySelector('#attempt-empty').hidden = count > 0;
document.querySelector('#attempt-columns').hidden = count === 0;
document.querySelector('#attempt-sort').hidden = count === 0;

const overall = records.map(({ total, maximum }) => ({ score: total, maxScore: maximum }));
const averages = document.querySelector('#performance-averages');
for (const label of ['Overall', ...stageNames]) {
  const entries = label === 'Overall'
    ? overall
    : records.flatMap(({ scores }) => scores.filter((stage) => stage.name === label));
  const group = document.createElement('div');
  const title = document.createElement('dt');
  title.textContent = label;
  const value = document.createElement('dd');
  if (entries.length) {
    const average = entries.reduce((sum, stage) => sum + stage.score, 0) / entries.length;
    const maximum = entries.reduce((sum, stage) => sum + stage.maxScore, 0) / entries.length;
    const denominator = document.createElement('small');
    denominator.textContent = ' / ' + maximum;
    value.append(average.toFixed(1), denominator);
  } else {
    value.textContent = '—';
  }
  group.append(title, value);
  averages.append(group);
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' });
const attempts = document.querySelector('#previous-attempts');
for (const record of records) {
  const item = document.createElement('li');
  const link = document.createElement('a');
  link.className = 'performance-row';
  link.href = './performance-review.html#' + encodeURIComponent(record.attemptId);
  const date = record.completedAt ? dateFormat.format(record.completedAt) : 'Date unavailable';
  const healthNumber = record.healthNumber || '—';
  const complaint = record.chiefComplaint || '—';
  const diagnosis = record.referenceDiagnosis || '—';
  link.setAttribute('aria-label', `Review ${date}, H/N ${healthNumber}, ${complaint}, ${diagnosis}, score ${record.total} out of ${record.maximum}`);
  for (const value of [date, healthNumber, complaint, diagnosis]) {
    const cell = document.createElement('span');
    cell.textContent = value;
    link.append(cell);
  }
  const score = document.createElement('span');
  score.className = 'attempt-score';
  const denominator = document.createElement('small');
  denominator.textContent = ' / ' + record.maximum;
  score.append(record.total, denominator);
  link.append(score);
  link.insertAdjacentHTML('beforeend', '<svg class="icon" aria-hidden="true"><use href="./assets/icons.svg#chevron-right"></use></svg>');
  item.append(link);
  attempts.append(item);
}
