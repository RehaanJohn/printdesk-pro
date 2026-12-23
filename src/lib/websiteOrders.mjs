export const WEBSITE_MODEL_BUCKET = "website-order-models";

const MODEL_PATH = /^[a-f0-9-]{36}\/([a-f0-9-]{36})\.(stl|3mf|obj|step|stp)$/i;
const PHOTO_PATH = /^[a-f0-9-]{36}\/([a-f0-9-]{36})\.(jpe?g|jfif|png|webp|gif|avif|bmp|tiff?|heic|heif)$/i;
const HEADER = /^(\d+)\s*×\s*(.+)$/;

/** @param {{type?: string, order_mode?: string | null}} order */
export function isWebsiteOrder(order) {
  return order.type === "website_order" || ["website_quote", "cart", "upload", "custom_design", "enquiry"].includes(order.order_mode ?? "");
}

/** Software enquiries use the website's explicit order mode. */
export function isSoftwareEnquiry(order) {
  return order.order_mode === "enquiry";
}

/** Recover the website's existing checkout format, including records created before the ERP integration.
 * @param {{id: string, type?: string, order_mode?: string | null, item_description: string, notes: string | null}} order
 */
export function websiteRequest(order) {
  if (!isWebsiteOrder(order)) return null;
  const notes = (order.notes ?? "").replace(/\r\n/g, "\n");
  const headers = order.item_description.split(/\r?\n/).filter((line) => HEADER.test(line));
  let cursor = notes.length;
  const blocks = headers.map(() => "");
  for (let i = headers.length - 1; i >= 0; i--) {
    const offset = notes.lastIndexOf(headers[i], cursor - 1);
    if (offset < 0) continue;
    blocks[i] = notes.slice(offset + headers[i].length, cursor).trim();
    cursor = offset;
  }
  const prefix = notes.slice(0, cursor).trim();
  const review = /Price pending review\. Priced shop items subtotal: ₹([\d.,]+)\./.exec(prefix);
  const customerNotes = prefix.replace(/Price pending review\. Priced shop items subtotal: ₹[\d.,]+\./, "").trim();
  const shopSubtotal = review ? Number(review[1].replaceAll(",", "")) : 0;
  const items = headers.map((header, i) => {
    const match = HEADER.exec(header);
    const quantity = Number(match?.[1]) || 1;
    const description = (match?.[2] ?? header).replace(/\s+\[[a-f0-9-]{36}\]$/i, "");
    const settingsMatch = /^(.*?)\s+\((.*)\)$/.exec(description);
    const title = settingsMatch?.[1] ?? description;
    const settings = settingsMatch?.[2] ?? "";
    const block = blocks[i];
    const rawPath = /^Model file: website-order-models\/([^\r\n]+)$/m.exec(block)?.[1]?.trim();
    const path = rawPath && MODEL_PATH.test(rawPath) && rawPath.toLowerCase().startsWith(order.id.toLowerCase() + "/") ? rawPath : null;
    const rawPhoto = /^Reference photo: website-order-models\/([^\r\n]+)$/m.exec(block)?.[1]?.trim();  // a design idea's photo (not a model)
    const photoPath = rawPhoto && PHOTO_PATH.test(rawPhoto) && rawPhoto.toLowerCase().startsWith(order.id.toLowerCase() + "/") ? rawPhoto : null;
    const estimate = /^Website estimate: ₹([\d.,]+) \((browser|slicer), before shipping, pending verification\)$/m.exec(block);
    const metrics = /^Website metrics: ([\d.]+) g, ([\d.]+) h$/m.exec(block);
    const layer = /(?:^|,\s*)(\d+(?:\.\d+)?)mm(?:,|$)/i.exec(settings);
    const infill = /(\d+)% infill/i.exec(settings);
    const pickedColor = /^PLA,\s*(.*?),\s*(?:\d+(?:\.\d+)?mm|team picks layer)/i.exec(settings)?.[1];
    const color = pickedColor && !/^team picks/i.test(pickedColor) ? pickedColor : undefined;  // "team picks …": the customer left it to us
    const teamPicks = [...settings.matchAll(/team picks (colour|infill|layer|finish)/gi)].map((m) => m[1].toLowerCase());
    const finish = /Standard Raw Print|Hand-Sanded & Smoothed|Primer Coated & Ready to Paint/.exec(settings)?.[0];
    const fileName = path ? (title.split(/[\\/]/).pop() || path.split("/").pop() || "model.stl") : null;
    return {
      title, quantity, settings, path, fileName, hasAttachment: Boolean(rawPath), photoPath, teamPicks,
      estimate: estimate ? Number(estimate[1].replaceAll(",", "")) : null,
      estimateSource: estimate?.[2] ?? null,
      grams: metrics ? Number(metrics[1]) : null, hours: metrics ? Number(metrics[2]) : null,
      options: { material: "PLA", color: color || "", layer_height: layer ? Number(layer[1]) : undefined,
        infill: infill ? Number(infill[1]) : undefined, notes: path ? `Website model: ${path}${finish ? ` | Finish: ${finish}` : ""}` : undefined },
      details: block.replace(/^(?:Model file|Reference photo): .*\n?/gm, "").replace(/^Website (?:estimate|metrics): .*\n?/gm, "").trim(),
    };
  });
  const estimateTotal = items.reduce((total, item) => total + (item.estimate ?? 0), shopSubtotal);
  const modelItems = items.filter((item) => item.hasAttachment);
  return { items, modelItems, customerNotes, shopSubtotal, estimateTotal, review: Boolean(review),
    hasEstimate: items.some((item) => item.estimate !== null) || shopSubtotal > 0,
    completeModelEstimate: items.length > 0 && items.every(item => item.hasAttachment && item.estimate !== null) };
}

/** @param {import("./types").Order} order @param {import("./batsy").ShopOrder | undefined} slicerOrder */
export function websiteProduction(order, slicerOrder) {
  const request = websiteRequest(order);
  const parts = slicerOrder?.parts ?? [];
  const imported = !!request?.modelItems.length && request.modelItems.every(item => item.path &&
    parts.some(part => part.options?.notes?.split(" | Finish:")[0] === `Website model: ${item.path}`));
  const measured = imported && parts.every(part => part.numbers.grams > 0 && part.numbers.hours > 0);
  const estimateGrams = request?.modelItems.reduce((sum, item) => sum + (item.grams ?? 0), 0) ?? 0;
  const estimateHours = request?.modelItems.reduce((sum, item) => sum + (item.hours ?? 0), 0) ?? 0;
  const grams = Number(order.filament_grams) || (measured ? parts.reduce((sum, part) => sum + part.numbers.grams * part.qty, 0) : estimateGrams);
  const hours = Number(order.print_hours) || (measured ? parts.reduce((sum, part) => sum + part.numbers.hours * part.qty, 0) : estimateHours);
  const partial = request?.modelItems.some(item => item.grams === null || item.hours === null);
  return { grams, hours, modelQuote: measured ? slicerOrder?.quote?.price : undefined,
    source: Number(order.filament_grams) > 0 || Number(order.print_hours) > 0 ? "Recorded" : measured ? "Slicer estimate" : estimateGrams > 0 || estimateHours > 0 ? (partial ? "Partial website estimate" : "Website estimate") : null };
}

/** @param {string} path */
export function websiteModelPath(path) {
  return path.split("/").map(encodeURIComponent).join("/");
}
