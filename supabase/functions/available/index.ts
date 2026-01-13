// supabase/functions/available/index.ts
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!
    );

    // アクティブな貸出に紐付いているpc_idを取得
    const { data: activeRentals, error: rentalsError } = await supabase
        .from("rental_requests")
        .select("pc_id")
        .in("status", ["pending", "checked_out", "overdue"]);

    if (rentalsError) throw rentalsError;

    const activePcIds = activeRentals?.map((r) => r.pc_id) || [];

    // 利用可能なPCを取得
    let query = supabase
        .from("pcs")
        .select(`
        id,
        pc_number,
        serial_number,
        status,
        pc_models (
          id,
          model_name,
          manufacturer,
          specs,
          image_path
        )
      `)
        .eq("status", "available")
        .order("pc_number");

    if (activePcIds.length > 0) {
      query = query.not("id", "in", `(${activePcIds.join(",")})`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});