import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, isApiConfigured, setApiSession } from '../lib/api';

const AuthContext=createContext(null);

function normalizeUser(user) {
  if(!user)return null;
  const fullName=user.full_name||[user.first_name,user.last_name].filter(Boolean).join(' ')||user.name||user.email||'Account';
  return {...user,role:user.role==='super_admin'?'admin':user.role,full_name:fullName,is_active:user.is_active??true};
}

export function AuthProvider({children}) {
  const [session,setSession]=useState(null);
  const [profile,setProfile]=useState(null);
  const [loading]=useState(false);
  useEffect(()=>{const clear=()=>{setSession(null);setProfile(null);};window.addEventListener('marketplace:unauthorized',clear);return()=>window.removeEventListener('marketplace:unauthorized',clear);},[]);
  const login=useCallback(async(email,password,panel='website')=>{
    const result=await api('/auth/login',{method:'POST',auth:false,body:{email,password,panel}});
    if(!result?.token||!result?.user)throw new Error('The API returned an incomplete sign-in response.');
    const user=normalizeUser(result.user);
    setApiSession(result.token,panel);
    const next={token:result.token,user};setSession(next);setProfile(user);return user;
  },[]);
  const register=useCallback(async(values)=>{
    const result=await api('/auth/register',{method:'POST',auth:false,body:values});
    if(result?.token&&result?.user){const user=normalizeUser(result.user);setApiSession(result.token,'website');setSession({token:result.token,user});setProfile(user);return user;}
    return normalizeUser(result?.user||null);
  },[]);
  const registerVendor=useCallback(values=>api('/auth/vendor/register',{method:'POST',auth:false,body:values}),[]);
  const logout=useCallback(async()=>{
    try{if(session)await api('/auth/logout',{method:'POST'});}finally{setApiSession(null);setSession(null);setProfile(null);}
  },[session]);
  const forgotPassword=useCallback(email=>api('/auth/forgot-password',{method:'POST',auth:false,body:{email}}),[]);
  const resetPassword=useCallback(values=>api('/auth/reset-password',{method:'POST',auth:false,body:values}),[]);
  const value=useMemo(()=>({session,user:session?.user||null,profile,loading,configured:isApiConfigured,login,register,registerVendor,logout,forgotPassword,resetPassword}),[session,profile,loading,login,register,registerVendor,logout,forgotPassword,resetPassword]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error('useAuth must be used inside AuthProvider');return value;}
