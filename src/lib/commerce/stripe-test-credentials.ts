// Pure credential preflight. Supabase verifies the actual JWT signature and database grants.
// Never log, return to a browser, or persist the supplied token.
export function validStripeWriterToken(token:string,now=Date.now()):boolean{
 if(typeof token!=="string"||token.length>8192||!Number.isFinite(now))return false;
 const parts=token.split(".");
 if(parts.length!==3||parts.some(p=>!p||!/^[A-Za-z0-9_-]+$/.test(p)))return false;
 try{
  const header=JSON.parse(Buffer.from(parts[0],"base64url").toString("utf8"));
  const payload=JSON.parse(Buffer.from(parts[1],"base64url").toString("utf8"));
  if(!["HS256","RS256","ES256"].includes(header.alg)||payload.role!=="dealwovo_stripe_test_writer")return false;
  const seconds=Math.floor(now/1000);
  if(!Number.isSafeInteger(payload.iat)||!Number.isSafeInteger(payload.exp)||payload.iat>seconds||payload.exp<=seconds||payload.exp<=payload.iat||payload.exp-payload.iat>3600)return false;
  if(payload.nbf!==undefined&&(!Number.isSafeInteger(payload.nbf)||payload.nbf>seconds))return false;
  return true;
 }catch{return false;}
}
