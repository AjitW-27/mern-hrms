const { assertCandidateTransition, normalizeEmail } = require("../services/recruitmentWorkflowService");

describe("recruitment pipeline", () => {
  test("normalizes candidate emails for duplicate detection", () => expect(normalizeEmail(" Candidate@Example.com ")).toBe("candidate@example.com"));
  test("permits controlled forward transitions", () => expect(() => assertCandidateTransition("Interview", "Selected")).not.toThrow());
  test("prevents reopening a terminal candidate without an explicit workflow", () => expect(() => assertCandidateTransition("Hired", "Screening")).toThrow(/cannot move/i));
});
