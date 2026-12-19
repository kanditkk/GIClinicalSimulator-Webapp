import { generateSampleAssessment } from './sample-assessment.js';
import { saveAssessment } from './assessment-storage.js';

const BRIEFING_DURATION = 15;
const stageTimeLimits = {
  History: 5 * 60,
  'Physical Exam': 5 * 60,
  DDx: 2 * 60,
  Investigations: 5 * 60,
  Diagnosis: 2 * 60,
};

const patientDialog = document.querySelector('#patient-dialog');
const briefingTimer = document.querySelector('#briefing-timer');
const progressBar = document.querySelector('#briefing-progress-bar');
const startButton = document.querySelector('#start-consultation');
const timer = document.querySelector('#timer');
const stageTimeoutDialog = document.querySelector('#stage-timeout-dialog');
const stageTimeoutMessage = document.querySelector('#stage-timeout-message');
const stageTimeoutContinue = document.querySelector('#stage-timeout-continue');
const stageTimeoutProgressBar = document.querySelector('#stage-timeout-progress-bar');
const clinicalNotes = document.querySelector('#clinical-notes');
const notesStatus = document.querySelector('#notes-status');
const recordTabs = document.querySelectorAll('.record-tab');
const recordsList = document.querySelector('#records-list');

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return String(minutes).padStart(2, '0') + ':' + String(remaining).padStart(2, '0');
}

let briefingFrame;
let briefingDeadline;
let consultationStarted = false;
let timerUpdate;
let stageStartedAt;
const stageTimeRemaining = {};
const timedOutStages = new Set();
const TIMEOUT_DIALOG_DURATION = 5;
let timeoutDialogDeadline;
let timeoutDialogFrame;

function startBriefing() {
  patientDialog.showModal();

  briefingDeadline = Date.now() + BRIEFING_DURATION * 1000;

  updateBriefing();
}

function updateBriefing() {
  const remaining = Math.max(0, briefingDeadline - Date.now());

  briefingTimer.textContent = formatTime(Math.ceil(remaining / 1000));

  const progress = remaining / (BRIEFING_DURATION * 1000);

  progressBar.style.transform = `scaleX(${progress})`;

  if (remaining <= 0) {
    startConsultation();
    return;
  }

  briefingFrame = requestAnimationFrame(updateBriefing);
}

function startConsultation() {
  if (consultationStarted) return;

  consultationStarted = true;
  syncNextButton();

  cancelAnimationFrame(briefingFrame);
  patientDialog.close();

  stageStartedAt = Date.now();
  updateStageTimer();
}

function updateStageTimer() {
  const stageName = stageNames[stageIndex];
  const timeLimit = stageTimeLimits[stageName] ?? 0;
  const elapsed = Math.floor((Date.now() - stageStartedAt) / 1000);
  const remaining = Math.max(0, timeLimit - elapsed);

  timer.textContent = formatTime(remaining);
  timer.setAttribute('aria-label', stageName + ' time remaining ' + timer.textContent);
  if (remaining === 0) {
    if (ixDialog?.open) {
      timerUpdate = setTimeout(updateStageTimer, 250);
      return;
    }
    const nextLabel = stageItems[stageIndex + 1]?.textContent.trim() ?? 'debrief';
    stageTimeoutMessage.textContent = 'Time limit reached';
    stageTimeoutContinue.textContent = `Continue to ${nextLabel}`;
    stageTimeoutDialog.showModal();
    document.querySelector('#stage-timeout-title').focus();
    timeoutDialogDeadline = Date.now() + TIMEOUT_DIALOG_DURATION * 1000;
    updateTimeoutDialog();
    return;
  }
  timerUpdate = setTimeout(updateStageTimer, 250);
}

function updateTimeoutDialog() {
  const remaining = Math.max(0, timeoutDialogDeadline - Date.now());
  stageTimeoutProgressBar.style.transform = `scaleX(${remaining / (TIMEOUT_DIALOG_DURATION * 1000)})`;
  if (remaining === 0) {
    continueAfterTimeout();
    return;
  }
  timeoutDialogFrame = requestAnimationFrame(updateTimeoutDialog);
}

function continueAfterTimeout() {
  if (!stageTimeoutDialog.open) return;
  cancelAnimationFrame(timeoutDialogFrame);
  timedOutStages.add(stageNames[stageIndex]);
  stageTimeRemaining[stageNames[stageIndex]] = 0;
  confirmation.hidden = true;
  jumping = false;
  stageTimeoutDialog.close();
  if (stageNames[stageIndex] === 'Investigations') {
    clearTimeout(ixResultTimer);
    if (ixDialog.open) ixDialog.close();
  }
  advanceStage();
}

stageTimeoutDialog.addEventListener('cancel', (event) => event.preventDefault());
stageTimeoutDialog.addEventListener('close', () => cancelAnimationFrame(timeoutDialogFrame));
stageTimeoutContinue.addEventListener('click', continueAfterTimeout);

startButton.addEventListener('click', startConsultation);

patientDialog.addEventListener('cancel', (event) => {
  event.preventDefault();
});

let notesSaveTimer;
const attemptId = location.hash.slice(1) || history.state?.demoAttempt || crypto.randomUUID();
history.replaceState({ ...history.state, demoAttempt: attemptId }, '');
const statusKey = 'gi-attempt-status:' + attemptId;
const notesKey = 'gi-attempt-notes:' + attemptId;

clinicalNotes.addEventListener('input', () => {
  notesStatus.textContent = '';
  clearTimeout(notesSaveTimer);

  notesSaveTimer = setTimeout(() => {
    sessionStorage.setItem(notesKey, clinicalNotes.value);
    notesStatus.textContent = 'Saved';
  }, 350);
});

clinicalNotes.value = sessionStorage.getItem(notesKey) || '';

function selectRecordTab(tab) {
  recordTabs.forEach((otherTab) => {
    const isActive = otherTab === tab;
    otherTab.classList.toggle('is-active', isActive);
    otherTab.setAttribute('aria-selected', String(isActive));
  });

  recordsList.setAttribute('aria-labelledby', tab.id);
  updateRecordView();
}

const recordStages = {
  'record-tab-hx': ['History', 'History Taking'],
  'record-tab-pe': ['Physical Exam', 'Physical Exam'],
  'record-tab-ddx': ['DDx', 'Differential Diagnosis'],
  'record-tab-ix': ['Investigations', 'Investigations'],
};
const recordNotice = document.querySelector('#record-notice');

function updateRecordView() {
  const selected = recordsList.getAttribute('aria-labelledby');
  const [stage, label] = recordStages[selected];
  const finished = stageIndex > stageNames.indexOf(stage);
  historyRecord.hidden = selected !== 'record-tab-hx' || !finished;
  examRecord.hidden = selected !== 'record-tab-pe' || !finished;
  ddxRecord.hidden = selected !== 'record-tab-ddx' || !finished;
  ixRecord.hidden = selected !== 'record-tab-ix' || !finished;
  recordNotice.hidden =
    (!historyRecord.hidden && historyRecord.childElementCount > 0) ||
    (!examRecord.hidden && examRecord.childElementCount > 0) ||
    (!ddxRecord.hidden && ddxRecord.childElementCount > 0) ||
    (!ixRecord.hidden && ixRecord.childElementCount > 0);
  recordNotice.textContent = skippedStages.has(stage)
    ? 'This stage was skipped.'
    : finished
      ? 'No entries recorded.'
      : 'This record will appear here after you finish ' + label + '.';
}

recordTabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectRecordTab(tab));

  tab.addEventListener('keydown', (event) => {
    const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;

    if (!direction) return;

    event.preventDefault();
    const nextIndex = (index + direction + recordTabs.length) % recordTabs.length;
    const nextTab = recordTabs[nextIndex];

    nextTab.focus();
    selectRecordTab(nextTab);
  });
});

const stageItems = [...document.querySelectorAll('.stage-progress .stage')];
const stageNames = stageItems.map((item) => item.dataset.stage ?? item.textContent.trim());
const stagePrompts = [
  {
    title: 'Finish history taking?',
    action: 'Finish history',
    description: "You can't ask further questions.",
  },
  {
    title: 'Finish physical examination?',
    action: 'Finish examination',
    description: "You can't perform further examinations.",
  },
  {
    title: 'Submit differential diagnosis?',
    action: 'Submit DDx',
    description: "You can't change your submitted diagnoses.",
  },
  {
    title: 'Submit investigation orders?',
    action: 'Submit orders',
    description: "You can't add or remove tests after submission. Results stay available in Ix.",
  },
  {
    title: 'Finish this case?',
    action: 'Submit diagnosis',
    description: 'Your diagnosis will be final.',
  },
];
const nextButton = document.querySelector('#stage-next');
const actions = document.querySelector('#stage-actions');
const jump = document.querySelector('#stage-jump');
const skippedStages = new Set();
const finalAnswer = document.querySelector('#final-answer');
let jumping = false;
finalAnswer.addEventListener('input', () =>
  setStageReady('Diagnosis', Boolean(finalAnswer.value.trim())),
);
const confirmation = document.querySelector('#stage-confirm');
const cancelButton = document.querySelector('#stage-cancel');
const submitButton = document.querySelector('#stage-submit');
const stageTitle = document.querySelector('#stage-title');
// Exercise the empty panel shells on the local development server.
const previewStages =
  ['localhost', '127.0.0.1'].includes(location.hostname) &&
  new URLSearchParams(location.search).get('preview') === 'stages';
let stageIndex = 0;
let stageReady = false;

const composer = document.querySelector('.history-composer');
const question = document.querySelector('#history-question');
const send = composer.querySelector('button');
const log = document.querySelector('.history-log');
const historyRecord = document.querySelector('#history-record');
const draftHistory = document.createDocumentFragment();
const count = document.querySelector('#history-count');
let answered = 0;
let replyPending = false;

function demoReply(text) {
  if (/ร้าว|radiat|spread/i.test(text)) return 'ไม่ค่ะ ปวดอยู่แค่ตรงลิ้นปี่';
  if (/เมื่อไหร่|นาน|เริ่ม|when|long|start/i.test(text)) return 'เริ่มปวดตั้งแต่เมื่อคืนค่ะ';
  if (/ตรงไหน|บริเวณ|where/i.test(text)) return 'ปวดตรงลิ้นปี่ค่ะ';
  if (/อย่างไร|ยังไง|แบบไหน|ลักษณะ|อาหาร|กิน|meal|food|feel|describe|burn/i.test(text))
    return 'รู้สึกแสบร้อนค่ะ พอกินข้าวแล้วก็ยิ่งปวด';
  return 'ไม่แน่ใจค่ะ ช่วยถามให้เจาะจงอีกนิดได้ไหมคะ';
}

function addMessage(speaker, text, learner = false) {
  const message = document.createElement('div');
  message.className = learner ? 'chat-message learner' : 'chat-message';
  const label = document.createElement('span');
  label.textContent = speaker;
  const bubble = document.createElement('p');
  bubble.textContent = text;
  if (/[ก-๛]/.test(text)) bubble.lang = 'th';
  message.append(label, bubble);
  log.append(message);
  log.scrollTop = log.scrollHeight;
  return bubble;
}

function updateSend() {
  send.disabled = replyPending || !question.value.trim();
}
question.addEventListener('input', updateSend);
composer.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = question.value.trim();
  if (!text || replyPending || !consultationStarted || stageIndex !== 0) return;
  replyPending = true;
  question.value = '';
  setStageReady('History', false);
  updateSend();
  addMessage('You', text, true);
  const pending = addMessage('Patient', '');
  const status = document.createElement('span');
  status.className = 'sr-only';
  status.textContent = 'Waiting for a reply';
  const dots = document.createElement('span');
  dots.className = 'reply-dots';
  dots.setAttribute('aria-hidden', 'true');
  dots.textContent = '...';
  pending.append(status, dots);
  question.focus();
  setTimeout(() => {
    const reply = demoReply(text);
    pending.lang = 'th';
    pending.textContent = reply;
    log.scrollTop = log.scrollHeight;
    const pair = document.createElement('div');
    const request = document.createElement('dt');
    request.textContent = text;
    if (/[ก-๛]/.test(text)) request.lang = 'th';
    const response = document.createElement('dd');
    response.lang = 'th';
    response.textContent = reply;
    pair.append(request, response);
    draftHistory.append(pair);
    answered++;
    count.textContent = answered + (answered === 1 ? ' question' : ' questions');
    replyPending = false;
    updateSend();
    setStageReady('History', true);
  }, 450);
});
const examComposer = document.querySelector('.exam-composer');
const examInput = examComposer.querySelector('input');
const perform = examComposer.querySelector('button');
const examLog = document.querySelector('.exam-log');
const examCount = document.querySelector('#exam-count');
const examTemplate = document.querySelector('#exam-entry');
const examRecord = document.querySelector('#exam-record');
let examPending = false;
let returnedFindings = 0;

function demoFinding(request) {
  if (/appearance|distress|general condition|ลักษณะทั่วไป/i.test(request))
    return 'Alert and speaking comfortably. No visible distress.';
  if (/palpat|tender|guarding|คลำ/i.test(request))
    return 'Mild epigastric tenderness. No guarding.';
  if (/bowel sounds|auscult.*abd|ฟัง.*ท้อง/i.test(request)) return 'Bowel sounds are present.';
  if (/inspect.*abd|distension|scars|ดู.*ท้อง/i.test(request))
    return 'The abdomen is flat, with no visible scars or distension.';
  return null;
}

function updatePerform() {
  perform.disabled = examPending || !examInput.value.trim();
}
examInput.addEventListener('input', updatePerform);
examComposer.addEventListener('submit', (event) => {
  event.preventDefault();
  const request = examInput.value.trim();
  if (!request || examPending || stageNames[stageIndex] !== 'Physical Exam') return;
  examPending = true;
  setStageReady('Physical Exam', false);
  examInput.value = '';
  updatePerform();
  const card = examTemplate.content.firstElementChild.cloneNode(true);
  const number = examLog.childElementCount + 1;
  card.querySelector('.exam-number').textContent = String(number).padStart(2, '0');
  card.querySelector('.exam-request').textContent = request;
  examLog.append(card);
  examCount.textContent = number + (number === 1 ? ' examination' : ' examinations');
  examLog.scrollTop = examLog.scrollHeight;
  examInput.focus();

  setTimeout(() => {
    const finding = demoFinding(request);
    card.querySelector('p').textContent = finding ?? 'No demo finding available for this request.';
    if (finding) {
      const pair = document.createElement('div');
      const term = document.createElement('dt');
      const result = document.createElement('dd');
      term.textContent = request;
      result.textContent = finding;
      pair.append(term, result);
      examRecord.append(pair);
      returnedFindings++;
    }
    examPending = false;
    updatePerform();
    setStageReady('Physical Exam', returnedFindings > 0);
  }, 450);
});

const ddxEditor = document.querySelector('#ddx-editor');
const ddxRows = [...ddxEditor.querySelectorAll('li')];
const ddxInputs = ddxRows.map((row) => row.querySelector('input'));
const ddxCount = document.querySelector('#ddx-count');
const ddxRecord = document.querySelector('#ddx-record');

function updateRanking() {
  const filled = ddxInputs.map((input) => Boolean(input.value.trim()));
  const total = filled.filter(Boolean).length;
  ddxCount.textContent = total + ' of 3';
  ddxRows.forEach((row, index) => {
    row.querySelector('[data-action="up"]').disabled = !filled[index] || index === 0;
    row.querySelector('[data-action="down"]').disabled = !filled[index] || !filled[index + 1];
    row.querySelector('[data-action="remove"]').disabled = !filled[index];
  });
  setStageReady('DDx', total > 0 && filled.slice(0, total).every(Boolean));
}

ddxEditor.addEventListener('input', updateRanking);
ddxEditor.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled || stageNames[stageIndex] !== 'DDx') return;
  const index = ddxRows.indexOf(button.closest('li'));
  const values = ddxInputs.map((input) => input.value);
  let target = index;
  if (button.dataset.action === 'remove') {
    values.splice(index, 1);
    const remaining = values.filter((value) => value.trim());
    ddxInputs.forEach((input, i) => {
      input.value = remaining[i] ?? '';
    });
    target = Math.min(index, remaining.length);
  } else {
    target += button.dataset.action === 'up' ? -1 : 1;
    ddxInputs[index].value = values[target];
    ddxInputs[target].value = values[index];
  }
  updateRanking();
  ddxInputs[target].focus();
});

const ixEditor = document.querySelector('#ix-editor');
const ixQuery = document.querySelector('#ix-query');
const ixMatches = document.querySelector('#ix-matches');
const ixOrder = document.querySelector('#ix-order');
const ixCount = document.querySelector('#ix-count');
const ixRecord = document.querySelector('#ix-record');
const ixDialog = document.querySelector('#ix-dialog');
const ixResults = document.querySelector('#ix-results');
// Fictional results for the local Mali K. case, in display order.
const testsByDepartment = {
  Chemistry: [
    ['Amylase', '58', 'U/L', '30–110'],
    ['Bilirubin, total', '0.7', 'mg/dL', '0.2–1.2'],
    ['Creatinine', '0.8', 'mg/dL', '0.5–1.1'],
    ['Lipase', '34', 'U/L', '13–60'],
  ],
  Hematology: [
    ['Hemoglobin', '13.2', 'g/dL', '12.0–16.0'],
    ['White blood cell count', '7.8', '×10⁹/L', '4.0–11.0'],
  ],
};
const selectedTests = new Set();
let ixSearchTimer;
let ixResultTimer;
let ixSubmitted = false;

function clearTestSearch() {
  clearTimeout(ixSearchTimer);
  ixMatches.hidden = true;
  ixQuery.setAttribute('aria-expanded', 'false');
  ixMatches.replaceChildren();
}

function moveInvestigationFocus(event) {
  const options = [...ixMatches.querySelectorAll('[role="option"]')];
  if (!options.length) return;
  const currentIndex = options.indexOf(document.activeElement);
  let nextIndex;
  if (event.key === 'ArrowDown') nextIndex = Math.min(currentIndex + 1, options.length - 1);
  else if (event.key === 'ArrowUp') nextIndex = Math.max(currentIndex - 1, -1);
  else if (event.key === 'Home') nextIndex = 0;
  else if (event.key === 'End') nextIndex = options.length - 1;
  else if (event.key === 'Escape') nextIndex = -1;
  else return;
  event.preventDefault();
  (nextIndex === -1 ? ixQuery : options[nextIndex]).focus();
}

ixQuery.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown' && !ixMatches.hidden) {
    const firstOption = ixMatches.querySelector('[role="option"]');
    if (firstOption) {
      event.preventDefault();
      firstOption.focus();
    }
    return;
  }
  if (event.key === 'Escape' && !ixMatches.hidden) {
    event.preventDefault();
    clearTestSearch();
  }
});

ixMatches.addEventListener('keydown', moveInvestigationFocus);

function renderTestOrder() {
  ixOrder.replaceChildren();
  for (const [department, tests] of Object.entries(testsByDepartment)) {
    const ordered = tests.filter((test) => selectedTests.has(test));
    if (!ordered.length) continue;
    const heading = document.createElement('h3');
    heading.className = 'ix-department';
    heading.textContent = department;
    ixOrder.append(heading);
    for (const test of ordered) {
      const row = document.createElement('div');
      row.className = 'ix-order-row';
      const name = document.createElement('span');
      name.textContent = test[0];
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.disabled = ixSubmitted;
      remove.setAttribute('aria-label', 'Remove ' + test[0]);
      remove.innerHTML =
        '<svg class="icon" aria-hidden="true"><use href="./assets/icons.svg#close"></use></svg>';
      remove.addEventListener('click', () => {
        if (ixSubmitted) return;
        selectedTests.delete(test);
        clearTestSearch();
        renderTestOrder();
        ixQuery.focus();
      });
      row.append(name, remove);
      ixOrder.append(row);
    }
  }
  ixCount.textContent = selectedTests.size + ' selected';
  setStageReady('Investigations', !ixSubmitted && selectedTests.size > 0);
  if (!confirmation.hidden) closeConfirmation();
}

ixQuery.addEventListener('input', () => {
  clearTestSearch();
  const query = ixQuery.value.trim().toLowerCase();
  if (ixSubmitted || query.length < 4) return;
  ixSearchTimer = setTimeout(() => {
    for (const test of Object.values(testsByDepartment).flat()) {
      if (selectedTests.has(test) || !test[0].toLowerCase().includes(query)) continue;
      const add = document.createElement('button');
      add.type = 'button';
      add.className = 'dropdown-item';
      add.setAttribute('role', 'option');
      add.textContent = test[0];
      add.addEventListener('click', () => {
        if (ixSubmitted) return;
        selectedTests.add(test);
        ixQuery.value = '';
        clearTestSearch();
        renderTestOrder();
        ixQuery.focus();
      });
      ixMatches.append(add);
    }
    if (!ixMatches.childElementCount) {
      const notice = document.createElement('p');
      notice.textContent = 'No available tests match your search.';
      ixMatches.append(notice);
    }
    ixMatches.hidden = false;
    ixQuery.setAttribute('aria-expanded', 'true');
  }, 350);
});

ixEditor.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    clearTestSearch();
    ixQuery.focus();
  }
  if (event.target === ixQuery && event.key === 'Enter') {
    ixMatches.querySelector('button')?.click();
  }
});
ixEditor.addEventListener('focusout', (event) => {
  if (!ixEditor.contains(event.relatedTarget)) clearTestSearch();
});

function showInvestigationResults() {
  const table = document.createElement('table');
  const labels = table.createTHead().insertRow();
  for (const label of ['Test', 'Result', 'Unit', 'Reference range']) {
    const heading = document.createElement('th');
    heading.scope = 'col';
    heading.textContent = label;
    labels.append(heading);
  }
  for (const [department, tests] of Object.entries(testsByDepartment)) {
    const ordered = tests.filter((test) => selectedTests.has(test));
    if (!ordered.length) continue;
    const group = table.createTBody();
    const heading = document.createElement('th');
    heading.scope = 'rowgroup';
    heading.colSpan = 4;
    heading.className = 'ix-department';
    heading.textContent = department;
    group.insertRow().append(heading);
    const recordHeading = document.createElement('h3');
    recordHeading.className = 'ix-department';
    recordHeading.textContent = department;
    const list = document.createElement('dl');
    ixRecord.append(recordHeading, list);
    for (const [name, result, unit, range] of ordered) {
      const row = group.insertRow();
      for (const value of [name, result, unit, range]) row.insertCell().textContent = value;
      const pair = document.createElement('div');
      const title = document.createElement('dt');
      const finding = document.createElement('dd');
      title.textContent = name;
      finding.textContent = result + ' ' + unit + ' (ref. ' + range + ')';
      pair.append(title, finding);
      list.append(pair);
    }
  }
  ixResults.replaceChildren(table);
  advanceStage();
  selectRecordTab(document.querySelector('#record-tab-ix'));
  if (menu.matches(':popover-open')) menu.hidePopover();
  ixDialog.showModal();
}

ixDialog.addEventListener('close', () => finalAnswer.focus());

document.addEventListener('stagechange', (event) => {
  if (event.detail.previous === 'History') {
    historyRecord.append(draftHistory);
    composer.hidden = true;
    log.hidden = true;
    count.hidden = true;
  }
  const inExam = event.detail.current === 'Physical Exam';
  examCount.hidden = examLog.hidden = examComposer.hidden = !inExam;
  if (inExam) {
    stageTitle.textContent = 'Physical Examination';
    setStageReady('Physical Exam', false);
  }
  const inDdx = event.detail.current === 'DDx';
  const inDiagnosis = event.detail.current === 'Diagnosis';
  const inIx = event.detail.current === 'Investigations';
  ixEditor.hidden = ixCount.hidden = !inIx;
  if (inIx) {
    nextButton.querySelector('span').textContent = 'Submit all tests';
    renderTestOrder();
  }
  document.querySelector('#diagnosis-editor').hidden = !inDiagnosis;
  if (inDiagnosis) setStageReady('Diagnosis', Boolean(finalAnswer.value.trim()));
  ddxEditor.hidden = ddxCount.hidden = !inDdx;
  if (inDdx) {
    stageTitle.textContent = 'Differential Diagnosis';
    updateRanking();
  }
  if (event.detail.previous === 'DDx') {
    for (const input of ddxInputs) {
      if (!input.value.trim()) continue;
      const item = document.createElement('li');
      item.textContent = input.value.trim();
      ddxRecord.append(item);
    }
  }
  updateRecordView();
});

function syncNextButton() {
  nextButton.disabled = !consultationStarted || !stageReady || stageIndex >= stageItems.length;
  jump.hidden = stageIndex > 1;
  jump.disabled = nextButton.disabled || jump.hidden;
}

// Stage components report eligibility after validating drafts and pending results.
export function setStageReady(stage, ready) {
  if (stage !== stageNames[stageIndex]) return;
  stageReady = ready === true;
  syncNextButton();
  if (!stageReady && !confirmation.hidden) closeConfirmation();
}

function closeConfirmation() {
  confirmation.hidden = true;
  actions.hidden = false;
  const source = jumping ? jump : nextButton;
  jumping = false;
  if (nextButton.disabled) stageTitle.focus();
  else source.focus();
}

function openConfirmation(isJump) {
  if (nextButton.disabled || (isJump && jump.disabled)) return;
  jumping = isJump;
  const prompt = jumping
    ? {
        title: 'Proceed to Definitive Diagnosis?',
        description:
          stageIndex === 0 ? 'Skip PE, DDx and investigations.' : 'Skip DDx and investigations.',
        action: 'Proceed',
      }
    : stagePrompts[stageIndex];
  submitButton.classList.toggle('btn-primary', !jumping);
  document.querySelector('#confirm-title').textContent = prompt.title;
  const submittingTests = stageNames[stageIndex] === 'Investigations';
  const testLabel = selectedTests.size === 1 ? 'test' : 'tests';
  document.querySelector('#confirm-description').textContent = submittingTests
    ? `Submit ${selectedTests.size} ${testLabel} together.`
    : prompt.description;
  submitButton.querySelector('span').textContent = prompt.action;
  actions.hidden = true;
  confirmation.hidden = false;
  cancelButton.focus();
}
nextButton.addEventListener('click', () => openConfirmation(false));
jump.addEventListener('click', () => openConfirmation(true));

cancelButton.addEventListener('click', closeConfirmation);
confirmation.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeConfirmation();
});

submitButton.addEventListener('click', () => {
  if (confirmation.hidden || nextButton.disabled) return;
  confirmation.hidden = true;
  if (stageNames[stageIndex] === 'Investigations') {
    if (ixSubmitted || !selectedTests.size) return;
    ixSubmitted = true;
    clearTestSearch();
    ixQuery.disabled = true;
    renderTestOrder();
    actions.hidden = false;
    nextButton.querySelector('span').textContent = 'Awaiting results…';
    stageTitle.focus();
    ixResultTimer = setTimeout(showInvestigationResults, 500);
    return;
  }
  advanceStage();
});

function advanceStage() {
  const completed = stageItems[stageIndex];
  const currentStage = stageNames[stageIndex];
  stageTimeRemaining[currentStage] = Math.max(
    0,
    (stageTimeLimits[currentStage] ?? 0) - Math.floor((Date.now() - stageStartedAt) / 1000),
  );
  completed.classList.replace('active', 'completed');
  completed.removeAttribute('aria-current');
  const previous = stageNames[stageIndex++];
  if (jumping) {
    while (stageIndex < stageNames.indexOf('Diagnosis')) {
      stageTimeRemaining[stageNames[stageIndex]] = 0;
      skippedStages.add(stageNames[stageIndex]);
      stageItems[stageIndex].classList.add('skipped');
      stageItems[stageIndex].setAttribute('aria-label', stageNames[stageIndex] + ', skipped');
      stageIndex++;
    }
    jumping = false;
  }
  stageReady = previewStages;
  syncNextButton();
  if (stageIndex === stageItems.length) {
    clearTimeout(timerUpdate);
    document.querySelector('#encounter').hidden = true;
    const debrief = document.querySelector('#debrief');
    const assessmentAnswer = document.querySelector('#debrief-answer');
    debrief.hidden = false;
    assessmentAnswer.textContent = finalAnswer.value.trim() || 'No diagnosis entered';
    document.querySelector('#debrief-title').focus();
  } else {
    stageStartedAt = Date.now();
    timer.textContent = formatTime(stageTimeLimits[stageNames[stageIndex]] ?? 0);
    stageItems[stageIndex].classList.add('active');
    stageItems[stageIndex].setAttribute('aria-current', 'step');
    stageTitle.textContent = stageNames[stageIndex];
    const nextStage = stageItems[stageIndex + 1];
    nextButton.querySelector('span').textContent = nextStage
      ? 'Continue to ' + nextStage.textContent.trim()
      : 'Submit diagnosis';
    actions.hidden = false;
    stageTitle.focus();
  }
  document.dispatchEvent(
    new CustomEvent('stagechange', {
      detail: { previous, current: stageNames[stageIndex] ?? null },
    }),
  );
  if (stageIndex === stageItems.length) prepareAssessment();
}

const openAssessment = document.querySelector('#open-assessment');
const assessmentStatus = document.querySelector('#assessment-status');
const assessmentUrl = './assessment.html#' + encodeURIComponent(attemptId);
let assessmentReady = false;
let completedAt;

async function prepareAssessment() {
  completedAt ??= Date.now();
  openAssessment.disabled = true;
  openAssessment.firstElementChild.textContent = 'Generating feedback…';
  assessmentStatus.textContent = '';
  const evidence = [
    [...historyRecord.children].map((pair) =>
      [...pair.children].map((part) => part.textContent).join('\n'),
    ),
    [...examRecord.children].map((pair) =>
      [...pair.children].map((part) => part.textContent).join('\n'),
    ),
    [...ddxRecord.children].map((item) => item.textContent),
    [...ixRecord.querySelectorAll('dl > div')].map((pair) =>
      [...pair.children].map((part) => part.textContent).join(': '),
    ),
    [finalAnswer.value.trim()].filter(Boolean),
  ];
  const encounter = {
    attemptId,
    completedAt,
    patient: 'Mali K.',
    healthNumber: document.querySelector('#patient-hn').textContent.trim(),
    chiefComplaint: document.querySelector('.patient-complaint p').textContent.trim(),
    finalDiagnosis: finalAnswer.value.trim(),
    referenceDiagnosis: 'Acute gastritis',
    stages: stageItems.map((item, index) => ({
      name: stageNames[index],
      status: item.classList.contains('skipped') ? 'skipped' : 'completed',
      timeLimitSeconds: stageTimeLimits[stageNames[index]] ?? 0,
      timeRemainingSeconds: stageTimeRemaining[stageNames[index]] ?? 0,
      timedOut: timedOutStages.has(stageNames[index]),
      evidence: evidence[index].join('\n\n'),
    })),
  };
  try {
    const assessment = await generateSampleAssessment(encounter);
    saveAssessment(assessment);
    assessmentReady = true;
    openAssessment.firstElementChild.textContent = 'View assessment';
  } catch {
    assessmentStatus.textContent = 'Could not prepare the assessment.';
    openAssessment.firstElementChild.textContent = 'Try again';
  } finally {
    openAssessment.disabled = false;
  }
}

openAssessment.addEventListener('click', () => {
  if (assessmentReady) location.assign(assessmentUrl);
  else prepareAssessment();
});

const menu = document.querySelector('#case-menu');
const menuActions = document.querySelector('#case-menu-actions');
const instructions = document.querySelector('#menu-instructions');
const leavePrompt = document.querySelector('#menu-leave');
const stay = document.querySelector('#case-stay');
menu.addEventListener('beforetoggle', (event) => {
  if (event.newState !== 'open') return;
  const complete = stageIndex === stageItems.length;
  menuActions.hidden = false;
  instructions.hidden = true;
  leavePrompt.hidden = true;
  document.querySelector('#case-home').hidden = !complete;
  document.querySelector('#case-leave').hidden = complete;
  document.querySelector('#case-instructions').hidden = complete;
  document.querySelector('#case-leave-divider').hidden = complete;
  document.querySelector('#case-return-label').textContent = complete
    ? 'Return to debrief'
    : 'Return to case';
});

document.querySelector('#case-instructions').addEventListener('click', () => {
  menuActions.hidden = true;
  instructions.hidden = false;
  document.querySelector('#menu-instructions-title').focus();
});
document.querySelector('#case-leave').addEventListener('click', () => {
  menuActions.hidden = true;
  leavePrompt.hidden = false;
  stay.focus();
});
stay.addEventListener('click', () => {
  menu.hidePopover();
  document.querySelector('#menu-trigger').focus();
});
document.querySelector('#case-end').addEventListener('click', () => {
  clearTimeout(ixResultTimer);
  clearTestSearch();
  sessionStorage.setItem(
    statusKey,
    JSON.stringify({
      status: 'abandoned',
      stage: stageNames[stageIndex],
      endedAt: Date.now(),
    }),
  );
  clearTimeout(notesSaveTimer);
  clearTimeout(timerUpdate);
  sessionStorage.removeItem(notesKey);
  location.replace('./home.html');
});

function alreadyAbandoned() {
  return JSON.parse(sessionStorage.getItem(statusKey))?.status === 'abandoned';
}
window.addEventListener('pageshow', (event) => {
  if (event.persisted && alreadyAbandoned()) location.replace('./home.html');
});
if (alreadyAbandoned()) location.replace('./home.html');
else startBriefing();
