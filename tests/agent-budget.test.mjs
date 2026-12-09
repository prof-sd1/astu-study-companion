import test from "node:test";
import assert from "node:assert/strict";

import {
  createExecutionBudget,
  AgentLimitError,
} from "../lib/agent/budget.js";

test("Model calls are counted", () => {
  const budget = createExecutionBudget();

  budget.consumeModelCall();
  budget.consumeModelCall();

  assert.equal(budget.snapshot().modelCalls, 2);
});

test("Model calls cannot exceed the budget", () => {
  const budget = createExecutionBudget({
    modelCalls: 2,
    toolCalls: 8,
  });

  budget.consumeModelCall();
  budget.consumeModelCall();

  assert.throws(
    () => budget.consumeModelCall(),
    AgentLimitError
  );
});

test("Tool executions are counted individually", () => {
  const budget = createExecutionBudget();

  budget.consumeToolCalls(3);
  budget.consumeToolCalls(2);

  assert.equal(budget.snapshot().toolCalls, 5);
});

test("Tool batches cannot exceed the remaining budget", () => {
  const budget = createExecutionBudget({
    modelCalls: 5,
    toolCalls: 4,
  });

  budget.consumeToolCalls(3);

  assert.throws(
    () => budget.consumeToolCalls(2),
    AgentLimitError
  );

  assert.equal(budget.snapshot().toolCalls, 3);
});

test("Execution budgets are independent", () => {
  const first = createExecutionBudget();
  const second = createExecutionBudget();

  first.consumeModelCall();
  first.consumeToolCalls(3);

  assert.deepEqual(second.snapshot(), {
    modelCalls: 0,
    toolCalls: 0,
  });
});

test("Invalid tool counts are rejected", () => {
  const budget = createExecutionBudget();

  for (const count of [-1, 1.5, NaN, Infinity]) {
    assert.throws(
      () => budget.consumeToolCalls(count),
      AgentLimitError
    );
  }
});
