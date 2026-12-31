import test from 'node:test';import assert from 'node:assert/strict';import {priceTrip} from '../lib/pricing.ts';
test('flat first ten miles',()=>{for(const miles of [0,1,8,10])assert.equal(priceTrip(miles,20).totalCents,1500)});
test('additional road miles only',()=>{for(const [miles,cents] of [[10.5,1563],[12,1750],[20,2750],[50,6500],[100,12750]])assert.equal(priceTrip(miles,100).totalCents,cents)});
test('no hidden airport or rush-hour surcharge',()=>assert.equal(priceTrip(10,80,true,'2026-12-31','21:00').totalCents,1500));
test('reject bad mileage',()=>{for(const n of [-1,Infinity,NaN])assert.throws(()=>priceTrip(n,10))});
