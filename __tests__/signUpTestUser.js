import {supabase} from "../scripts/client.js";

export async function signUpTestUser(){
    console.log("テストユーザでサインアップします");

    const {data, error} = await supabase.auth.signUp({
        email: `test@gmail.com`,
        password: "password"
    });

    if(error) console.error("サインアップ失敗:", error.message);
    else console.log("サインアップ成功: ", data.user?.email);

    return data;
}