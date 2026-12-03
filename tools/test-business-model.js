const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const BusinessModel = require("../assets/business-model");

const bread = {
  target: 3000,
  price: 24,
  unitCost: 6,
  sessions: 4,
  hoursPerSession: 12,
  rentalPerHour: 0,
  monthlyOverhead: 150,
  ownerHourlyRate: 20,
  unitsPerSession: 32
};

assert.deepEqual(BusinessModel.calculate(bread), {
  requiredUnits: 125,
  requiredPerSession: 32,
  monthlyUnits: 128,
  monthlyUnsold: 0,
  wasteCost: 0,
  revenue: 3072,
  cashCosts: 918,
  cashRemaining: 2154,
  laborValue: 960,
  afterLabor: 1194,
  breakEvenUnits: 9,
  afterLaborBreakEvenUnits: 62,
  effectiveHourly: 44.875,
  totalHours: 48,
  rentalCost: 0
});

const sandwiches = BusinessModel.calculate({
  ...bread,
  price: 7.50,
  unitCost: 4.13,
  sessions: 8,
  unitsPerSession: 50,
  hoursPerSession: 5,
  rentedHoursPerSession: 4,
  rentalPerHour: 20
});
assert.equal(sandwiches.requiredUnits, 400);
assert.equal(sandwiches.requiredPerSession, 50);
assert.equal(sandwiches.rentalCost, 640);
assert.equal(sandwiches.cashRemaining, 558);
assert.equal(sandwiches.afterLabor, -242);
assert.equal(sandwiches.breakEvenUnits, 235);
assert.equal(sandwiches.afterLaborBreakEvenUnits, 472);
assert.equal(BusinessModel.calculate({ ...bread, rentalPerHour: 20 }).rentalCost, 960);

const sandwichPilot = { ...bread, price: 8, unitCost: 4.13, sessions: 8, unitsPerSession: 47,
  hoursPerSession: 5, rentedHoursPerSession: 4, rentalPerHour: 24 };
const atTwentyFive = BusinessModel.calculate({ ...sandwichPilot, ownerHourlyRate: 25 });
const atFifty = BusinessModel.calculate({ ...sandwichPilot, ownerHourlyRate: 50 });
assert.equal(atTwentyFive.revenue, 3008);
assert.equal(atTwentyFive.cashRemaining, 537.12);
assert.equal(atFifty.cashRemaining, atTwentyFive.cashRemaining);
assert.equal(atFifty.effectiveHourly, atTwentyFive.effectiveHourly);
assert.ok(atFifty.afterLaborBreakEvenUnits > atTwentyFive.afterLaborBreakEvenUnits);

const route = { ...bread, price: 9, unitCost: 4.75, sessions: 12, unitsPerSession: 28,
  hoursPerSession: 5, rentedHoursPerSession: 3, rentalPerHour: 24, monthlyOverhead: 250,
  unsoldPerSession: 4 };
const routeProjection = BusinessModel.calculate(route);
assert.equal(routeProjection.revenue, 3024);
assert.equal(routeProjection.cashCosts, 2938);
assert.equal(routeProjection.cashRemaining, 86);
assert.equal(routeProjection.monthlyUnsold, 48);
assert.equal(routeProjection.wasteCost, 228);
assert.equal(routeProjection.breakEvenUnits, 316);
assert.equal(BusinessModel.calculate({ ...route, unitCost: 3.5 }).cashRemaining, 566);
assert.equal(BusinessModel.calculate({ ...route, unitsPerSession: 24, unsoldPerSession: 8 }).cashRemaining, -346);
assert.throws(() => BusinessModel.calculate({ ...route, unsoldPerSession: -1 }), /Unsold units/);

const starterRoute = BusinessModel.calculate({ ...route, target: 2000, sessions: 8, unsoldPerSession: 2 });
assert.equal(starterRoute.revenue, 2016);
assert.equal(starterRoute.requiredPerSession, 28);
assert.equal(starterRoute.cashRemaining, 50);
assert.equal(BusinessModel.calculate({ ...route, sessions: 8, unsoldPerSession: 2, unitCost: 3.5 }).cashRemaining, 350);

const hashbrownCombo = BusinessModel.calculate({ ...route, target: 2000, price: 10, sessions: 8,
  unitsPerSession: 25, unsoldPerSession: 2, unitCost: 3.75 });
assert.equal(hashbrownCombo.revenue, 2000);
assert.equal(hashbrownCombo.requiredPerSession, 25);
assert.equal(hashbrownCombo.cashCosts, 1636);
assert.equal(hashbrownCombo.cashRemaining, 364);
assert.equal(hashbrownCombo.monthlyUnsold, 16);

const valueBreakfastInputs = { ...route, target: 2000, price: 5.99, sessions: 8,
  unitsPerSession: 42, unsoldPerSession: 1, unitCost: 2.7 };
const valueBreakfast = BusinessModel.calculate(valueBreakfastInputs);
assert.equal(valueBreakfast.revenue, 2012.64);
assert.equal(valueBreakfast.requiredPerSession, 42);
assert.equal(valueBreakfast.cashRemaining, 257.84);
assert.equal(BusinessModel.calculate({ ...valueBreakfastInputs, unitCost: 3.09 }).cashRemaining, 123.68);
assert.equal(BusinessModel.calculate({ ...valueBreakfastInputs, unitCost: 3.04 }).cashRemaining, 140.88);

const hosting = BusinessModel.calculate({ ...bread, price: 99, sessions: 31, unitCost: 12,
  unitsPerSession: 1, hoursPerSession: 2, monthlyOverhead: 80 });
assert.equal(hosting.requiredUnits, 31);
assert.equal(hosting.revenue, 3069);
assert.equal(hosting.cashRemaining, 2617);
assert.equal(hosting.totalHours, 62);

const noSales = BusinessModel.calculate({ ...bread, hoursPerSession: 0, unitsPerSession: 0 });
assert.equal(noSales.revenue, 0);
assert.equal(noSales.cashRemaining, -150);
assert.equal(noSales.effectiveHourly, null);
assert.equal(BusinessModel.calculate({ ...bread, target: 0 }).requiredUnits, 0);
assert.equal(BusinessModel.calculate({ ...bread, unitCost: 24 }).breakEvenUnits, null);
assert.equal(BusinessModel.calculate({ ...bread, unitCost: 25 }).afterLaborBreakEvenUnits, null);
assert.equal(BusinessModel.calculate({ ...bread, target: 0.28, price: 0.07 }).requiredUnits, 4);

assert.throws(() => BusinessModel.calculate({ ...bread, price: 0 }), /Price per sale/);
assert.throws(() => BusinessModel.calculate({ ...bread, sessions: 0 }), /Monthly sessions/);
assert.throws(() => BusinessModel.calculate({ ...bread, unitsPerSession: 1.5 }), /Sales per session/);
assert.throws(() => BusinessModel.calculate({ ...bread, monthlyOverhead: NaN }), /Monthly overhead/);
assert.throws(() => BusinessModel.calculate({ ...bread, rentedHoursPerSession: -1 }), /Rented hours/);
assert.throws(() => BusinessModel.calculate({ ...bread, unitsPerSession: Number.MAX_SAFE_INTEGER }), /monthly totals/);

const coffeeInputs = {
  servingsBrewed: 24, servingsSold: 21, servingOunces: 10, gramsPerServing: 18,
  bagPrice: 23.82, bagPounds: 3, servingSupplies: 0.20, standalonePrice: 2, equipmentCost: 79.99
};
const coffee = BusinessModel.calculateCoffee(coffeeInputs);
assert.equal(coffee.brewOunces, 240);
assert.equal(coffee.groundsGrams, 432);
assert.equal(coffee.batchCost, 11.76);
assert.equal(coffee.costPerCup, 0.56);
assert.equal(coffee.standaloneContribution, 30.24);
assert.equal(coffee.recoveryCups, 56);
assert.equal(BusinessModel.calculateCoffee({ ...coffeeInputs, servingsSold: 0 }).costPerCup, null);
assert.equal(BusinessModel.calculateCoffee({ ...coffeeInputs, standalonePrice: 0.50 }).recoveryCups, null);
assert.throws(() => BusinessModel.calculateCoffee({ ...coffeeInputs, servingsSold: 25 }), /exceed cups brewed/);

const browser = vm.createContext({});
vm.runInContext(fs.readFileSync(require.resolve("../assets/business-model"), "utf8"), browser);
assert.equal(browser.BusinessModel.calculate(bread).revenue, 3072);

console.log("Business model checks passed for browser and Node.");
