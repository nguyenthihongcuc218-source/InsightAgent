import {test} from "node:test";
import assert from "node:assert/strict";
import {releaseTarget,protectedResponse} from "../scripts/release-target";
test("release checks only use an explicit Vercel preview or local rehearsal origin",()=>{
  assert.equal(releaseTarget("https://example-test.vercel.app",false).hostname,"example-test.vercel.app");
  for(const value of ["https://example.test","https://x.vercel.app.example.test","http://x.vercel.app","https://user@x.vercel.app","https://x.vercel.app/?key=x","http://127.0.0.1:3002"])
    assert.throws(()=>releaseTarget(value,false));
  assert.equal(releaseTarget("http://127.0.0.1:3002",true).port,"3002");
});
test("a public 200, application error or arbitrary redirect cannot pass access checks",()=>{
  assert.ok(protectedResponse(401,null));assert.ok(protectedResponse(307,"https://vercel.com/sso-api/start"));
  for(const status of [200,404,500])assert.equal(protectedResponse(status,null),false);
  assert.equal(protectedResponse(302,"https://example.test/login"),false);
});
