import { NextResponse } from "next/server";
import { supabase } from "@/integrations/supabase/client";

export const dynamic = "force-dynamic";

// This endpoint is called by Vercel Cron every 5 days to prevent
// the Supabase free-tier project from auto-pausing due to inactivity.
export async function GET(request: Request) {
  // Verify the request comes from Vercel Cron (not a random caller)
  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Lightweight ping — just count rows in a table we know exists
    const { count, error } = await supabase
      .from("trending_models")
      .select("*", { count: "exact", head: true });

    if (error) throw error;

    console.log(`[keep-alive] Supabase ping OK — trending_models has ${count} rows`);

    return NextResponse.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      rows: count,
    });
  } catch (error: any) {
    console.error("[keep-alive] Supabase ping FAILED:", error.message);
    return NextResponse.json(
      { error: "Supabase ping failed", details: error.message },
      { status: 500 },
    );
  }
}
