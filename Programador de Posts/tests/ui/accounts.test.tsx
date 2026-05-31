import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AccountsPage from "@/app/accounts/page";

describe("AccountsPage", () => {
  it("shows OAuth start links for every Phase 1 platform", () => {
    render(<AccountsPage />);

    expect(screen.getByRole("link", { name: "Connect TikTok" })).toHaveAttribute(
      "href",
      "/api/oauth/tiktok/start",
    );
    expect(
      screen.getByRole("link", { name: "Connect Instagram" }),
    ).toHaveAttribute("href", "/api/oauth/instagram/start");
    expect(
      screen.getByRole("link", { name: "Connect YouTube" }),
    ).toHaveAttribute("href", "/api/oauth/youtube/start");
    expect(
      screen.getByRole("link", { name: "Connect Facebook" }),
    ).toHaveAttribute("href", "/api/oauth/facebook/start");
  });
});
