import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import * as auth from '../auth/authService.js';
const m=vi.hoisted(()=>({configured:vi.fn(),client:vi.fn(),config:vi.fn(),callback:vi.fn(),persistence:vi.fn(),clear:vi.fn(),redirect:vi.fn()}));
vi.mock('../auth/supabaseClient.js',()=>({getSupabaseClient:m.client}));
vi.mock('../auth/authConfig.js',()=>({isSupabaseConfigured:m.configured,getAuthMethodConfig:m.config,parseAuthCallbackFromUrl:m.callback,buildHashAuthRedirect:m.redirect}));
vi.mock('../auth/sessionStorageAdapter.js',()=>({setPersistenceMode:m.persistence,clearAllAuthStorage:m.clear}));
const user={id:'local-test-user',email:'student@example.test'};
const session={user,access_token:'synthetic-test-token'};
const credentials={email:' Student@Example.Test ',password:'example-password-only',eligibilityConfirmed:true,termsAccepted:true,privacyAcknowledged:true};
const methods=['signUp','signInWithOtp','signInWithPassword','verifyOtp','resend','resetPasswordForEmail','updateUser','signOut','exchangeCodeForSession','setSession'];
let api;
beforeEach(()=>{
  vi.resetAllMocks();
  api=Object.fromEntries(methods.map(name=>[name,vi.fn().mockResolvedValue({data:{user,session},error:null})]));
  m.configured.mockReturnValue(true); m.client.mockResolvedValue({auth:api}); m.config.mockReturnValue({signupEnabled:true});
  m.callback.mockReturnValue({hasCallback:false}); m.redirect.mockImplementation(route=>`https://example.test/#${route}`);
});
afterEach(()=>vi.restoreAllMocks());
describe('Final email-only auth facade service paths (mock backend)',()=>{
  it('fails closed without backend configuration',async()=>{
    m.configured.mockReturnValue(false); await expect(auth.signInWithEmailPassword(credentials)).rejects.toThrow(/not configured/);
    expect(m.client).not.toHaveBeenCalled(); expect(api.signInWithPassword).not.toHaveBeenCalled();
  });
  it('reports an unavailable client before dispatch',async()=>{
    m.client.mockResolvedValue(null); await expect(auth.requestEmailOtp(credentials)).rejects.toThrow(/could not be initialized/);
    expect(api.signInWithOtp).not.toHaveBeenCalled();
  });
  it('blocks both registration methods while signups are closed',async()=>{
    m.config.mockReturnValue({signupEnabled:false});
    await expect(auth.signUpWithEmailPassword(credentials)).rejects.toThrow(/registration is currently closed/);
    await expect(auth.signUpWithEmailOtp(credentials)).rejects.toThrow(/registration is currently closed/);
    await expect(auth.requestEmailOtp({...credentials,shouldCreateUser:true})).rejects.toThrow(/registration is currently closed/);
    expect(m.client).not.toHaveBeenCalled();
  });
  it('uses explicit sign-in-only OTP when registration is closed',async()=>{
    m.config.mockReturnValue({signupEnabled:false});
    expect(await auth.requestEmailOtp(credentials)).toMatchObject({needsVerification:true,contact:user.email});
    expect(api.signInWithOtp).toHaveBeenCalledWith({email:user.email,options:{shouldCreateUser:false,emailRedirectTo:'https://example.test/#/auth/callback'}});
  });
  it.each([false,true])('sets persistence and normalized email on password signup (%s)',async staySignedIn=>{
    api.signUp.mockResolvedValue({data:{user,session:null},error:null});
    expect(await auth.signUpWithEmailPassword({...credentials,staySignedIn})).toMatchObject({user,session:null,needsVerification:true,verifyType:'signup'});
    expect(m.persistence).toHaveBeenCalledWith(staySignedIn?'local':'session');
    expect(api.signUp).toHaveBeenCalledWith(expect.objectContaining({email:user.email,options:expect.objectContaining({data:expect.objectContaining({eligibility_confirmed:true,terms_accepted:true,privacy_acknowledged:true})})}));
  });
  it('passes sanitized display name for email OTP registration',async()=>{
    expect(await auth.signUpWithEmailOtp({...credentials,displayName:'  Student  ',staySignedIn:true})).toMatchObject({needsVerification:true});
    expect(api.signInWithOtp).toHaveBeenCalledWith(expect.objectContaining({email:user.email,options:expect.objectContaining({shouldCreateUser:true,data:expect.objectContaining({display_name:'Student',eligibility_confirmed:true,terms_accepted:true,privacy_acknowledged:true})})}));
    expect(m.persistence).toHaveBeenCalledWith('local');
  });
  it('requests verification rather than treating an unconfirmed email as signed in',async()=>{
    api.signInWithPassword.mockResolvedValue({data:null,error:{message:'Email not confirmed'}});
    expect(await auth.signInWithEmailPassword(credentials)).toMatchObject({user:null,session:null,needsVerification:true,verifyType:'signup'});
  });
  it('rejects missing verification code without calling the provider',async()=>{
    await expect(auth.verifyOtpCode({contact:user.email,token:'',type:'email'})).rejects.toThrow(/verification code/);
    expect(api.verifyOtp).not.toHaveBeenCalled();
  });
  it('defaults email OTP type and preserves the provider session',async()=>{
    expect(await auth.verifyOtpCode({contact:credentials.email,token:'123456'})).toEqual({user,session});
    expect(api.verifyOtp).toHaveBeenCalledWith({email:user.email,token:'123456',type:'email'});
  });
  it.each(['signup','email_change','email'])('uses appropriate resend request for %s',async type=>{
    expect(await auth.resendVerificationCode({contact:credentials.email,type})).toBe(true);
    if(type==='email') {
      expect(api.signInWithOtp).toHaveBeenCalledWith(expect.objectContaining({options:expect.objectContaining({shouldCreateUser:false})})); expect(api.resend).not.toHaveBeenCalled();
    } else {expect(api.resend).toHaveBeenCalledWith(expect.objectContaining({type,email:user.email})); expect(api.signInWithOtp).not.toHaveBeenCalled();}
  });
  it('sets the recovery redirect and passes the reauthentication nonce',async()=>{
    expect(await auth.requestPasswordResetEmail(credentials)).toBe(true);
    expect(api.resetPasswordForEmail).toHaveBeenCalledWith(user.email,{redirectTo:'https://example.test/#/reset-password'});
    expect(await auth.updateAccountPassword({newPassword:'another-test-password',nonce:'synthetic-nonce'})).toEqual(user);
    expect(api.updateUser).toHaveBeenCalledWith({password:'another-test-password',nonce:'synthetic-nonce'});
    await auth.updateAccountEmail({newEmail:' Another@Example.Test '});
    expect(api.updateUser).toHaveBeenLastCalledWith({email:'another@example.test'},{emailRedirectTo:'https://example.test/#/auth/callback'});
  });
  it.each([null,{}, {id:user.id}])('rejects reauth without account identity or email %j',async candidate=>{
    await expect(auth.reauthenticateSessionWithPassword({user:candidate,password:credentials.password})).rejects.toThrow();
    await expect(auth.requestSessionReauthOtp({user:candidate})).rejects.toThrow();
    expect(api.signInWithPassword).not.toHaveBeenCalled(); expect(api.signInWithOtp).not.toHaveBeenCalled();
  });
  it('rejects password reauth without password or with mismatched account',async()=>{
    await expect(auth.reauthenticateSessionWithPassword({user,password:''})).rejects.toThrow(/password/);
    api.signInWithPassword.mockResolvedValue({data:{user:{id:'other'},session},error:null});
    await expect(auth.reauthenticateSessionWithPassword({user,password:credentials.password})).rejects.toThrow(/mismatch/);
  });
  it('returns the same-account session and requests sign-in-only reauth OTP',async()=>{
    expect(await auth.reauthenticateSessionWithPassword({user,password:credentials.password})).toEqual(session);
    await auth.requestSessionReauthOtp({user});
    expect(api.signInWithOtp).toHaveBeenCalledWith(expect.objectContaining({email:user.email,options:expect.objectContaining({shouldCreateUser:false})}));
  });
  it.each([
    ['signUp',()=>auth.signUpWithEmailPassword(credentials)],
    ['signInWithOtp',()=>auth.signUpWithEmailOtp(credentials)],
    ['signInWithPassword',()=>auth.signInWithEmailPassword(credentials)],
    ['signInWithOtp',()=>auth.requestEmailOtp(credentials)],
    ['verifyOtp',()=>auth.verifyOtpCode({contact:user.email,token:'123456'})],
    ['resend',()=>auth.resendVerificationCode({contact:user.email,type:'signup'})],
    ['signInWithOtp',()=>auth.resendVerificationCode({contact:user.email,type:'email'})],
    ['resetPasswordForEmail',()=>auth.requestPasswordResetEmail(credentials)],
    ['updateUser',()=>auth.updateAccountPassword({newPassword:credentials.password})],
    ['updateUser',()=>auth.updateAccountEmail({newEmail:user.email})],
    ['signInWithPassword',()=>auth.reauthenticateSessionWithPassword({user,password:credentials.password})],
  ])('sanitizes provider failure in %s',async (method,call)=>{
    api[method].mockResolvedValue({data:null,error:{message:'Internal database diagnostic DO-NOT-DISPLAY'}});
    await expect(call()).rejects.toThrow('Authentication request failed. Please try again.');
    expect(api[method]).toHaveBeenCalledTimes(1);
  });
  it.each(['local','global','others'])('handles signout scope %s',async scope=>{
    expect(await auth.signOutUser({scope})).toEqual({error:null});
    expect(api.signOut).toHaveBeenCalledWith({scope});
    expect(m.clear).toHaveBeenCalledTimes(scope==='others'?0:1);
  });
  it('clears local signout storage even when the provider rejects',async()=>{
    api.signOut.mockRejectedValue(new Error('unknown diagnostic'));
    expect(await auth.signOutUser()).toEqual({error:'Authentication request failed. Please try again.'});
    expect(m.clear).toHaveBeenCalledTimes(1);
  });
  it('clears local signout storage when client initialization fails',async()=>{
    m.client.mockRejectedValue(new Error('init failed'));
    expect(await auth.signOutUser()).toEqual({error:null}); expect(m.clear).toHaveBeenCalledTimes(1);
    expect(api.signOut).not.toHaveBeenCalled();
  });
  it('ignores noncallback URLs',async()=>{
    expect(await auth.processAuthCallback()).toEqual({handled:false}); expect(m.client).not.toHaveBeenCalled();
  });
  it.each([
    [{code:'synthetic-code',type:'recovery'},'exchangeCodeForSession','/reset-password'],
    [{code:'synthetic-code',hashRoute:'/profile'},'exchangeCodeForSession','/profile'],
    [{tokenHash:'synthetic-hash',type:'email'},'verifyOtp','/'],
    [{accessToken:'synthetic-access',refreshToken:'synthetic-refresh',type:'recovery'},'setSession','/reset-password'],
  ])('processes verified callback route %j',async (callback,method,route)=>{
    m.callback.mockReturnValue({hasCallback:true,...callback});
    const result=await auth.processAuthCallback(); expect(result).toMatchObject({handled:true,session,nextRoute:route});
    expect(api[method]).toHaveBeenCalledTimes(1);
  });
  it('does not exchange an error callback and sanitizes provider diagnostics',async()=>{
    m.callback.mockReturnValue({hasCallback:true,error:'secret diagnostic'});
    expect(await auth.processAuthCallback()).toEqual({handled:true,error:'Authentication request failed. Please try again.'});
    expect(m.client).not.toHaveBeenCalled();
  });
  it.each([
    [{code:'synthetic-code'},'exchangeCodeForSession'],
    [{tokenHash:'synthetic-hash',type:'email'},'verifyOtp'],
    [{accessToken:'synthetic-access',refreshToken:'synthetic-refresh'},'setSession'],
  ])('fails closed on rejected callback exchange %j',async(callback,method)=>{
    m.callback.mockReturnValue({hasCallback:true,...callback});
    api[method].mockResolvedValue({error:{message:'internal diagnostic'}});
    expect(await auth.processAuthCallback()).toEqual({handled:true,error:'Authentication request failed. Please try again.'});
  });
});
