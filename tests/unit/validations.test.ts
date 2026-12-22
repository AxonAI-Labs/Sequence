import { describe, expect, it } from "vitest";
import {
  idSchema,
  listNameSchema,
  loginSchema,
  signupSchema,
  taskPatchSchema,
  taskSchema,
  taskTextSchema,
} from "@/lib/validations";

describe.each([
  ["list names", listNameSchema, 100],
  ["task text", taskTextSchema, 500],
])("%s", (_name, schema, maxLength) => {
  it.each(["", "   ", "\n\t "])("rejects blank input %j", (value) => {
    expect(schema.safeParse(value).success).toBe(false);
  });

  it("trims surrounding whitespace", () => {
    expect(schema.parse("  Plan the week ")).toBe("Plan the week");
  });

  it("enforces the length limit", () => {
    expect(schema.safeParse("a".repeat(maxLength)).success).toBe(true);
    expect(schema.safeParse("a".repeat(maxLength + 1)).success).toBe(false);
  });

  it("rejects values that are not text", () => {
    expect(schema.safeParse({ toString: "x" }).success).toBe(false);
  });
});

describe("credentials", () => {
  it("normalises the email address", () => {
    const result = loginSchema.parse({ email: " Sam@Example.COM ", password: "secret" });
    expect(result.email).toBe("sam@example.com");
  });

  it("rejects an invalid email and an empty password", () => {
    const result = loginSchema.safeParse({ email: "sam", password: "" });
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(["email", "password"]);
  });

  it("requires new passwords of 8 characters to 72 bytes", () => {
    const accepts = (password: string) =>
      signupSchema.safeParse({ email: "sam@example.com", password }).success;
    expect(accepts("a".repeat(7))).toBe(false);
    expect(accepts("a".repeat(8))).toBe(true);
    expect(accepts("a".repeat(72))).toBe(true);
    expect(accepts("é".repeat(37))).toBe(false);
  });
});

it("rejects identifiers that are not UUIDs", () => {
  expect(idSchema.safeParse("1 or 1=1").success).toBe(false);
  expect(idSchema.safeParse(crypto.randomUUID()).success).toBe(true);
});

describe("tasks", () => {
  const titleOnly = { text: "Call Sam", description: "", due_on: null };

  it("requires only a title", () => {
    expect(taskSchema.safeParse(titleOnly).success).toBe(true);
    expect(taskSchema.safeParse({ ...titleOnly, text: " " }).success).toBe(false);
  });

  it("limits the description and accepts only real dates", () => {
    const accepts = (fields: object) => taskSchema.safeParse({ ...titleOnly, ...fields }).success;
    expect(accepts({ description: "a".repeat(2000) })).toBe(true);
    expect(accepts({ description: "a".repeat(2001) })).toBe(false);
    expect(accepts({ due_on: "2028-02-29" })).toBe(true);
    expect(accepts({ due_on: "2026-02-29" })).toBe(false);
  });

  it("drops fields that a change may not touch", () => {
    expect(taskPatchSchema.parse({ is_done: true, list_id: "other" })).toEqual({ is_done: true });
  });
});
