import {supabase} from "../scripts/client.js";

export async function signInTestUser(){
    console.log("テストユーザでサインインします");

    const {data, error} = await supabase.auth.signInWithPassword({
        email: `test@gmail.com`,
        password: "password"
    });

    if(error) console.error("サインイン失敗:", error.message);
    else console.log("サインイン成功: ", {
        email: data.user?.email,
        id: data.user?.id
    });

    return data;
}