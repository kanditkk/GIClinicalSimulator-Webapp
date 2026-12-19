import { sampleStageResult } from './sample-assessment.js';
import { completedAssessments } from './assessment-storage.js';

let assessment = null;
try {
  const attemptId = decodeURIComponent(location.hash.slice(1));
  if (attemptId) assessment = completedAssessments().find((record) => record.attemptId === attemptId);
} catch {
  assessment = null;
}

if (new URLSearchParams(location.search).get('from') === 'performance') {
  document.querySelector('.assessment-actions a').href = './performance.html';
  document.querySelector('.assessment-actions a').firstChild.textContent = 'My performance';
  document.querySelector('.case-menu a').href = './performance.html';
  document.querySelector('.case-menu a').textContent = 'My performance';
  if (assessment?.completedAt) {
    const reviewDate = document.querySelector('#assessment-review-date');
    reviewDate.textContent = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(assessment.completedAt);
    reviewDate.hidden = false;
  }
}

const feedbackList = document.querySelector('#stage-feedback-list');
const stageOrder = ['History', 'Physical Exam', 'DDx', 'Investigations', 'Diagnosis'];
const byName = new Map((assessment?.stages ?? []).map((stage) => [stage.name, stage]));
const formatStageDuration = (seconds = 0) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return String(minutes).padStart(2, '0') + ':' + String(remainingSeconds).padStart(2, '0');
};
const stages = stageOrder.map((name) => {
  const stage = byName.get(name) ?? { name, status: 'unavailable', evidence: '' };
  return { ...sampleStageResult(stage), ...stage };
});
const total = stages.reduce((sum, stage) => sum + stage.score, 0);
const maximum = stages.reduce((sum, stage) => sum + stage.maxScore, 0);
document.querySelector('#assessment-score').textContent = total + '/' + maximum;
document.querySelector('#assessment-score-fill').style.width = (total / maximum) * 100 + '%';

document.querySelector('#assessment-patient').textContent = assessment?.patient || 'Mali K.';
document.querySelector('#assessment-hn').textContent = assessment?.healthNumber || '0008714';
document.querySelector('#assessment-diagnosis').textContent =
  assessment?.finalDiagnosis || 'No diagnosis submitted';
document.querySelector('#assessment-reference').textContent =
  assessment?.referenceDiagnosis || 'Acute gastritis';

for (const stage of stages) {
  const { name } = stage;
  const article = document.createElement('details');
  article.className = 'panel stage-feedback-card';

  const top = document.createElement('summary');
  top.className = 'stage-feedback-top';
  const title = document.createElement('span');
  title.textContent = name === 'DDx' ? 'Differential Diagnosis' : name;
  const status = document.createElement('span');
  status.className = 'stage-status' + (stage.status === 'skipped' ? ' is-skipped' : '');
  const score = stage.score + '/' + stage.maxScore;
  status.textContent = score + ' · ' + formatStageDuration(stage.timeRemainingSeconds) + ' left';
  if (stage.timedOut) status.textContent += ' · Timed out';
  if (stage.status === 'skipped') status.textContent += ' · Skipped';
  top.append(title, status);

  const copy = document.createElement('p');
  copy.className = 'stage-feedback-copy';
  copy.textContent = stage.feedback;

  const evidence = document.createElement('div');
  evidence.className = 'stage-evidence';
  const evidenceLabel = document.createElement('p');
  evidenceLabel.className = 'stage-evidence-label';
  evidenceLabel.textContent = 'Encounter evidence';
  const evidenceText = document.createElement('p');
  evidenceText.className = stage.evidence?.trim() ? 'stage-evidence-text' : 'stage-empty-evidence';
  evidenceText.textContent = stage.evidence?.trim()
    ? stage.evidence.trim()
    : stage.status === 'skipped'
      ? 'This stage was skipped in this attempt.'
      : stage.status === 'completed'
        ? 'The stage was submitted without a saved record entry.'
        : 'No submitted encounter record was found for this stage.';
  evidence.append(evidenceLabel, evidenceText);

  article.append(top, copy, evidence);
  feedbackList.append(article);
}

if (!assessment) {
  document.querySelector('#assessment-empty').hidden = false;
}

document.querySelector('#assessment-title').focus();

if (assessment?.completedAt) {
  const reviewDate = document.querySelector('#assessment-review-date');
  reviewDate.textContent = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium' }).format(assessment.completedAt);
  reviewDate.hidden = false;
}
