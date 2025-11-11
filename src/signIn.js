import {supabase} from "./client.js";

export async function signIn(){
    console.log("テストユーザでサインインします");

    const {data, error} = await supabase.auth.signInWithPassword({
        email: `test@oita.kosen-ac.jp`,
        password: "chinchin"
    });

    if(error) console.error("サインイン失敗:", error.message);
    else console.log("サインイン成功: ", {
        email: data.user?.email,
        id: data.user?.id
    });

    return data;
}