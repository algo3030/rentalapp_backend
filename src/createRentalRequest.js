import {
  supabase,
  getCurrentHour,
  createFutureDate,
} from "./client.js";
import { testSignIn } from "./signIn.js";

export async function createRental(
    userId,
    pcId,
    startTime, 
    endTime
) {
  const { data: rental, error: rentalError } = await supabase
    .from("rental_requests")
    .insert({
      user_id: userId,
      pc_id: pcId,
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
    })
    .select()
    .single();

  if (rentalError) {
    console.error("❌ 貸出申請失敗:", rentalError.message);
    throw rentalError;
  }

  console.log("✅ 貸出申請成功！");
  console.log({
    申請ID: rental.id,
    PC: rental.pc_id,
    開始時刻: rental.start_time,
    終了時刻: rental.end_time,
    ステータス: rental.status,
  });

  return rental;
}