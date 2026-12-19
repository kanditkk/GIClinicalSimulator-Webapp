const assessmentPrefix = 'gi-assessment:';

function readAssessments(storage) {
  const assessments = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key?.startsWith(assessmentPrefix)) continue;
    try {
      const record = JSON.parse(storage.getItem(key));
      if (Array.isArray(record?.stages) && record.stages.length) {
        assessments.push({ ...record, attemptId: key.slice(assessmentPrefix.length) });
      }
    } catch {
      // Ignore unreadable records.
    }
  }
  return assessments;
}

export function saveAssessment(assessment) {
  const key = assessmentPrefix + assessment.attemptId;
  const value = JSON.stringify(assessment);
  try {
    localStorage.setItem(key, value);
  } catch {
    sessionStorage.setItem(key, value);
  }
}

export function completedAssessments() {
  const records = new Map();
  for (const storageName of ['sessionStorage', 'localStorage']) {
    try {
      for (const record of readAssessments(window[storageName])) records.set(record.attemptId, record);
    } catch {
      // The browser may block access to this storage area.
    }
  }
  return [...records.values()].reverse().filter((record) => {
    if (record.status === 'abandoned') return false;
    try {
      return JSON.parse(sessionStorage.getItem('gi-attempt-status:' + record.attemptId))?.status !== 'abandoned';
    } catch {
      return true;
    }
  }).sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0));
}
