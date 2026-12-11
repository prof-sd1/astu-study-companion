import test from "node:test";
import assert from "node:assert/strict";

import {
  getConversationExecutionUser,
} from "../lib/agent/conversationPolicy.js";

const student = {
  id: "student-1",
  role: "student",
  banned: false,
};

const admin = {
  id: "admin-1",
  role: "admin",
  banned: false,
};

test("Student execution retains student scope", () => {
  const result = getConversationExecutionUser(
    student,
    {
      user_id: student.id,
      access_scope: "student",
    }
  );

  assert.equal(result.role, "student");
  assert.equal(result.id, student.id);
});

test("Admin execution retains admin scope", () => {
  const result = getConversationExecutionUser(
    admin,
    {
      user_id: admin.id,
      access_scope: "admin",
    }
  );

  assert.equal(result.role, "admin");
});

test("Admin continuing student conversation uses student scope", () => {
  const result = getConversationExecutionUser(
    admin,
    {
      user_id: admin.id,
      access_scope: "student",
    }
  );

  assert.equal(result.role, "student");
  assert.equal(admin.role, "admin");
});

test("Legacy conversations cannot execute", () => {
  for (const user of [student, admin]) {
    assert.throws(() =>
      getConversationExecutionUser(user, {
        user_id: user.id,
        access_scope: "legacy",
      })
    );
  }
});

test("Banned account cannot execute", () => {
  assert.throws(() =>
    getConversationExecutionUser(
      { ...student, banned: true },
      {
        user_id: student.id,
        access_scope: "student",
      }
    )
  );
});
