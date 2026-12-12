export function releaseTarget(input:string,local:boolean){
  const url=new URL(input);
  if(url.href!==url.origin+"/")throw Error("Use a deployment origin without credentials, query or path");
  if(local ? url.origin!=="http://127.0.0.1:3002" : url.protocol!=="https:" || !url.hostname.endsWith(".vercel.app") || !!url.port)
    throw Error("Unexpected acceptance origin");
  return url;
}
export function protectedResponse(status:number,location:string|null){
  if(status===401 || status===403)return true;
  if(!location || ![302,303,307,308].includes(status))return false;
  try {const u=new URL(location);return u.origin==="https://vercel.com" && /^\/(?:sso-api|login)(?:\/|$)/.test(u.pathname);}
  catch{return false;}
}
