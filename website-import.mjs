import { websiteRequest } from "./src/lib/websiteOrders.mjs";

// Import from the stored checkout record. The stable storage reference distinguishes even models
// with the same filename and makes a retry after a partial import safe.
export async function importWebsiteModels(row, shop, readModel) {
  const request = websiteRequest(row);
  if (!request) throw new Error("This order did not originate on the website.");
  if (request.modelItems.some(item => !item.path)) throw new Error("A saved model reference is invalid. Inspect the original request.");

  let order = await shop("link", { order: row });
  for (const item of request.modelItems) {
    const marker = item.options.notes.split(" | Finish:")[0];
    if (order.parts.some(part => part.options?.notes?.split(" | Finish:")[0] === marker)) continue;
    if (["cancelled", "delivered", "ready"].includes(order.status)) throw new Error("This slicer order is closed.");
    const model = await readModel(item.path);
    const params = new URLSearchParams({
      order: String(order.id), name: item.fileName, qty: String(item.quantity), options: JSON.stringify(item.options),
    });
    await shop(`upload?${params}`, model, "application/octet-stream");
    order = await shop(`order?id=${order.id}`);
  }
  return order;
}
