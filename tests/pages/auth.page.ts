import { Locator, Page } from "@playwright/test";
import { TestUser } from "../helpers/user";

/** Sign in and Sign up pages; the app renders both with one component. */
export class AuthPage {
  readonly signInHeading: Locator;
  readonly signUpHeading: Locator;
  readonly usernameInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly signInButton: Locator;
  readonly signUpButton: Locator;
  readonly needAccountLink: Locator;
  readonly haveAccountLink: Locator;
  readonly errors: Locator;

  constructor(private readonly page: Page) {
    this.signInHeading = page.getByRole("heading", { name: "Sign in" });
    this.signUpHeading = page.getByRole("heading", { name: "Sign up" });
    this.usernameInput = page.getByPlaceholder("Username");
    this.emailInput = page.getByPlaceholder("Email");
    this.passwordInput = page.getByPlaceholder("Password");
    this.signInButton = page.getByRole("button", { name: "Sign in" });
    this.signUpButton = page.getByRole("button", { name: "Sign up" });
    this.needAccountLink = page.getByRole("link", { name: "Need an account?" });
    this.haveAccountLink = page.getByRole("link", { name: "Have an account?" });
    this.errors = page.locator(".error-messages li");
  }

  async gotoSignIn(): Promise<void> {
    await this.page.goto("/login");
  }

  async gotoSignUp(): Promise<void> {
    await this.page.goto("/register");
  }

  async signIn(user: Pick<TestUser, "email" | "password">): Promise<void> {
    await this.emailInput.fill(user.email);
    await this.passwordInput.fill(user.password);
    await this.signInButton.click();
  }

  async signUp(user: TestUser): Promise<void> {
    await this.usernameInput.fill(user.username);
    await this.emailInput.fill(user.email);
    await this.passwordInput.fill(user.password);
    await this.signUpButton.click();
  }
}
