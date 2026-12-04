jest.mock("mongoose", () => ({ model: jest.fn() }));
jest.mock("../models/sequenceModel", () => ({ findOneAndUpdate: jest.fn() }));

const mongoose = require("mongoose");
const Sequence = require("../models/sequenceModel");
const { allocateEmployeeId, EMPLOYEE_SEQUENCE } = require("../services/employeeIdService");

const legacyEmployeeQuery = (employeeId) => ({
  sort: jest.fn().mockReturnThis(),
  select: jest.fn().mockReturnThis(),
  session: jest.fn().mockReturnThis(),
  lean: jest.fn().mockResolvedValue(employeeId ? { employeeId } : null),
});

afterEach(() => jest.clearAllMocks());

describe("employee ID allocation", () => {
  test("seeds a new atomic counter from existing numeric employee IDs", async () => {
    mongoose.model.mockReturnValue({ findOne: jest.fn(() => legacyEmployeeQuery("EMP-0042")) });
    Sequence.findOneAndUpdate.mockReturnValue({ lean: jest.fn().mockResolvedValue({ value: 43 }) });

    await expect(allocateEmployeeId()).resolves.toBe("EMP-0043");
    expect(Sequence.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: EMPLOYEE_SEQUENCE },
      [{ $set: { value: { $add: [{ $max: [{ $ifNull: ["$value", 0] }, 42] }, 1] } } }],
      expect.objectContaining({ upsert: true, new: true })
    );
  });

  test("starts at EMP-0001 when no legacy numeric identifier exists", async () => {
    mongoose.model.mockReturnValue({ findOne: jest.fn(() => legacyEmployeeQuery(null)) });
    Sequence.findOneAndUpdate.mockReturnValue({ lean: jest.fn().mockResolvedValue({ value: 1 }) });

    await expect(allocateEmployeeId()).resolves.toBe("EMP-0001");
    expect(Sequence.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: EMPLOYEE_SEQUENCE },
      [{ $set: { value: { $add: [{ $max: [{ $ifNull: ["$value", 0] }, 0] }, 1] } } }],
      expect.any(Object)
    );
  });
});
