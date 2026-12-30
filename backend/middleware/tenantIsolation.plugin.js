// Tenant Isolation Plugin for Mongoose
// This plugin adds a `tenantId` field to the schema (populated from `req.tenantId`)
// and automatically scopes all find/modify queries to the current tenant.

module.exports = function tenantIsolationPlugin(schema) {
  // 1. Add tenantId field
  if (!schema.path("tenantId")) {
    schema.add({
      tenantId: { type: String, required: true, index: true }
    });
  }

  // 2. Helper to inject tenantId into query conditions
  function applyTenantId(next) {
    const tenantId = this.getOptions().tenantId;
    if (tenantId) {
      this.where({ tenantId });
    }
    next();
  }

  const queryMethods = [
    'count',
    'countDocuments',
    'find',
    'findOne',
    'findOneAndDelete',
    'findOneAndRemove',
    'findOneAndUpdate',
    'deleteMany',
    'deleteOne',
    'update',
    'updateMany',
    'updateOne'
  ];

  queryMethods.forEach((method) => {
    schema.pre(method, applyTenantId);
  });

  // 3. Ensure tenantId is set on new documents before save
  schema.pre('save', function (next) {
    if (!this.tenantId && this.$session() && this.$session().tenantId) {
      this.tenantId = this.$session().tenantId;
    }
    next();
  });
};
