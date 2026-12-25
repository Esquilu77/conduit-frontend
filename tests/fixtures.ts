import { Page, test as base } from "@playwright/test";
import { RegisteredUser, registerViaApi } from "./helpers/user";
import { AuthPage } from "./pages/auth.page";
import { HeaderComponent } from "./pages/header.component";
import { SettingsPage } from "./pages/settings.page";

interface TestFixtures {
  authPage: AuthPage;
  settingsPage: SettingsPage;
  header: HeaderComponent;
  /** Fresh account for tests that modify the user. */
  newUser: RegisteredUser;
}

interface WorkerFixtures {
  /** One account per worker. Never change its data in a test. */
  sharedUser: RegisteredUser;
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  authPage: async ({ page }, use) => use(new AuthPage(page)),
  settingsPage: async ({ page }, use) => use(new SettingsPage(page)),
  header: async ({ page }, use) => use(new HeaderComponent(page)),
  newUser: async ({ request }, use) => use(await registerViaApi(request)),
  sharedUser: [
    async ({ playwright }, use) => {
      const request = await playwright.request.newContext();
      const user = await registerViaApi(request);
      await request.dispose();
      await use(user);
    },
    { scope: "worker" },
  ],
});

export { expect } from "@playwright/test";

/** Browser state of a user whose token is already in localStorage. */
export function storageStateWithToken(
  token: string,
  baseURL: string | undefined,
) {
  return {
    cookies: [],
    origins: [
      {
        origin: new URL(baseURL!).origin,
        localStorage: [{ name: "jwtToken", value: token }],
      },
    ],
  };
}

export function getStoredToken(page: Page): Promise<string | null> {
  return page.evaluate(() => window.localStorage.getItem("jwtToken"));
}
