import { supabase } from "../../src/client.js";
import { testSignIn } from "../../src/signIn.js";

async function testGetCurrentUser() {
  console.log("ユーザ取得のテスト");

  const userData = await testSignIn(); // サインイン

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error) console.error("ユーザ取得エラー:", error.message);
  
  if (user) {
    console.log("現在のユーザ: ", {
      email: user.email,
      id: user.id,
      created_at: user.created_at
    });
  } else {
    log("未ログイン");
  }

  return user;
}

async function main() {
  try {
    await testGetCurrentUser();
  } catch (error) {
    process.exit(1);
  }
}

main();
