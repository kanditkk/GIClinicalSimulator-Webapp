const sampleScores = {
  History: 16,
  'Physical Exam': 17,
  DDx: 15,
  Investigations: 18,
  Diagnosis: 16,
};

const sampleFeedback = {
  History: 'Characterize the pain and clarify its timing, triggers, and associated symptoms.',
  'Physical Exam': 'Connect the exam findings to the diagnoses you are considering.',
  DDx: 'Rank your alternatives using the history and examination findings.',
  Investigations: 'Order tests that answer a specific question about your differential.',
  Diagnosis: 'Identify the findings that support your working diagnosis and the alternatives to keep in mind.',
};

export function sampleStageResult(stage) {
  return {
    score: stage.status === 'skipped' ? 0 : sampleScores[stage.name],
    maxScore: 20,
    feedback: stage.status === 'skipped' ? 'This stage was skipped.' : sampleFeedback[stage.name],
  };
}

// Simulates the response time of the future feedback service.
export async function generateSampleAssessment(encounter) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  return {
    ...encounter,
    stages: encounter.stages.map((stage) => ({ ...stage, ...sampleStageResult(stage) })),
  };
}
