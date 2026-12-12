"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { createHash } = require("node:crypto");
const vm = require("node:vm");
const html = readFileSync(join(__dirname, "index.html"), "utf8");
const core = html.match(/<script id="planner-core">([\s\S]*?)<\/script>/)[1];
const P = vm.runInNewContext(core + "\nPlanner;");

test("normalizes host input and computes a classic /24", () => {
  const s = P.parseCIDR(" 192.168.4.37/24 ");
  assert.deepEqual([s.canonical,s.normalized,s.netmask,s.firstHost,s.lastHost,s.broadcast,s.usable],
    ["192.168.4.0/24",true,"255.255.255.0","192.168.4.1","192.168.4.254","192.168.4.255",254]);
});
test("computes /30 usable hosts and broadcast", () => {
  const s = P.parseCIDR("172.16.0.6/30");
  assert.deepEqual([s.canonical,s.firstHost,s.lastHost,s.broadcast,s.usable],
    ["172.16.0.4/30","172.16.0.5","172.16.0.6","172.16.0.7",2]);
});
test("covers /31 point-to-point and /32 host at the top of IPv4 space", () => {
  const point = P.parseCIDR("255.255.255.255/31"), host = P.parseCIDR("255.255.255.255/32");
  assert.deepEqual([point.canonical,point.netmask,point.firstHost,point.lastHost,point.broadcast,point.usable],
    ["255.255.255.254/31","255.255.255.254","255.255.255.254","255.255.255.255",null,2]);
  assert.deepEqual([host.canonical,host.netmask,host.firstHost,host.broadcast,host.usable],
    ["255.255.255.255/32","255.255.255.255","255.255.255.255",null,1]);
});
test("handles the full unsigned range without overflow", () => {
  const s = P.parseCIDR("1.2.3.4/0");
  assert.deepEqual([s.canonical,s.netmask,s.firstHost,s.lastHost,s.broadcast,s.usable],
    ["0.0.0.0/0","0.0.0.0","0.0.0.1","255.255.255.254","255.255.255.255",4294967294]);
});
test("rejects ambiguous and invalid IPv4/CIDR inputs", () => {
  for (const input of ["001.2.3.4/24", "256.2.3.4/24", "1.2.3/24", "1.2.3.-4/24",
    "::1/128", "1.2.3.4", "1.2.3.4/33", "1.2.3.4/024", "1.2.3.4/24/1",
    "1.2.3.4/24.0", "1.2 .3.4/24", ""]) assert.throws(() => P.parseCIDR(input), undefined, input);
});
test("validates VLAN ID bounds", () => {
  assert.equal(P.parseVlan(" 1 "), 1);
  assert.equal(P.parseVlan("4094"), 4094);
  for (const item of ["0","4095","01","-1","1e2","1.0","",null]) assert.throws(() => P.parseVlan(item));
});
test("flags containment, identical ranges, and duplicate VLANs, not adjacent ranges", () => {
  const row = (cidr, vlan) => ({ ...P.parseCIDR(cidr), vlan });
  const issues = P.conflicts([
    row("10.0.0.0/24", 10), row("10.0.1.0/24", 10), row("10.0.0.128/25", 20),
    row("10.0.0.128/25", 30), row("10.0.2.0/24", 40)
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(issues)), [
    { i:0, j:1, overlap:false, duplicateVlan:true },
    { i:0, j:2, overlap:true, duplicateVlan:false },
    { i:0, j:3, overlap:true, duplicateVlan:false },
    { i:2, j:3, overlap:true, duplicateVlan:false }
  ]);
});
test("offline policy matches inline content and both scripts parse", () => {
  assert.match(html, /default-src 'none'/);
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /form-action 'none'/);
  const scripts = [...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
  const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m=>m[1]);
  assert.equal(scripts.length, 2);
  assert.equal(styles.length, 1);
  for (const block of [...scripts, ...styles]) {
    assert.ok(html.includes("sha256-" + createHash("sha256").update(block).digest("base64")));
  }
  for (const script of scripts) new vm.Script(script);
  assert.doesNotMatch(html, /<script[^>]+\bsrc\s*=|<link\b|\bfetch\s*\(|\bXMLHttpRequest\b|\blocalStorage\b/);
});
