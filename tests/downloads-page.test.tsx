import { render, screen } from "@testing-library/react";
import { vi } from "vitest";
import { baseCatalogue } from "@/lib/catalogue";
vi.mock("@/lib/server/catalogue", () => ({
  publishedCatalogue: () => baseCatalogue,
}));
import Downloads from "@/app/downloads/page";
it("withdraws unverifiable installers and preserves product anchors", async () => {
  const { container } = render(await Downloads());
  expect(
    screen.getByRole("heading", {
      name: "Core DoCHEng installers are not yet verified",
    }),
  ).toBeInTheDocument();
  for (const slug of ["desk", "resume", "compass"])
    expect(container.querySelector("#" + slug)).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Download for Android" }),
  ).toHaveAttribute(
    "href",
    "https://github.com/DocHarry22/apologiasancta-ui/releases/download/android-v1.0.3/apologia-sancta.apk",
  );
  expect(
    screen.getByRole("link", { name: "Download for Windows" }),
  ).toHaveAttribute("href", "https://github.com/DocHarry22/docheng-accounts-releases/releases/download/v0.3.0/DoCHEngAccounts-0.3.0-Setup.msi");
  expect(screen.queryByText(/v2\.4\.1/)).not.toBeInTheDocument();
});
