import test from "node:test";
import assert from "node:assert/strict";
import { AIMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { z } from "zod";

import {
  runAcademicAgent,
} from "../lib/agent/runner.js";

function createTestTools() {
  return [
    tool(
      async ({ minutes }) => {
        return JSON.stringify({ minutes });
      },
      {
        name: "study_time",
        description: "Return study duration.",
        schema: z.object({
          minutes: z.number().int().min(1),
        }),
      }
    ),
  ];
}

test("Agent completes a direct response", async () => {
  const model = {
    bindTools() {
      return {
        async invoke() {
          return new AIMessage("Academic answer.");
        },
      };
    },
  };

  const result = await runAcademicAgent({
    model,
    tools: createTestTools(),
    question: "Explain networking.",
  });

  assert.equal(result.answer, "Academic answer.");
  assert.equal(result.usage.modelCalls, 1);
  assert.equal(result.usage.toolCalls, 0);
});

test("Agent executes a tool and returns an answer", async () => {
  let calls = 0;

  const model = {
    bindTools() {
      return {
        async invoke() {
          calls++;

          if (calls === 1) {
            return new AIMessage({
              content: "",
              tool_calls: [
                {
                  id: "study-call-1",
                  name: "study_time",
                  args: { minutes: 60 },
                  type: "tool_call",
                },
              ],
            });
          }

          return new AIMessage("Study for 60 minutes.");
        },
      };
    },
  };

  const result = await runAcademicAgent({
    model,
    tools: createTestTools(),
    question: "Plan my study time.",
  });

  assert.equal(result.answer, "Study for 60 minutes.");
  assert.equal(result.usage.modelCalls, 2);
  assert.equal(result.usage.toolCalls, 1);
});

test("Agent respects a cancelled request", async () => {
  const controller = new AbortController();
  controller.abort();

  const model = {
    bindTools() {
      return {
        async invoke() {
          assert.fail("Cancelled request invoked model.");
        },
      };
    },
  };

  await assert.rejects(
    runAcademicAgent({
      model,
      tools: createTestTools(),
      question: "Explain networking.",
      signal: controller.signal,
    })
  );
});
