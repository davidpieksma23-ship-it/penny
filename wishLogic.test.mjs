import test from "node:test";
import assert from "node:assert/strict";
import {parseWishPrice,wishGoal,wishProgress} from "./wishLogic.js";

test("wish prices retain cents and reject malformed grouping",()=>{
 assert.equal(parseWishPrice("30,000.05"),3000005);
 for(const v of ["0","-1","1,2","1.005","", "1e3"])assert.equal(parseWishPrice(v),null);
});
test("wish progress follows only linked contributions and withdrawals",()=>{
 const w={price:3000005,name:"House",goalId:"g"};
 const g=wishGoal(w,"g","2027-06");
 assert.equal(g.monthly,5000.01);
 assert.equal(wishProgress(w,[g]).left,30000.05);
 g.deposits.push({amount:100},{amount:20,withdrawal:true});
 assert.equal(wishProgress(w,[g]).left,29920.05);
 assert.equal(wishProgress({...w,price:5000},[g]).left,0);
 assert.equal(wishProgress(w,[{...g,id:"other"}]),null);
});
