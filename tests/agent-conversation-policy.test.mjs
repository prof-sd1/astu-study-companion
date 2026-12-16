import test from "node:test";
import assert from "node:assert/strict";

import {
  getConversationScope,
  getAllowedConversationScopes,
  canAccessConversation,
} from "../lib/agent/conversationPolicy.js";

const student = {
  id: "test-user",
  role: "student",
  banned: false,
};

const admin = {
  ...student,
  role: "admin",
};

const conversation = {
  user_id: student.id,
  access_scope: "student",
};

test("Student conversations receive student scope", () => {
  assert.equal(getConversationScope(student), "student");
});

test("Admin conversations receive admin scope", () => {
  assert.equal(getConversationScope(admin), "admin");
});

test("Student receives only student scope", () => {
  assert.deepEqual(
    getAllowedConversationScopes(student),
    ["student"]
  );
});

test("Admin receives student and admin scopes", () => {
  assert.deepEqual(
    getAllowedConversationScopes(admin),
    ["student", "admin"]
  );
});

test("Student can access own student conversation", () => {
  assert.equal(
    canAccessConversation(student, conversation),
    true
  );
});

test("Demoted administrator cannot access admin conversation", () => {
  assert.equal(
    canAccessConversation(student, {
      ...conversation,
      access_scope: "admin",
    }),
    false
  );
});

test("Administrator can access own admin conversation", () => {
  assert.equal(
    canAccessConversation(admin, {
      ...conversation,
      access_scope: "admin",
    }),
    true
  );
});

test("Administrator can access own student conversation", () => {
  assert.equal(
    canAccessConversation(admin, conversation),
    true
  );
});

test("Legacy conversations are restricted for both roles", () => {
  const legacy = {
    ...conversation,
    access_scope: "legacy",
  };

  assert.equal(canAccessConversation(student, legacy), false);
  assert.equal(canAccessConversation(admin, legacy), false);
});

test("Administrators cannot access another user's conversation", () => {
  assert.equal(
    canAccessConversation(admin, {
      ...conversation,
      user_id: "another-user",
    }),
    false
  );
});

test("Banned users cannot access conversations", () => {
  assert.throws(
    () => canAccessConversation(
      { ...student, banned: true },
      conversation
    ),
    { name: "AgentAuthorizationError", status: 403 }
  );
});

test("Unknown conversation scopes are denied", () => {
  assert.equal(
    canAccessConversation(admin, {
      ...conversation,
      access_scope: "unknown",
    }),
    false
  );
});
