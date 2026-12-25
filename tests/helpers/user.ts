import { randomBytes } from "node:crypto";
import { APIRequestContext, expect } from "@playwright/test";

export const API_URL = "https://conduit-api.bondaracademy.com/api";

export interface TestUser {
  username: string;
  email: string;
  password: string;
}

export interface RegisteredUser extends TestUser {
  token: string;
}

/** Generates unique data only; nothing is created on the API. */
export function buildUser(overrides: Partial<TestUser> = {}): TestUser {
  const id = `${Date.now().toString(36)}_${randomBytes(3).toString("hex")}`;
  const username = `pw_${id}`;
  return {
    username,
    email: `${username}@example.com`,
    password: `Pw!${randomBytes(6).toString("hex")}`,
    ...overrides,
  };
}

/** Creates a permanent account: the API has no endpoint to delete users. */
export async function registerViaApi(
  request: APIRequestContext,
  user: TestUser = buildUser(),
): Promise<RegisteredUser> {
  const response = await request.post(`${API_URL}/users`, { data: { user } });
  expect(response.status(), "user registration through the API").toBe(201);
  const body = await response.json();
  return { ...user, token: body.user.token };
}
