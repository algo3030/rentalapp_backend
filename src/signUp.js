import {supabase} from "./client.js";

export async function signUp(){
    console.log("テストユーザでサインアップします");

    const {data, error} = await supabase.auth.signUp({
        email: `test@oita.kosen-ac.jp`,
        password: "chinchin"
    });

    if(error) console.error("サインアップ失敗:", error.message);
    else console.log("サインアップ成功: ", data.user?.email);

    return data;
}