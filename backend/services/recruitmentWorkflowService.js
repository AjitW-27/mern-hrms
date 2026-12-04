const PIPELINE = ["Applied", "Screening", "Shortlisted", "Interview", "Selected", "Offered", "Hired", "Rejected", "Withdrawn"];
const transitions = {
  Applied: ["Screening", "Rejected", "Withdrawn"],
  Screening: ["Shortlisted", "Rejected", "Withdrawn"],
  Shortlisted: ["Interview", "Rejected", "Withdrawn"],
  Interview: ["Selected", "Rejected", "Withdrawn"],
  Selected: ["Offered", "Rejected", "Withdrawn"],
  Offered: ["Hired", "Rejected", "Withdrawn"],
  Hired: [], Rejected: [], Withdrawn: [],
};

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const assertCandidateTransition = (from, to) => {
  if (!PIPELINE.includes(to)) throw Object.assign(new Error("Invalid candidate pipeline stage."), { statusCode: 400 });
  if (from === to) return;
  if (!transitions[from]?.includes(to)) {
    throw Object.assign(new Error(`Candidate cannot move from ${from} to ${to}.`), { statusCode: 409 });
  }
};

module.exports = { PIPELINE, normalizeEmail, assertCandidateTransition };
