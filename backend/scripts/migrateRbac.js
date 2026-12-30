const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const mongoose = require("mongoose");
const Organization = require("../models/organizationModel");
const Role = require("../models/roleModel");
const User = require("../models/userModel");
const Department = require("../models/departmentModel");
const { MODULES, ACTIONS, buildAccess, createEmptyMatrix } = require("../config/accessControl");

const MISSING_ORG_FILTER = {
  $or: [{ organization: null }, { organization: { $exists: false } }],
};

const ROLE_ALIASES = {
  super_admin: "superadmin",
  platform_super_admin: "superadmin",
};

const buildFullPermissions = () => {
  const matrix = {};
  for (const mod of MODULES) {
    const perms = {};
    for (const action of ACTIONS) {
      perms[action] = true;
    }
    matrix[mod.key] = perms;
  }
  return matrix;
};

const buildManagerDefaultPermissions = () => {
  const matrix = createEmptyMatrix();
  for (const mod of ["employees", "departments", "attendance", "leave"]) {
    matrix[mod] = { ...matrix[mod], read: true, approve: true };
  }
  matrix.reports = { ...matrix.reports, read: true, export: true };
  matrix.dashboard = { ...matrix.dashboard, read: true };
  return matrix;
};

const SYSTEM_ROLE_SEEDS = [
  {
    code: "superadmin",
    name: "superadmin",
    description: "Full system control",
    permissions: buildFullPermissions(),
    level: 1,
    isSystemRole: true,
  },
  {
    code: "admin",
    name: "admin",
    description: "Company administrator",
    permissions: buildFullPermissions(),
    level: 2,
    isSystemRole: true,
  },
  {
    code: "hr",
    name: "hr",
    description: "Human resources operations",
    permissions: buildAccess({ hr: true }),
    level: 10,
    isSystemRole: true,
  },
  {
    code: "manager",
    name: "manager",
    description: "Team manager",
    permissions: buildManagerDefaultPermissions(),
    level: 20,
    isSystemRole: false,
  },
  {
    code: "employee",
    name: "employee",
    description: "Standard employee",
    permissions: buildAccess({ employee: true }),
    level: 30,
    isSystemRole: true,
  },
  {
    code: "system",
    name: "system",
    description: "System account; permissions assigned explicitly",
    permissions: createEmptyMatrix(),
    level: 40,
    isSystemRole: true,
  },
];

const toLowerKey = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_");

const hasAllPermissions = (existingPerms, expectedPerms) => {
  if (!existingPerms || typeof existingPerms !== "object") return false;
  for (const mod of MODULES) {
    const existingMod = existingPerms[mod.key];
    const expectedMod = expectedPerms[mod.key];
    if (!existingMod || typeof existingMod !== "object") return false;
    for (const action of ACTIONS) {
      if (Boolean(existingMod[action]) !== Boolean(expectedMod[action])) return false;
    }
  }
  return true;
};

const isPermissionsEmpty = (perms) => {
  if (!perms || typeof perms !== "object") return true;
  const keys = Object.keys(perms);
  if (keys.length === 0) return true;
  for (const key of keys) {
    const mod = perms[key];
    if (mod && typeof mod === "object") {
      for (const action of Object.keys(mod)) {
        if (mod[action] === true) return false;
      }
    }
  }
  return true;
};

async function run() {
  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/hrms_db";
  await mongoose.connect(mongoUri);

  const summary = {
    organizationsFound: 0,
    indexesDropped: 0,
    indexesCreated: 0,
    rolesOrgUpdated: 0,
    rolesOrgSkipped: 0,
    rolesSeeded: 0,
    rolesUpdated: 0,
    testRolesDeactivated: 0,
    usersOrgUpdated: 0,
    usersOrgSkipped: 0,
    departmentsOrgUpdated: 0,
    departmentsOrgSkipped: 0,
    usersRoleNormalized: 0,
    usersRoleUnmapped: 0,
  };

  try {
    // 0. Ensure role indexes: drop legacy global unique name_1 & code_1, keep organization_1_code_1,
    //    and ensure compound unique index { organization: 1, name: 1 }.
    const existingIndexes = await Role.collection.indexes();
    const indexNames = new Set(existingIndexes.map((idx) => idx.name));

    for (const legacyIndex of ["name_1", "code_1"]) {
      if (indexNames.has(legacyIndex)) {
        await Role.collection.dropIndex(legacyIndex);
        summary.indexesDropped += 1;
      }
    }

    const hasOrgNameUnique = existingIndexes.some(
      (idx) => idx.unique && idx.key && idx.key.organization === 1 && idx.key.name === 1
    );
    if (!hasOrgNameUnique) {
      await Role.collection.createIndex(
        { organization: 1, name: 1 },
        { unique: true, name: "organization_1_name_1" }
      );
      summary.indexesCreated += 1;
    }

    const organizations = await Organization.find({}, { _id: 1 }).lean();
    summary.organizationsFound = organizations.length;

    if (organizations.length === 0) {
      console.log("No organizations found. Skipping organization backfill and role seeding.");
      console.log("Summary:", JSON.stringify(summary));
      return;
    }

    // 1. Backfill missing/null organization on roles, users, departments
    if (organizations.length === 1) {
      const targetOrgId = organizations[0]._id;

      const orphanRoles = await Role.collection
        .find(MISSING_ORG_FILTER, { projection: { _id: 1, code: 1, name: 1 } })
        .toArray();
      for (const roleDoc of orphanRoles) {
        const conflict = await Role.collection.findOne(
          {
            organization: targetOrgId,
            $or: [{ code: roleDoc.code }, { name: roleDoc.name }],
          },
          { projection: { _id: 1 } }
        );
        if (conflict) {
          summary.rolesOrgSkipped += 1;
          console.log(`Skipped role id=${roleDoc._id} (duplicate code/name in organization)`);
          continue;
        }
        const res = await Role.collection.updateOne(
          { _id: roleDoc._id, ...MISSING_ORG_FILTER },
          { $set: { organization: targetOrgId } }
        );
        summary.rolesOrgUpdated += res.modifiedCount || 0;
      }

      const userBackfill = await User.collection.updateMany(MISSING_ORG_FILTER, {
        $set: { organization: targetOrgId },
      });
      summary.usersOrgUpdated = userBackfill.modifiedCount || 0;

      const deptBackfill = await Department.collection.updateMany(MISSING_ORG_FILTER, {
        $set: { organization: targetOrgId },
      });
      summary.departmentsOrgUpdated = deptBackfill.modifiedCount || 0;
    } else {
      const orphanRoles = await Role.collection
        .find(MISSING_ORG_FILTER, { projection: { _id: 1 } })
        .toArray();
      const orphanUsers = await User.collection
        .find(MISSING_ORG_FILTER, { projection: { _id: 1 } })
        .toArray();
      const orphanDepts = await Department.collection
        .find(MISSING_ORG_FILTER, { projection: { _id: 1 } })
        .toArray();

      summary.rolesOrgSkipped = orphanRoles.length;
      summary.usersOrgSkipped = orphanUsers.length;
      summary.departmentsOrgSkipped = orphanDepts.length;

      if (orphanRoles.length) {
        console.log("Multiple organizations exist; skipped role ids:", orphanRoles.map((d) => String(d._id)));
      }
      if (orphanUsers.length) {
        console.log("Multiple organizations exist; skipped user ids:", orphanUsers.map((d) => String(d._id)));
      }
      if (orphanDepts.length) {
        console.log("Multiple organizations exist; skipped department ids:", orphanDepts.map((d) => String(d._id)));
      }
    }

    // 2. Seed missing lowercase roles & enforce requested role updates per organization
    const fullPermissions = buildFullPermissions();
    const managerDefaults = buildManagerDefaultPermissions();
    const now = new Date();

    for (const org of organizations) {
      for (const roleDef of SYSTEM_ROLE_SEEDS) {
        const existing = await Role.collection.findOne({
          organization: org._id,
          code: roleDef.code,
        });

        if (!existing) {
          await Role.collection.insertOne({
            organization: org._id,
            code: roleDef.code,
            name: roleDef.name,
            description: roleDef.description,
            permissions: roleDef.permissions,
            level: roleDef.level,
            isSystemRole: roleDef.isSystemRole,
            isActive: true,
            createdBy: null,
            updatedBy: null,
            createdAt: now,
            updatedAt: now,
          });
          summary.rolesSeeded += 1;
          continue;
        }

        if (roleDef.code === "admin" || roleDef.code === "superadmin") {
          const patch = {};
          if (existing.isSystemRole !== true) patch.isSystemRole = true;
          if (!hasAllPermissions(existing.permissions, fullPermissions)) {
            patch.permissions = fullPermissions;
          }
          if (Object.keys(patch).length > 0) {
            patch.updatedAt = now;
            await Role.collection.updateOne({ _id: existing._id }, { $set: patch });
            summary.rolesUpdated += 1;
          }
        } else if (roleDef.code === "manager") {
          if (isPermissionsEmpty(existing.permissions)) {
            await Role.collection.updateOne(
              { _id: existing._id },
              { $set: { permissions: managerDefaults, updatedAt: now } }
            );
            summary.rolesUpdated += 1;
          }
        }
      }

      // Deactivate test role { name: "super admin", code: "A" } instead of deleting
      const testRole = await Role.collection.findOne(
        { organization: org._id, name: "super admin", code: "A" },
        { projection: { _id: 1, isActive: 1 } }
      );
      if (testRole && testRole.isActive !== false) {
        await Role.collection.updateOne(
          { _id: testRole._id },
          { $set: { isActive: false, updatedAt: now } }
        );
        summary.testRolesDeactivated += 1;
        console.log(`Deactivated test role id=${testRole._id} (name="super admin", code="A")`);
      }
    }

    // 3. Normalize users.role to a lowercase role code that exists in that user's organization
    const orgRolesCache = new Map();
    for (const org of organizations) {
      const roles = await Role.collection
        .find({ organization: org._id }, { projection: { code: 1, name: 1 } })
        .toArray();
      const codeMap = new Map();
      for (const r of roles) {
        const lowerCode = toLowerKey(r.code);
        const lowerName = toLowerKey(r.name);
        if (lowerCode) codeMap.set(lowerCode, r.code);
        if (lowerName && !codeMap.has(lowerName)) codeMap.set(lowerName, r.code);
      }
      orgRolesCache.set(String(org._id), codeMap);
    }

    const users = await User.collection
      .find({}, { projection: { _id: 1, role: 1, organization: 1 } })
      .toArray();

    for (const user of users) {
      if (!user.organization) {
        summary.usersRoleUnmapped += 1;
        console.log(`Unmapped user id=${user._id} (missing organization)`);
        continue;
      }

      const codeMap = orgRolesCache.get(String(user.organization));
      if (!codeMap) {
        summary.usersRoleUnmapped += 1;
        console.log(`Unmapped user id=${user._id} (organization not found)`);
        continue;
      }

      const rawKey = toLowerKey(user.role);
      const aliasedKey = ROLE_ALIASES[rawKey] || rawKey;
      const targetCode = codeMap.get(rawKey) || codeMap.get(aliasedKey);

      if (!targetCode) {
        summary.usersRoleUnmapped += 1;
        console.log(`Unmapped user id=${user._id} (role="${rawKey}")`);
        continue;
      }

      if (user.role !== targetCode) {
        const res = await User.collection.updateOne(
          { _id: user._id },
          { $set: { role: targetCode } }
        );
        summary.usersRoleNormalized += res.modifiedCount || 0;
      }
    }

    console.log("Summary:", JSON.stringify(summary));
  } finally {
    await mongoose.disconnect();
  }
}

run().catch((err) => {
  console.error("RBAC migration failed:", err.message);
  process.exit(1);
});
