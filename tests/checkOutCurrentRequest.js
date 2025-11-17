import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import {
  supabase,
  supabaseAdmin,
  getCurrentHour,
  createFutureDate,
} from '../src/client.js';
import { signIn } from '../src/signIn.js';
import { createRental } from '../src/createRentalRequest.js';

async function main(){
    const signInData = await signIn();
    const userId = signInData.user?.id;

    if (!userId) {
        console.error('Failed to sign in');
        return;
    }

    console.log('Signed in as user:', userId);

    // 現在アクティブな貸し出しを取得
    const { data: activeRentals, error: fetchError } = await supabase
        .from('rental_requests')
        .select('*')
        .eq('user_id', userId)
        .in('status', ['pending', 'checked_out', 'overdue'])
        .single();

    if (fetchError) {
        console.error('Error fetching active rental:', fetchError);
        return;
    }

    if (!activeRentals) {
        console.log('No active rental found');
        return;
    }

    console.log('Active rental found:', activeRentals);

    // チェックアウト処理（管理者権限で実行）
    const { data: checkoutData, error: checkoutError } = await supabaseAdmin
        .from('rental_requests')
        .update({
            status: 'checked_out',
            checked_out_at: new Date().toISOString()
        })
        .eq('id', activeRentals.id)
        .eq('status', 'pending') // pendingのみチェックアウト可能
        .select()
        .single();

    if (checkoutError) {
        console.error('Error checking out:', checkoutError);
        return;
    }

    console.log('Successfully checked out:', checkoutData);

    // 確認のため更新後のデータを取得
    const { data: updatedRental, error: verifyError } = await supabase
        .from('rental_requests')
        .select('*')
        .eq('id', activeRentals.id)
        .single();

    if (verifyError) {
        console.error('Error verifying checkout:', verifyError);
        return;
    }

    console.log('Updated rental status:', updatedRental);
    console.log('Status:', updatedRental.status);
    console.log('Checked out at:', updatedRental.checked_out_at);
}

main();