import { z } from "zod";

const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address."));
const newPassword = z
  .string()
  .min(8, "Use at least 8 characters.")
  // The password hash only covers the first 72 bytes.
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Use a shorter password.");

export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password.") });
export const signupSchema = z.object({ email, password: newPassword });
export const forgotPasswordSchema = z.object({ email });
export const updatePasswordSchema = z.object({ password: newPassword });

export const idSchema = z.uuid();
export const listNameSchema = z
  .string()
  .trim()
  .min(1, "Enter a list name.")
  .max(100, "Use 100 characters or fewer.");
export const taskTextSchema = z
  .string()
  .trim()
  .min(1, "Enter a title.")
  .max(500, "Use 500 characters or fewer.");

export const taskSchema = z.object({
  text: taskTextSchema,
  description: z.string().trim().max(2000, "Use 2,000 characters or fewer."),
  due_on: z.iso.date("Enter a valid date.").nullable(),
});
export const taskPatchSchema = taskSchema.extend({ is_done: z.boolean() }).partial();

export type TaskInput = z.infer<typeof taskSchema>;
export type TaskPatch = z.infer<typeof taskPatchSchema>;
