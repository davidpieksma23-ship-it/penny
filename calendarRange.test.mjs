import test from "node:test";
import assert from "node:assert/strict";
import {days,shift,example,ledger,stamp} from "./data.js";
test("budget month navigation spans centuries and respects leap years",()=>{
 assert.equal(shift("2026-01",-1),"2025-12");
 assert.equal(shift("2026-12",1),"2027-01");
 assert.equal(shift("0100-01",-1),"0099-12");
 assert.equal(days("0004-02"),29);
 assert.equal(stamp("2100-02",31),"2100-02-28");
 assert.equal(stamp("2400-02",31),"2400-02-29");
 const db=example();
 for(const m of ["0001-01","1970-04","2050-07","9999-12"])assert.ok(Number.isFinite(ledger(db,m,"2026-12-28").budget));
});
