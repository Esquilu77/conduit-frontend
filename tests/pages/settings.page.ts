import { Locator, Page } from "@playwright/test";
import { TestUser } from "../helpers/user";

export interface SettingsData extends TestUser {
  image: string;
  bio: string;
}

export class SettingsPage {
  readonly heading: Locator;
  readonly imageInput: Locator;
  readonly usernameInput: Locator;
  readonly bioInput: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly updateButton: Locator;
  readonly logoutButton: Locator;
  readonly errors: Locator;

  constructor(private readonly page: Page) {
    this.heading = page.getByRole("heading", { name: "Your Settings" });
    this.imageInput = page.getByPlaceholder("URL of profile picture");
    this.usernameInput = page.getByPlaceholder("Username");
    this.bioInput = page.getByPlaceholder("Short bio about you");
    this.emailInput = page.getByPlaceholder("Email");
    this.passwordInput = page.getByPlaceholder("New Password");
    this.updateButton = page.getByRole("button", { name: "Update Settings" });
    this.logoutButton = page.getByRole("button", {
      name: "Or click here to logout.",
    });
    this.errors = page.locator(".error-messages li");
  }

  async goto(): Promise<void> {
    await this.page.goto("/settings");
  }

  /** The form is never prefilled and submits blanks, so every field is required. */
  async update(data: SettingsData): Promise<void> {
    await this.imageInput.fill(data.image);
    await this.usernameInput.fill(data.username);
    await this.bioInput.fill(data.bio);
    await this.emailInput.fill(data.email);
    await this.passwordInput.fill(data.password);
    await this.updateButton.click();
  }
}
