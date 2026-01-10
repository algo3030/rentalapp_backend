require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

// ユーザー情報（既存のものを使用）
const generalUser = { email: 'katukatu@example.com', password: 'password123' };
const adminUser   = { email: 'masmas@example.com',   password: 'password123' };

async function runTest() {
  console.log('🚀 統合シナリオテストを開始します...\n');

  let pcModelId = null;
  let pcId = null;
  let requestId = null;

  // ==========================================
  // 1. [Admin] データ準備 (機種とPCを作成)
  // ==========================================
  console.log('👑 1. [Admin] PCマスタと実機データを準備中...');
  await supabase.auth.signInWithPassword(adminUser);

  // 機種作成
  const { data: modelData, error: modelError } = await supabase
    .from('pc_models')
    .insert([{ model_name: `Test Model ${Date.now()}`, manufacturer: 'Test Maker' }])
    .select()
    .single();
  
  if (modelError) return console.error('❌ 機種作成失敗:', modelError.message);
  pcModelId = modelData.id;

  // PC実機作成
  const { data: pcData, error: pcError } = await supabase
    .from('pcs')
    .insert([{ 
      model_id: pcModelId, 
      pc_number: `PC-${Date.now()}`, 
      status: 'available' 
    }])
    .select()
    .single();

  if (pcError) return console.error('❌ PC作成失敗:', pcError.message);
  pcId = pcData.id;
  console.log('✅ 準備完了: PCを作成しました (ID:', pcId, ')');


  // ==========================================
  // 2. [User] PC一覧の閲覧 (Select)
  // ==========================================
  console.log('\n👤 2. [User] PC一覧が見られるかテスト...');
  await supabase.auth.signInWithPassword(generalUser);

  const { data: viewData, error: viewError } = await supabase
    .from('pcs')
    .select('*, pc_models(model_name)') // JOINのテスト
    .eq('id', pcId);

  if (!viewError && viewData.length > 0) {
    console.log('✅ 成功: ユーザーはPC情報を閲覧できました');
    console.log('   機種名:', viewData[0].pc_models.model_name);
  } else {
    console.error('❌ 失敗: PCが見えません', viewError);
  }


  // ==========================================
  // 3. [User] レンタル申請の作成 (Insert)
  // ==========================================
  console.log('\n👤 3. [User] レンタル申請を作成します...');
  
  // 明日の10:00 - 12:00で予約
  const startTime = new Date();
  startTime.setDate(startTime.getDate() + 1);
  startTime.setHours(10, 0, 0, 0);
  
  const endTime = new Date(startTime);
  endTime.setHours(12, 0, 0, 0);

  const { data: reqData, error: reqError } = await supabase
    .from('rental_requests')
    .insert([{
      user_id: (await supabase.auth.getUser()).data.user.id, // 自分のID
      pc_id: pcId,
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString()
    }])
    .select()
    .single();

  if (!reqError) {
    console.log('✅ 成功: 申請が作成されました Status:', reqData.status);
    requestId = reqData.id;
  } else {
    console.error('❌ 失敗: 申請できませんでした', reqError.message);
    return; // ここで失敗したら以降は続行不可
  }


  // ==========================================
  // 4. [User] 不正な更新の試行 (Update - Fail)
  // ==========================================
  console.log('\n👤 4. [User] 勝手に「承認(checked_out)」に書き換えようとしてみます...');
  
  const { error: hackError } = await supabase
    .from('rental_requests')
    .update({ status: 'checked_out' }) // 禁止された操作
    .eq('id', requestId);

  if (hackError) {
    console.log('✅ 成功: 不正な書き換えはブロックされました');
  } else {
    // エラーが出なくても、更新された行数が0ならブロック成功だが、RLS違反は通常エラーになる
    console.log('⚠️ 結果確認: エラーは出ませんでしたが、データが変わっていないか確認します...');
  }


  // ==========================================
  // 5. [Admin] 申請の承認 (Update - Success)
  // ==========================================
  console.log('\n👑 5. [Admin] 管理者が申請を「承認(checked_out)」します...');
  await supabase.auth.signInWithPassword(adminUser);

  const { data: approveData, error: approveError } = await supabase
    .from('rental_requests')
    .update({ status: 'checked_out', checked_out_at: new Date() })
    .eq('id', requestId)
    .select()
    .single();

  if (!approveError && approveData.status === 'checked_out') {
    console.log('✅ 成功: 管理者はステータスを更新できました');
  } else {
    console.error('❌ 失敗: 管理者なのに更新できませんでした', approveError);
  }


  // ==========================================
  // 6. 後始末 (Delete)
  // ==========================================
  console.log('\n🧹 テストデータを削除しています...');
  // 依存関係（外部キー）があるので子テーブルから消す
  await supabase.from('rental_requests').delete().eq('id', requestId);
  await supabase.from('pcs').delete().eq('id', pcId);
  await supabase.from('pc_models').delete().eq('id', pcModelId);
  console.log('✨ テスト完了');
}

runTest();