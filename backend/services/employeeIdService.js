const mongoose = require("mongoose");
const Sequence = require("../models/sequenceModel");

const EMPLOYEE_SEQUENCE = "employee-id";
const EMPLOYEE_ID_PATTERN = /^EMP-(\d+)$/i;

const queryOptions = (session) => (session ? { session } : {});

async function existingEmployeeSequence(session) {
  const Employee = mongoose.model("Employee");
  const latest = await Employee.findOne({ employeeId: EMPLOYEE_ID_PATTERN })
    .sort({ employeeId: -1 })
    .select("employeeId")
    .session(session || null)
    .lean();

  const match = latest?.employeeId?.match(EMPLOYEE_ID_PATTERN);
  return match ? Number(match[1]) : 0;
}

/**
 * Allocates a collision-free employee number. On the first allocation it
 * seeds the counter from the highest legacy numeric EMP- id, then increments
 * atomically. Existing IDs are never changed.
 */
async function allocateEmployeeId(session) {
  const legacyMaximum = await existingEmployeeSequence(session);
  const sequence = await Sequence.findOneAndUpdate(
    { _id: EMPLOYEE_SEQUENCE },
    [{ $set: { value: { $add: [{ $max: [{ $ifNull: ["$value", 0] }, legacyMaximum] }, 1] } } }],
    {
      upsert: true,
      new: true,
      setDefaultsOnInsert: false,
      ...queryOptions(session),
    }
  ).lean();

  return `EMP-${String(sequence.value).padStart(4, "0")}`;
}

module.exports = { allocateEmployeeId, EMPLOYEE_SEQUENCE };
