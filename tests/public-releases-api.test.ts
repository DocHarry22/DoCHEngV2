// @vitest-environment node
import { expect, it, vi } from "vitest";
import { baseCatalogue } from "@/lib/catalogue";
vi.mock("@/lib/server/public-release-feed",()=>({
  catalogueWithPublicReleaseFeed: async()=>[
    ...baseCatalogue,
    {...baseCatalogue[0],slug:"private-fixture",name:"private-source-fixture",visibility:"internal",launch:{url:"https://private.example/secret",checkedAt:"2026-12-01",scope:"private"}},
    {...baseCatalogue[0],slug:"public-fixture",name:"public-fixture",launch:{url:"https://user:secret@example.org/path?token=secret",checkedAt:"2026-12-01",scope:"invalid"},releases:[{...baseCatalogue.find(p=>p.slug==="apologia-sancta")!.releases[0],access:"account"}]},
  ],
}));
import { GET } from "@/app/api/public-releases/route";
it("exposes public verified release and launch metadata only, not private builds or credentialled URLs",async()=>{
  const response=await GET(),data=await response.json();
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(data.products).toHaveLength(baseCatalogue.length+1);
  expect(data.products.flatMap((p:{releases:unknown[]})=>p.releases)).toHaveLength(2);
  expect(JSON.stringify(data)).not.toMatch(/private-source-fixture|private\.example|token=secret|user:secret/);
  expect(data.products.find((p:{slug:string})=>p.slug==="dochclips")?.releases).toEqual([]);
});
