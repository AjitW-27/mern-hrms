const crypto = require("crypto");
const { MongoMemoryServer } = require("mongodb-memory-server");

// Never use application or externally supplied connection URIs in these tests.
// Each process owns its mongod and temporary data directory; no drop is needed.
async function startDisposableMongo(mongoose) {
  if (!process.env.HRMS_TEST_MONGOD_BINARY) throw new Error("Set HRMS_TEST_MONGOD_BINARY to a local mongod executable for integration tests.");
  const dbName = `hrms_test_${crypto.randomBytes(12).toString("hex")}`;
  const server = await MongoMemoryServer.create({ binary: { systemBinary: process.env.HRMS_TEST_MONGOD_BINARY }, instance: { ip: "127.0.0.1", dbName } });
  try {
    await mongoose.connect(server.getUri(dbName));
    if (mongoose.connection.name !== dbName || mongoose.connection.host !== "127.0.0.1") throw new Error("Refusing unexpected test database identity.");
    return server;
  } catch (error) {
    await mongoose.disconnect();
    await server.stop();
    throw error;
  }
}
module.exports = { startDisposableMongo };
