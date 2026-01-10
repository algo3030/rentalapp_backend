require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);

// テスト用のメールアドレス（毎回ランダムにするか、都度DBを掃除してください）
const testEmail = `masmas@example.com`;
const testPassword = 'password123';

async function runTest() {
  console.log(`🚀 テスト開始: ${testEmail}`);

  // 1. ユーザー登録 (自動的に profiles に 'user' として登録されるはず)
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: testEmail,
    password: testPassword,
  });
  if (authError) return console.error('登録失敗:', authError);
  
  const userId = authData.user.id;
  console.log('✅ 1. ユーザー登録完了 ID:', userId);

  // 2. 【一般ユーザー権限テスト】PC機種を追加してみる（失敗すべき）
  console.log('👀 2. [一般User] PC機種追加を試行（失敗を期待）...');
  const { error: insertError1 } = await supabase
    .from('pc_models')
    .insert([{ model_name: 'Test PC', manufacturer: 'Test Corp' }]);

  if (insertError1) {
    console.log('✅ 成功: 一般ユーザーによる書き込みがブロックされました (RLS動作OK)');
  } else {
    console.error('❌ 失敗: 一般ユーザーなのに書き込めてしまいました');
  }

  // 3. 【権限昇格】(裏技) サービスロールを使わずに、今回はAdmin昇格用SQLを直接叩いたと仮定
  // ここではテスト進行のため、あなたが手動でSQL Editorで以下を実行したと仮定して待ちます...
  // と言いたいところですが、自動化のためにログインし直します。
  
  // ★重要: ここは本来、SupabaseのダッシュボードSQLエディタでやる作業です
  // 今回のテストでは「手動でDBを書き換える」ステップをシミュレートできませんが、
  // 開発中のあなたのアカウント（Admin）を使って「他人をAdminにする」APIがあればそれを使います。
  // 現時点では、一度ログアウトして「管理者アカウント」でログインし直す想定のコードにします。
  
  console.log('\n--- ⚠️ ここで本来はDB上で role="admin" に変更する必要があります ---');
  console.log('今回はテスト用に、管理者権限を持つアカウントでの操作をシミュレーションします。');
  console.log('あなたのメインアカウント（管理者）のメールとパスワードでログインします。');
  
  // 自分の管理者アカウント情報に書き換えてください
  const adminEmail = 'YOUR_ADMIN_EMAIL@example.com'; 
  const adminPass = 'YOUR_ADMIN_PASSWORD';

  const { error: loginError } = await supabase.auth.signInWithPassword({
    email: adminEmail,
    password: adminPass
  });

  if (loginError) {
    console.log('⚠️ 管理者ログインスキップ: 自分のメアドを設定していないため');
    return;
  }

  // 4. 【管理者権限テスト】PC機種を追加してみる（成功すべき）
  console.log('👑 3. [Admin] PC機種追加を試行（成功を期待）...');
  const { data: insertData, error: insertError2 } = await supabase
    .from('pc_models')
    .insert([{ model_name: `Admin PC ${Date.now()}`, manufacturer: 'Admin Corp' }])
    .select();

  if (!insertError2 && insertData) {
    console.log('✅ 成功: 管理者はデータを追加できました');
    // 後始末
    await supabase.from('pc_models').delete().eq('id', insertData[0].id);
  } else {
    console.error('❌ 失敗: 管理者なのに書き込めませんでした', insertError2);
  }
}

runTest();