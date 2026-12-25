import {
  expect,
  getStoredToken,
  storageStateWithToken,
  test,
} from "./fixtures";
import { API_URL, buildUser } from "./helpers/user";

const INVALID_CREDENTIALS = "email or password is invalid";

test.describe("Sign up", () => {
  test.beforeEach(async ({ authPage }) => {
    await authPage.gotoSignUp();
    await expect(authPage.signUpHeading).toBeVisible();
  });

  test("creates an account and logs the user in", async ({
    page,
    authPage,
    header,
  }) => {
    const user = buildUser();
    await authPage.signUp(user);

    await expect(page).toHaveURL("/");
    await header.expectLoggedIn(user.username);
    expect(await getStoredToken(page)).toBeTruthy();
  });

  test("lets a new user log out and sign in again", async ({
    page,
    authPage,
    header,
    settingsPage,
  }) => {
    const user = buildUser();
    await authPage.signUp(user);
    await header.expectLoggedIn(user.username);

    await header.settingsLink.click();
    await settingsPage.logoutButton.click();
    await header.expectLoggedOut();

    await header.signInLink.click();
    await authPage.signIn(user);
    await expect(page).toHaveURL("/");
    await header.expectLoggedIn(user.username);
  });

  test("keeps submit disabled while any field is empty", async ({
    authPage,
  }) => {
    const user = buildUser();
    await expect(authPage.signUpButton).toBeDisabled();

    const inputs = [
      authPage.usernameInput,
      authPage.emailInput,
      authPage.passwordInput,
    ];
    const values = [user.username, user.email, user.password];

    for (const [i, input] of inputs.entries()) await input.fill(values[i]);
    await expect(authPage.signUpButton).toBeEnabled();

    for (const [i, input] of inputs.entries()) {
      await input.clear();
      await expect(authPage.signUpButton).toBeDisabled();
      await input.fill(values[i]);
      await expect(authPage.signUpButton).toBeEnabled();
    }
  });

  test("rejects an email that is already used", async ({
    page,
    authPage,
    header,
    sharedUser,
  }) => {
    await authPage.signUp(buildUser({ email: sharedUser.email }));

    await expect(authPage.errors).toHaveText(["email has already been taken"]);
    await expect(page).toHaveURL("/register");
    await header.expectLoggedOut();
    expect(await getStoredToken(page)).toBeNull();
  });

  test("rejects a username that is already used", async ({
    page,
    authPage,
    sharedUser,
  }) => {
    await authPage.signUp(buildUser({ username: sharedUser.username }));

    await expect(authPage.errors).toHaveText([
      "username has already been taken",
    ]);
    await expect(page).toHaveURL("/register");
    expect(await getStoredToken(page)).toBeNull();
  });

  test("rejects an invalid email format", async ({ page, authPage }) => {
    await authPage.signUp(buildUser({ email: "not-an-email" }));

    await expect(authPage.errors).toHaveText(["email is invalid"]);
    await expect(page).toHaveURL("/register");
    expect(await getStoredToken(page)).toBeNull();
  });

  test("rejects a password shorter than 8 characters", async ({
    page,
    authPage,
  }) => {
    await authPage.signUp(buildUser({ password: "Short1!" }));

    await expect(authPage.errors).toHaveText([
      "password is too short (minimum is 8 characters)",
    ]);
    await expect(page).toHaveURL("/register");
    expect(await getStoredToken(page)).toBeNull();
  });
});

test.describe("Sign in", () => {
  test.beforeEach(async ({ authPage }) => {
    await authPage.gotoSignIn();
    await expect(authPage.signInHeading).toBeVisible();
  });

  test("logs in with valid credentials", async ({
    page,
    authPage,
    header,
    sharedUser,
  }) => {
    await authPage.signIn(sharedUser);

    await expect(page).toHaveURL("/");
    await header.expectLoggedIn(sharedUser.username);
    expect(await getStoredToken(page)).toBeTruthy();
  });

  test("rejects a wrong password", async ({
    page,
    authPage,
    header,
    sharedUser,
  }) => {
    await authPage.signIn({ email: sharedUser.email, password: "WrongPass1!" });

    await expect(authPage.errors).toHaveText([INVALID_CREDENTIALS]);
    await expect(page).toHaveURL("/login");
    await expect(authPage.signInButton).toBeEnabled();
    await header.expectLoggedOut();
    expect(await getStoredToken(page)).toBeNull();
  });

  test("shows the same error for an unknown email", async ({
    page,
    authPage,
  }) => {
    await authPage.signIn(buildUser());

    await expect(authPage.errors).toHaveText([INVALID_CREDENTIALS]);
    await expect(page).toHaveURL("/login");
  });

  test("rejects an email made only of spaces", async ({ page, authPage }) => {
    await authPage.signIn({ email: "   ", password: "AnyPassword1!" });

    await expect(authPage.errors).toHaveText(["email can't be blank"]);
    await expect(page).toHaveURL("/login");
  });

  test("keeps submit disabled while email or password is empty", async ({
    authPage,
  }) => {
    const user = buildUser();
    await expect(authPage.signInButton).toBeDisabled();

    await authPage.emailInput.fill(user.email);
    await expect(authPage.signInButton).toBeDisabled();

    await authPage.passwordInput.fill(user.password);
    await expect(authPage.signInButton).toBeEnabled();

    await authPage.emailInput.clear();
    await expect(authPage.signInButton).toBeDisabled();
  });

  test("logs in after a failed attempt", async ({
    page,
    authPage,
    header,
    sharedUser,
  }) => {
    await authPage.signIn({ email: sharedUser.email, password: "WrongPass1!" });
    await expect(authPage.errors).toHaveText([INVALID_CREDENTIALS]);

    await authPage.signIn(sharedUser);
    await expect(page).toHaveURL("/");
    await expect(authPage.errors).toHaveCount(0);
    await header.expectLoggedIn(sharedUser.username);
  });

  test("disables the form while the request is pending", async ({
    page,
    authPage,
  }) => {
    let respond!: () => void;
    const responseAllowed = new Promise<void>((resolve) => (respond = resolve));
    await page.route(`${API_URL}/users/login`, async (route) => {
      await responseAllowed;
      await route.fulfill({
        status: 403,
        headers: { "Access-Control-Allow-Origin": "*" },
        json: { errors: { "email or password": ["is invalid"] } },
      });
    });

    await authPage.signIn(buildUser());
    await expect(authPage.signInButton).toBeDisabled();
    await expect(authPage.emailInput).toBeDisabled();
    await expect(authPage.passwordInput).toBeDisabled();

    respond();
    await expect(authPage.errors).toHaveText([INVALID_CREDENTIALS]);
    await expect(authPage.signInButton).toBeEnabled();
  });

  test("links to sign up and back, and masks the password", async ({
    page,
    authPage,
  }) => {
    await expect(authPage.passwordInput).toHaveAttribute("type", "password");
    await expect(authPage.usernameInput).toBeHidden();

    await authPage.needAccountLink.click();
    await expect(page).toHaveURL("/register");
    await expect(authPage.signUpHeading).toBeVisible();
    await expect(authPage.usernameInput).toBeVisible();
    await expect(authPage.passwordInput).toHaveAttribute("type", "password");

    await authPage.haveAccountLink.click();
    await expect(page).toHaveURL("/login");
    await expect(authPage.signInHeading).toBeVisible();
  });
});

test.describe("Route guards for logged-out visitors", () => {
  for (const path of ["/settings", "/editor"]) {
    test(`redirects ${path} to the home page`, async ({ page, header }) => {
      await page.goto(path);

      await header.expectLoggedOut();
      await expect(page).toHaveURL("/");
    });
  }

  test("sends Your Feed to the sign in page", async ({ page, authPage }) => {
    await page.goto("/");
    await page.getByText("Your Feed").click();

    await expect(page).toHaveURL("/login");
    await expect(authPage.signInHeading).toBeVisible();
  });
});

test.describe("Logged-in session", () => {
  test.use({
    storageState: async ({ sharedUser, baseURL }, use) =>
      use(storageStateWithToken(sharedUser.token, baseURL)),
  });

  test("survives a page reload", async ({ page, header, sharedUser }) => {
    await page.goto("/");
    await header.expectLoggedIn(sharedUser.username);

    await page.reload();
    await header.expectLoggedIn(sharedUser.username);
  });

  for (const path of ["/login", "/register"]) {
    test(`redirects ${path} to the home page`, async ({
      page,
      header,
      sharedUser,
    }) => {
      await page.goto(path);

      await header.expectLoggedIn(sharedUser.username);
      await expect(page).toHaveURL("/");
    });
  }

  test("ends on logout", async ({ page, header, settingsPage, sharedUser }) => {
    await page.goto("/");
    await header.expectLoggedIn(sharedUser.username);
    await header.settingsLink.click();
    await expect(settingsPage.heading).toBeVisible();
    await settingsPage.logoutButton.click();

    await expect(page).toHaveURL("/");
    await header.expectLoggedOut();
    expect(await getStoredToken(page)).toBeNull();

    await settingsPage.goto();
    await header.expectLoggedOut();
    await expect(page).toHaveURL("/");
  });
});

test.describe("Invalid session", () => {
  test.use({
    storageState: async ({ baseURL }, use) =>
      use(storageStateWithToken("invalid.token.value", baseURL)),
  });

  test("shows the app logged out when the token is invalid", async ({
    page,
    header,
  }) => {
    const userResponse = page.waitForResponse(
      (r) => r.url() === `${API_URL}/user` && r.request().method() === "GET",
    );
    await page.goto("/");
    expect((await userResponse).status()).toBe(401);
    await expect.poll(() => getStoredToken(page)).toBeNull();

    // Called here, not at the top, so failures in the steps above still count.
    test.fail(
      true,
      "Known bug: a failed GET /user in APP_INITIALIZER stops the app from starting",
    );
    await header.expectLoggedOut();
  });
});

test.describe("Settings", () => {
  test.use({
    storageState: async ({ newUser, baseURL }, use) =>
      use(storageStateWithToken(newUser.token, baseURL)),
  });

  test.beforeEach(async ({ settingsPage }) => {
    await settingsPage.goto();
    await expect(settingsPage.heading).toBeVisible();
  });

  test("updates username, bio and picture", async ({
    page,
    settingsPage,
    newUser,
  }) => {
    const { username } = buildUser();
    const bio = "Bio written by an automated test";
    const image = `${API_URL.replace("/api", "")}/images/smiley-cyrus.jpeg?v=2`;
    await settingsPage.update({ ...newUser, username, bio, image });

    await expect(page).toHaveURL(`/profile/${username}`);
    await expect(page.getByRole("heading", { name: username })).toBeVisible();
    await expect(page.getByText(bio)).toBeVisible();
    await expect(page.locator(".user-img")).toHaveAttribute("src", image);
    await expect(
      page.getByRole("link", { name: "Edit Profile Settings" }),
    ).toBeVisible();
  });

  test("changes the sign in credentials", async ({
    page,
    authPage,
    header,
    settingsPage,
    newUser,
  }) => {
    const { email, password } = buildUser();
    await settingsPage.update({
      ...newUser,
      email,
      password,
      bio: "bio",
      image: "",
    });
    await expect(page).toHaveURL(`/profile/${newUser.username}`);

    // The header links are gone at this point (known bug), so log out directly.
    await page.evaluate(() => window.localStorage.removeItem("jwtToken"));
    await authPage.gotoSignIn();

    await authPage.signIn(newUser);
    await expect(authPage.errors).toHaveText([INVALID_CREDENTIALS]);

    await authPage.signIn({ email, password });
    await expect(page).toHaveURL("/");
    await header.expectLoggedIn(newUser.username);
  });

  test("rejects a username that belongs to another user", async ({
    page,
    settingsPage,
    newUser,
    sharedUser,
  }) => {
    await settingsPage.update({
      ...newUser,
      username: sharedUser.username,
      bio: "bio",
      image: "",
    });

    await expect(settingsPage.errors).toHaveText([
      "username has already been taken",
    ]);
    await expect(page).toHaveURL("/settings");
    await expect(settingsPage.updateButton).toBeEnabled();
  });

  test("keeps the logged-in header after an update", async ({
    page,
    header,
    settingsPage,
    newUser,
  }) => {
    await header.expectLoggedIn(newUser.username);
    await settingsPage.update({ ...newUser, bio: "bio", image: "" });
    await expect(page).toHaveURL(`/profile/${newUser.username}`);
    await expect(
      page.getByRole("heading", { name: newUser.username }),
    ).toBeVisible();

    // Called here, not at the top, so failures in the steps above still count.
    test.fail(
      true,
      "Known bug: IfAuthenticatedDirective clears the header when the user is updated",
    );
    await header.expectLoggedIn(newUser.username);
  });
});
