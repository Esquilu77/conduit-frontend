import { expect, Locator, Page } from "@playwright/test";

export class HeaderComponent {
  readonly nav: Locator;
  readonly signInLink: Locator;
  readonly signUpLink: Locator;
  readonly newArticleLink: Locator;
  readonly settingsLink: Locator;

  constructor(page: Page) {
    this.nav = page.getByRole("navigation");
    this.signInLink = this.nav.getByRole("link", { name: "Sign in" });
    this.signUpLink = this.nav.getByRole("link", { name: "Sign up" });
    this.newArticleLink = this.nav.getByRole("link", { name: "New Article" });
    this.settingsLink = this.nav.getByRole("link", { name: "Settings" });
  }

  profileLink(username: string): Locator {
    return this.nav.getByRole("link", { name: username });
  }

  async expectLoggedIn(username: string): Promise<void> {
    await expect(this.profileLink(username)).toBeVisible();
    await expect(this.newArticleLink).toBeVisible();
    await expect(this.settingsLink).toBeVisible();
    await expect(this.signInLink).toBeHidden();
    await expect(this.signUpLink).toBeHidden();
  }

  async expectLoggedOut(): Promise<void> {
    await expect(this.signInLink).toBeVisible();
    await expect(this.signUpLink).toBeVisible();
    await expect(this.newArticleLink).toBeHidden();
    await expect(this.settingsLink).toBeHidden();
  }
}
