import { fireEvent, render, screen } from "@testing-library/react";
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
      name: "Available installers",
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
  const windows=screen.getByRole("button", {name:/Windows 1/});
  fireEvent.click(windows);
  expect(windows).toHaveAttribute("aria-pressed","true");
  expect(screen.getByRole("link",{name:"Download for Windows"})).toBeInTheDocument();
  expect(screen.queryByRole("link",{name:"Download for Android"})).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole("searchbox"),{target:{value:"missing product"}});
  expect(screen.getByRole("heading",{name:"No matching applications"})).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"Reset filters"}));
  expect(screen.getByRole("link",{name:"Download for Android"})).toBeInTheDocument();
  expect(screen.getByRole("button",{name:/Web 8/})).toBeInTheDocument();
});

it("keeps web and development access distinct and excludes installer links from development", async()=>{
  const {container}=render(await Downloads());
  fireEvent.click(screen.getByRole("button",{name:/Web 8/}));
  expect(container.querySelectorAll("article[id]")).toHaveLength(8);
  expect(container.querySelector("#water-nest a[href='https://waternest.co.za/']")).toBeInTheDocument();
  expect(screen.queryByRole("link",{name:"Download for Android"})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:/Development 11/}));
  expect(container.querySelectorAll("article[id]")).toHaveLength(11);
  expect(container.querySelector('article[id] a[href$=".apk"],article[id] a[href$=".msi"]')).not.toBeInTheDocument();
});
