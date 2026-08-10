import { NextResponse } from "next/server";
import { supabase } from "@/integrations/supabase/client";
import { exec } from "child_process";
import { promisify } from "util";
import path from "path";

const execAsync = promisify(exec);
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const topic = url.searchParams.get("topic") || "";
    
    console.log(`Executing Python scraper for topic: "${topic}"...`);
    
    // We execute the python script in the root directory
    const scriptPath = path.join(process.cwd(), "scraper.py");
    const command = `python "${scriptPath}"${topic ? ` --topic "${topic}"` : ""}`;
    
    // Try multiple Python executable names to find Python 3
    // 'py -3' = Windows Python Launcher (most reliable on Windows)
    // 'python' = may be Python 2 or 3 depending on system
    // 'python3' = explicit Python 3 but may lack packages
    const pythonCandidates = ["py -3", "python", "python3"];
    const topicArg = topic ? ` --topic "${topic}"` : "";
    
    let stdout = "";
    let stderr = "";
    let lastError: any = null;

    for (const pyExe of pythonCandidates) {
      try {
        const result = await execAsync(`${pyExe} "${scriptPath}"${topicArg}`);
        stdout = result.stdout;
        stderr = result.stderr;
        // If we got valid JSON output, break out of the loop
        JSON.parse(stdout || "[]");
        lastError = null;
        break;
      } catch (err: any) {
        lastError = err;
        // If it's a syntax error (Python 2 f-string issue) or ModuleNotFoundError, try next
        if (err.stderr && (err.stderr.includes("SyntaxError") || err.stderr.includes("ModuleNotFoundError"))) {
          console.warn(`Python candidate "${pyExe}" failed: ${err.stderr.substring(0, 100)}`);
          continue;
        }
        // For other errors, stop trying
        throw err;
      }
    }

    if (lastError) {
      throw lastError;
    }
    
    if (stderr) {
      console.warn("Python stderr output:", stderr);
    }
    
    let allModels = [];
    try {
      allModels = JSON.parse(stdout);
    } catch (e) {
      console.error("Failed to parse Python output:", stdout);
      throw new Error("Invalid output from Python scraper");
    }

    console.log(`Collected total ${allModels.length} model entries live from Python.`);

    if (allModels.length === 0) {
      return NextResponse.json({ message: "No live records retrieved." });
    }

    const { error } = await supabase
      .from("trending_models")
      .upsert(allModels, { onConflict: "model_url" });
      
    if (error) {
      throw error;
    }
    
    return NextResponse.json({
      message: `Successfully synced ${allModels.length} models to Supabase!`,
      count: allModels.length,
    });
  } catch (error: any) {
    console.error("Scraper API Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 }
    );
  }
}
