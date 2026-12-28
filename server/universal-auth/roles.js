// A committee owned by an Admin never grants a Member seat.
export async function asRole(account,role,User){
    if(!account||account.accountRef||(account.role==='Admin'&&!account.active))return null;
    if(!role||role===account.role)return account;
    if(account.role!=='Admin'||!account.active||role!=='Member')return null;
    if(!await User.exists({accountRef:account._id,role:'Member',active:true}))return null;
    const view=account.toObject();
    return {...view,role,sharedLogin:true,committee:null};
}
