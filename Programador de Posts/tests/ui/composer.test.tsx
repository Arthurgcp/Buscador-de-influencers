import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Composer } from "@/components/composer/composer";

describe("Composer", () => {
  it("disables TikTok and YouTube for carousel posts", async () => {
    render(<Composer />);
    await userEvent.selectOptions(screen.getByLabelText("Format"), "carousel");

    expect(screen.getByLabelText("TikTok")).toBeDisabled();
    expect(screen.getByLabelText("YouTube")).toBeDisabled();
    expect(screen.getByLabelText("Instagram")).not.toBeDisabled();
    expect(screen.getByLabelText("Facebook")).not.toBeDisabled();
  });
});
