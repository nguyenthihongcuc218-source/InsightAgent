export function releaseTarget(input:string,local:boolean,tunnel=false){
  const url=new URL(input);
  if(url.href!==url.origin+"/")throw Error("Use a deployment origin without credentials, query or path");
  if(tunnel){
    if(local || url.protocol!=="https:" || url.port || !/^[a-z0-9-]+-3002\.[a-z0-9]+\.devtunnels\.ms$/.test(url.hostname))throw Error("Unexpected private tunnel origin");
    return url;
  }
  if(local ? url.origin!=="http://127.0.0.1:3002" : url.protocol!=="https:" || !url.hostname.endsWith(".vercel.app") || !!url.port)
    throw Error("Unexpected acceptance origin");
  return url;
}
export function protectedResponse(status:number,location:string|null,tunnel=false){
  if(status===401 || status===403)return true;
  if(!location || ![302,303,307,308].includes(status))return false;
  try {const u=new URL(location);if(tunnel)return u.origin==="https://global.rel.tunnels.api.visualstudio.com";return u.origin==="https://vercel.com" && /^\/(?:sso-api|login)(?:\/|$)/.test(u.pathname);}
  catch{return false;}
}
