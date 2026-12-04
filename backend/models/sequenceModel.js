const mongoose = require("mongoose");

// A small, isolated counter collection. Counter allocation is atomic and is
// deliberately separate from business documents so it can be used by a
// transaction when the deployment supports transactions.
const sequenceSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    value: { type: Number, required: true, default: 0 },
  },
  { versionKey: false }
);

module.exports = mongoose.models.Sequence || mongoose.model("Sequence", sequenceSchema);
