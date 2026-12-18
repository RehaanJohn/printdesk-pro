import test from "node:test";
import assert from "node:assert/strict";
import { websiteRequest, websiteProduction } from "./src/lib/websiteOrders.mjs";
import { importWebsiteModels } from "./website-import.mjs";

const id = "db2c63b7-f556-461f-9315-123456789abc";
const firstPath = `${id}/12345678-f556-461f-9315-123456789abc.stl`;
const secondPath = `${id}/22345678-f556-461f-9315-123456789abc.stl`;
const header = "2 × wing2.stl (PLA, black, 0.20mm, Standard Raw Print, 20% infill)";
const order = {
  id, type: "website_order", order_mode: "cart", item_description: `${header}\n${header}`,
  notes: `Print both.\n\nPrice pending review. Priced shop items subtotal: ₹0.\n\n${header}\nModel file: website-order-models/${firstPath}\nWebsite estimate: ₹278 (browser, before shipping, pending verification)\nWebsite metrics: 12.00 g, 2.00 h\n\n${header}\nModel file: website-order-models/${secondPath}\nWebsite estimate: ₹278 (slicer, before shipping, pending verification)`,
  quoted_price: 0, filament_grams: 0, print_hours: 0,
};

test("website checkout keeps duplicate file names separate and reports estimates without treating them as confirmed", () => {
  const request = websiteRequest(order);
  assert.equal(request.customerNotes, "Print both.");
  assert.deepEqual(request.modelItems.map(item => item.path), [firstPath, secondPath]);
  assert.deepEqual(request.modelItems.map(item => item.quantity), [2, 2]);
  assert.equal(request.estimateTotal, 556);
  assert.equal(request.items[0].options.layer_height, 0.2);
  assert.equal(request.items[0].options.infill, 20);
  assert.equal(websiteProduction(order).grams, 12);
  assert.equal(websiteProduction(order).source, "Partial website estimate");
  assert.equal(websiteProduction(order).modelQuote, undefined);
  assert.equal(websiteRequest({ ...order, id: "another-order" }).modelItems[0].path, null);
});

test("a partial import retries only missing models, including same-name models, and uses their requested settings", async () => {
  const slicer = { id: 9, status: "quote", parts: [], quote: { price: 480 } };
  let unavailable = true;
  const shop = async (path, body, mime) => {
    if (path.startsWith("upload?")) {
      const params = new URLSearchParams(path.slice(7));
      assert.equal(params.get("name"), "wing2.stl");
      assert.equal(params.get("qty"), "2");
      assert.equal(mime, "application/octet-stream");
      const options = JSON.parse(params.get("options"));
      assert.equal(options.infill, 20);
      slicer.parts.push({ options, qty: 2, numbers: { grams: 8, hours: 1.5 } });
    }
    return structuredClone(slicer);
  };
  const read = async (path) => {
    if (path === secondPath && unavailable) throw new Error("Storage unavailable");
    return Buffer.from("model");
  };

  await assert.rejects(importWebsiteModels(order, shop, read), /Storage unavailable/);
  assert.equal(slicer.parts.length, 1);
  unavailable = false;
  await importWebsiteModels(order, shop, read);
  await importWebsiteModels(order, shop, read);
  assert.equal(slicer.parts.length, 2);
  assert.deepEqual(websiteProduction(order, slicer), { grams: 32, hours: 6, modelQuote: 480, source: "Slicer estimate" });
});
