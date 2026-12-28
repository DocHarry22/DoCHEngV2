import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { baseCatalogue } from "@/lib/catalogue";
vi.mock("@/lib/server/catalogue", () => ({
  publishedCatalogue: () => baseCatalogue,
}));
import Apps from "@/app/apps/page";
describe("published app marketplace", () => {
  beforeEach(() => history.replaceState(null, "", "/apps"));
  it("renders the real catalogue and no internal workspaces", async () => {
    render(await Apps());
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "way of working",
    );
    expect(
      screen.getByRole("link", { name: "DoCHEng Desk" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        /Labs Runtime|Current Path|Migration Layer|workspace-project/i,
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Open Sign-in" }),
    ).toHaveAttribute("href", "https://docheng-desk2.vercel.app/login");
  });
  it("links directly to verified public downloads and leaves restricted previews private", async () => {
    render(await Apps());
    expect(screen.getByRole("link", { name: "Download Android preview 1.0.3" })).toHaveAttribute("href", "https://github.com/DocHarry22/apologiasancta-ui/releases/download/android-v1.0.3/apologia-sancta.apk");
    expect(screen.getByRole("link", { name: "Download Windows preview 0.3.0" })).toHaveAttribute("href", "https://github.com/DocHarry22/docheng-accounts-releases/releases/download/v0.3.0/DoCHEngAccounts-0.3.0-Setup.msi");
    expect(screen.getAllByRole("link", { name: /^Download (Android|Windows)/ })).toHaveLength(2);
    expect(screen.getByText("Public installer preview")).toBeInTheDocument();
  });
  it("searches, filters, resets and compares actual products", async () => {
    const user = userEvent.setup();
    render(await Apps());
    await user.type(
      screen.getByRole("searchbox", { name: "Search apps" }),
      "resume",
    );
    expect(screen.getByRole("status")).toHaveTextContent("1 applications");
    expect(
      screen.queryByRole("link", { name: "DoCHEng Desk" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    await user.selectOptions(
      screen.getByLabelText("Release status"),
      "planned",
    );
    expect(
      screen.getByRole("link", { name: "DoCHora" }),
    ).toBeInTheDocument();
    expect(location.search).toContain("status=planned");
    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    await user.click(
      screen.getByRole("checkbox", { name: "Compare DoCHEng Desk" }),
    );
    expect(screen.getByRole("table")).toHaveTextContent("DoCHEng Desk");
  });
  it("lists verified free browser tools without inventing free access for other apps", async () => {
    const user = userEvent.setup();
    render(await Apps());
    await user.selectOptions(screen.getByLabelText("Pricing"), "free");
    expect(screen.getByRole("link", { name: "DoCHEng Resume" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "DoCHEng Desk" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "DoCHEng Engineering Workbench" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("2 applications");
  });
});
