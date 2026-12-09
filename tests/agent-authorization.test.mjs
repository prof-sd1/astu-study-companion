import test from "node:test";
import assert from "node:assert/strict";

import {
  AgentAuthorizationError,
  validateAgentUser,
  validatePermissionSnapshot,
} from "../lib/agent/authorization.js";

const student = {
  id: "student-test",
  role: "student",
  banned: false,
};

const admin = {
  id: "admin-test",
  role: "admin",
  banned: false,
};

test("Active student is authorized", () => {
  assert.equal(validateAgentUser(student), student);
});

test("Active administrator is authorized", () => {
  assert.equal(validateAgentUser(admin), admin);
});

test("Missing account is rejected", () => {
  assert.throws(
    () => validateAgentUser(null),
    { name: "AgentAuthorizationError", status: 401 }
  );
});

test("Banned account is rejected", () => {
  assert.throws(
    () => validateAgentUser({ ...student, banned: true }),
    { name: "AgentAuthorizationError", status: 403 }
  );
});

test("Unknown role is rejected", () => {
  assert.throws(
    () => validateAgentUser({ ...student, role: "unknown" }),
    AgentAuthorizationError
  );
});

test("Unchanged permissions are accepted", () => {
  assert.deepEqual(
    validatePermissionSnapshot(student, { ...student }),
    student
  );
});

test("Administrator demotion invalidates execution", () => {
  assert.throws(
    () => validatePermissionSnapshot(
      admin,
      { ...admin, role: "student" }
    ),
    AgentAuthorizationError
  );
});

test("Student promotion invalidates execution", () => {
  assert.throws(
    () => validatePermissionSnapshot(
      student,
      { ...student, role: "admin" }
    ),
    AgentAuthorizationError
  );
});

test("Account identity changes are rejected", () => {
  assert.throws(
    () => validatePermissionSnapshot(
      student,
      { ...student, id: "different-user" }
    ),
    AgentAuthorizationError
  );
});

test("Account banned during execution is rejected", () => {
  assert.throws(
    () => validatePermissionSnapshot(
      student,
      { ...student, banned: true }
    ),
    AgentAuthorizationError
  );
});
