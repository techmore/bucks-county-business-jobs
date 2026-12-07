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
  unitsPerSession: 42, unsoldPerSession: 1, unitCost: 2.22 };
const valueBreakfast = BusinessModel.calculate(valueBreakfastInputs);
assert.equal(valueBreakfast.revenue, 2012.64);
assert.equal(valueBreakfast.requiredPerSession, 42);
assert.equal(valueBreakfast.cashRemaining, 422.96);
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

const sandwichCosts = {
  flourBagPrice: 11.34, flourBagPounds: 12, flourGramsPerBun: 55, otherBunCost: 0.24,
  eggPackPrice: 10.66, eggsPerPack: 60, sausagePackPrice: 4.59, linksPerPack: 5,
  butterCost: 0.05, wrapAndPayment: 0.40
};
assert.deepEqual(BusinessModel.calculateSandwich(sandwichCosts), {
  flour: 0.11, bun: 0.35, eggs: 0.36, sausage: 0.46, sandwich: 1.62,
  dozen: 19.44, twoDozen: 38.88, dozenIngredients: 14.64, twoDozenIngredients: 29.28
});
assert.equal(BusinessModel.calculateSandwich({ ...sandwichCosts, eggPackPrice: 8.96, eggsPerPack: 24 }).sandwich, 2.01);
assert.equal(BusinessModel.calculateSandwich({ ...sandwichCosts, sausagePackPrice: 17.01, linksPerPack: 20 }).sausage, 0.43);
assert.throws(() => BusinessModel.calculateSandwich({ ...sandwichCosts, linksPerPack: 0 }), /Links per package/);

const pilotCoffee = BusinessModel.calculateCoffee({
  ...coffeeInputs, servingsBrewed: 25, servingsSold: 24,
  bagPrice: 84.75, bagPounds: 5, servingSupplies: 0.19
});
assert.equal(pilotCoffee.batchCost, 21.38);
assert.equal(pilotCoffee.costPerCup.toFixed(2), "0.89");
assert.equal(pilotCoffee.recoveryCups, 73);

const ovenUpgrade = {
  ovenPrice: 518.99, setupCost: 0, savingWeeks: 8, stopsPerWeek: 2, ordersPerStop: 42,
  orderContribution: 3.75, weeklyFixedCosts: 209.74, weeklyOwnerPay: 0
};
assert.deepEqual(BusinessModel.calculateOvenUpgrade(ovenUpgrade), {
  total: 518.99, weeklyReserve: 64.88, perStopReserve: 32.44, perOrderReserve: 0.78,
  requiredOrders: 74, requiredOrdersPerStop: 37, cashAfterReserve: 40.38, weeksAtFullSurplus: 5
});
const ownerPay = BusinessModel.calculateOvenUpgrade({ ...ovenUpgrade, weeklyOwnerPay: 250 });
assert.equal(ownerPay.requiredOrdersPerStop, 70);
assert.equal(ownerPay.cashAfterReserve, -209.62);
assert.equal(ownerPay.weeksAtFullSurplus, null);
assert.equal(BusinessModel.calculateOvenUpgrade({ ...ovenUpgrade, ordersPerStop: 0 }).perOrderReserve, null);
assert.equal(BusinessModel.calculateOvenUpgrade({ ...ovenUpgrade, setupCost: 100 }).weeklyReserve, 77.38);
assert.throws(() => BusinessModel.calculateOvenUpgrade({ ...ovenUpgrade, savingWeeks: 0 }), /Weeks to save/);

const smallBatch = BusinessModel.calculateBreakfastBatch({ kitchenHours: 2, ownerHours: 3.5, coffeeShare: 40 });
assert.deepEqual(smallBatch.dozen, { coffees: 5, sales: 105.83, remaining: -58.39, hourly: -58.39 / 3.5 });
assert.deepEqual(smallBatch.twoDozen, { coffees: 10, sales: 211.66, remaining: 18.72, hourly: 18.72 / 3.5 });
assert.deepEqual(smallBatch.pairCoffee, { sale: 16, cost: 4.78, contribution: 11.22 });
assert.deepEqual(smallBatch.twoPairs, { sale: 30, cost: 7.68, contribution: 22.32 });
assert.equal(BusinessModel.calculateBreakfastBatch({ kitchenHours: 1, ownerHours: 3.5, coffeeShare: 40 }).twoDozen.remaining, 42.72);
assert.deepEqual(BusinessModel.calculateMuffinPilot({ price: 2.75 }), {
  sold6: 2.55, extra6: -9.45, sold10: 13.22, extra10: 1.22, sold12: 18.56, extra12: 6.56
});
assert.deepEqual(BusinessModel.calculateMuffinPilot({ price: 1.99 }), {
  sold6: -1.87, extra6: -13.87, sold10: 5.85, extra10: -6.15, sold12: 9.71, extra12: -2.29
});
assert.deepEqual(BusinessModel.calculateBagelSubstitution({ bagelPrice: 0.75 }), { singleCost: 2.30, batchChange: 6.96 });
assert.equal(BusinessModel.calculateBagelSubstitution({ bagelPrice: 0.46 }).batchChange, 0);

const timing = { sandwiches: 24, setupMinutes: 30, minutesPerRound: 8 };
assert.deepEqual(BusinessModel.calculateSandwichTiming({ ...timing, sandwichesPerRound: 4 }), { rounds: 6, elapsedMinutes: 78, bookedHours: 1.5 });
assert.deepEqual(BusinessModel.calculateSandwichTiming({ ...timing, sandwichesPerRound: 8 }), { rounds: 3, elapsedMinutes: 54, bookedHours: 1 });
assert.deepEqual(BusinessModel.calculateSandwichTiming({ ...timing, sandwichesPerRound: 12 }), { rounds: 2, elapsedMinutes: 46, bookedHours: 1 });
assert.deepEqual(BusinessModel.calculateSandwichTiming({ ...timing, sandwiches: 9, sandwichesPerRound: 8, minutesPerRound: 12 }), { rounds: 2, elapsedMinutes: 54, bookedHours: 1 });

const foodStartup = { managers: 1, coursePrice: 179, countyCertificate: 80, license: 345, planReview: 335, inspection: 0, initialStock: 204.47 };
assert.deepEqual(BusinessModel.calculateFoodStartup(foodStartup), { certification: 259, permits: 939, startup: 1143.47 });
assert.equal(BusinessModel.calculateFoodStartup({ ...foodStartup, managers: 2, planReview: 0, inspection: 50 }).startup, 1117.47);

const morningPreorders = { sandwiches: 22, coffees: 9, extraBuns: 2, extraCoffees: 1, kitchenHours: 2, ownerHours: 3.5 };
const preorderWeek = {
  weekday: morningPreorders, saturday: morningPreorders,
  afternoon: { sandwiches: 12, coffees: 5, extraCoffees: 1, kitchenHours: 1, ownerHours: 1 },
  weekdays: 4, sandwichPrice: 8, coffeePrice: 1.99, weeklyOverhead: 0
};
const preorderResults = BusinessModel.calculatePreorderWeek(preorderWeek);
const ownerCashPlan = { ...preorderWeek, weekdays: 1, ownerHourlyRate: 0, cashTarget: 700 };
const ownerCash = BusinessModel.calculatePreorderWeek(ownerCashPlan);
assert.equal(ownerCash.morningRemaining, 183.58);
assert.equal(ownerCash.cashTargetGap, 516.42);
assert.equal(ownerCash.soldOutCash, 211.52);
assert.equal(ownerCash.weeklyHourly.toFixed(2), "26.23");
assert.equal(ownerCash.afternoonMinimum, 4);
assert.equal(BusinessModel.calculatePreorderWeek({ ...ownerCashPlan, weekdays: 4 }).soldOutCash, 528.80);
assert.equal(BusinessModel.calculatePreorderWeek({ ...ownerCashPlan, weekdays: 4, sandwichPrice: 9.50 }).soldOutCash, 703.40);
const stretchMorning = { sandwiches: 48, coffees: 19, extraCoffees: 1, kitchenHours: 2.5, ownerHours: 4 };
const stretchPlan = {
  ...ownerCashPlan, sandwichPrice: undefined, weekdays: 2, morningCapacity: 48,
  weekday: stretchMorning, saturday: stretchMorning
};
const stretch = BusinessModel.calculatePreorderWeek(stretchPlan);
assert.equal(stretch.morningSandwiches, 144);
assert.equal(stretch.morningRevenue, 1263.99);
assert.equal(stretch.morningRemaining, 740.01);
assert.equal(stretch.sandwichesNeededPerMorning, 46);
assert.equal(stretch.repeatOpenSlots, 48);
assert.throws(() => BusinessModel.calculatePreorderWeek({ ...stretchPlan, morningCapacity: 47 }), /47 sandwich slots/);
const ownedKitchenPlan = { ...stretchPlan, kitchenHourlyRate: 0 };
const ownedKitchen = BusinessModel.calculatePreorderWeek(ownedKitchenPlan);
assert.equal(ownedKitchen.morningKitchen, 0);
assert.equal(ownedKitchen.morningRemaining, 920.01);
assert.equal(ownedKitchen.sandwichesNeededPerMorning, 37);
const weekday24 = { ...stretchMorning, sandwiches: 24, coffees: 10, kitchenHours: 1.25 };
const ownedKitchenSix = { ...ownedKitchenPlan, weekday: weekday24, saturday: weekday24, weekdays: 5, morningCapacity: 24 };
assert.equal(BusinessModel.calculatePreorderWeek(ownedKitchenSix).morningRemaining, 921.18);
assert.equal(BusinessModel.calculatePreorderWeek({ ...ownedKitchenSix, weeklyOverhead: 100 }).sandwichesNeededPerMorning, 21);
assert.equal(BusinessModel.calculateBreakfastBatch({
  kitchenHours: 2, ownerHours: 3.5, coffeeShare: 40, kitchenHourlyRate: 0, ownerHourlyRate: 0
}).twoDozen.remaining, 154.22);
const approvedSitePlan = { ...ownedKitchenSix, weeklyOverhead: 40, salesTaxRate: 0.06 };
const approvedSite = BusinessModel.calculatePreorderWeek(approvedSitePlan);
assert.equal(approvedSite.morningRevenue, 1269.96);
assert.equal(approvedSite.morningFees, 54.78);
assert.equal(approvedSite.morningRemaining, 878.90);
assert.equal(approvedSite.sandwichesNeededPerMorning, 20);
const unpaidOwnerHours = { ...morningPreorders, ownerHours: 5 };
const longerDay = BusinessModel.calculatePreorderWeek({ ...ownerCashPlan, weekday: unpaidOwnerHours, saturday: unpaidOwnerHours });
assert.equal(longerDay.morningRemaining, ownerCash.morningRemaining);
assert.ok(longerDay.weeklyHourly < ownerCash.weeklyHourly);
const newPrices = { sandwichPrice: 8.75, coffeePrice: 2.25 };
const adjustedBatch = BusinessModel.calculateBreakfastBatch({
  ...newPrices, kitchenHours: 1.5, ownerHours: 3.5, coffeeShare: 40
});
const adjustedSaturday = BusinessModel.calculatePreorderWeek({
  ...preorderWeek, ...newPrices, weekdays: 0,
  saturday: { sandwiches: 24, coffees: 10, kitchenHours: 1.5, ownerHours: 3.5 }
});
assert.equal(adjustedBatch.singleCoffee.sale, 11);
assert.equal(adjustedBatch.twoDozen.remaining, adjustedSaturday.morningRemaining);
assert.equal(preorderResults.morningRemaining, 21.45);
assert.equal(preorderResults.morningWaste, 8.05);
assert.equal(preorderResults.morningCoffees, 45);
assert.equal(preorderResults.morningBrewed, 50);
assert.equal(preorderResults.cashTargetGap, 78.55);
assert.ok(preorderResults.sandwichesNeededPerMorning > 24);
assert.equal(preorderResults.repeatOrders, 24);
assert.equal(preorderResults.repeatRevenue, 720);
assert.equal(preorderResults.repeatOpenSlots, 24);
assert.equal(preorderResults.repeatRemaining, -141.82);
assert.equal(preorderResults.repeatWithSingles, 1.94);
assert.equal(preorderResults.repeatSinglesForTarget, 41);
const repeatWithCoffee = BusinessModel.calculatePreorderWeek({ ...preorderWeek, repeatPaidCoffees: 1 });
assert.equal(repeatWithCoffee.repeatRevenue, 767.76);
assert.equal(repeatWithCoffee.repeatWithSingles, 27.62);
const repeatTwoDays = BusinessModel.calculatePreorderWeek({ ...preorderWeek, weekdays: 1 });
assert.equal(repeatTwoDays.repeatOrders, 12);
assert.equal(repeatTwoDays.repeatUnfilled, 12);
assert.equal(repeatTwoDays.repeatOpenSlots, 0);
const repeatSaturdayOnly = BusinessModel.calculatePreorderWeek({ ...preorderWeek, weekdays: 0, repeatHouseholds: 3 });
assert.equal(repeatSaturdayOnly.repeatOrders, 3);
assert.equal(repeatSaturdayOnly.repeatUnfilled, 3);
assert.ok(BusinessModel.calculatePreorderWeek({ ...preorderWeek, sandwichPrice: 8.73 }).morningRemaining < 100);
assert.ok(BusinessModel.calculatePreorderWeek({ ...preorderWeek, sandwichPrice: 8.74 }).morningRemaining >= 100);
assert.equal(preorderResults.coffeeWeeks.toFixed(1), "2.5");
assert.equal(preorderResults.coffeeWeeksWithAfternoon.toFixed(1), "2.2");
assert.equal(preorderResults.afternoonRemaining, 27.53);
assert.equal(preorderResults.afternoonWaste, 0.69);
assert.equal(preorderResults.afternoonMinimum, 8);
assert.equal(preorderResults.afternoonMinimumWithoutCoffee, 9);
assert.equal(preorderResults.withAfternoon, 48.98);
assert.equal(BusinessModel.calculatePreorderWeek({ ...preorderWeek, weekdays: 1, weeklyOverhead: 15 }).morningRemaining, -6.42);
const longAfternoon = BusinessModel.calculatePreorderWeek({
  ...preorderWeek, afternoon: { ...preorderWeek.afternoon, kitchenHours: 2, ownerHours: 2 }
});
assert.equal(longAfternoon.afternoonRemaining, -21.47);
assert.equal(longAfternoon.afternoonMinimum, null);
const coffeeOnly = BusinessModel.calculatePreorderWeek({
  ...preorderWeek, afternoon: { sandwiches: 0, coffees: 5, kitchenHours: 0, ownerHours: 0 }
});
assert.equal(coffeeOnly.afternoonRemaining, 4.85);
assert.equal(coffeeOnly.afternoonMinimum, 0);
const extraWaste = BusinessModel.calculatePreorderWeek({
  ...preorderWeek, afternoon: { ...preorderWeek.afternoon, extraBuns: 12, extraCoffees: 8 }
});
assert.equal(extraWaste.afternoonMinimum, 10);
assert.equal(extraWaste.afternoonMinimumWithoutCoffee, 11);
const noCoffee = { sandwiches: 0, coffees: 0, kitchenHours: 0, ownerHours: 0 };
assert.equal(BusinessModel.calculatePreorderWeek({ ...preorderWeek, weekdays: 0, saturday: noCoffee, afternoon: noCoffee }).coffeeWeeksWithAfternoon, null);

const pairMorning = { ...morningPreorders, bundles: 5 };
const pairWeek = { ...preorderWeek, weekday: pairMorning, saturday: pairMorning };
const bundleWithCoffee = BusinessModel.calculatePreorderWeek(pairWeek);
assert.equal(bundleWithCoffee.morningSandwiches, 110);
assert.equal(bundleWithCoffee.morningTickets, 85);
assert.equal(bundleWithCoffee.morningIncludedCoffees, 25);
assert.equal(bundleWithCoffee.morningBrewed, 75);
assert.equal(bundleWithCoffee.bundleContribution, 11.22);
assert.equal(bundleWithCoffee.morningRemaining, 2.45);
const bundleWithoutCoffee = BusinessModel.calculatePreorderWeek({ ...pairWeek, bundlePrice: 15, bundleCoffee: 0 });
assert.equal(bundleWithoutCoffee.bundleContribution, 11.11);
assert.equal(bundleWithoutCoffee.morningRemaining, -0.30);
const doubleBundleMorning = { ...pairMorning, doubleBundleOrders: 2 };
const groupedBundles = BusinessModel.calculatePreorderWeek({
  ...pairWeek, weekday: doubleBundleMorning, saturday: doubleBundleMorning, bundlePrice: 15, bundleCoffee: 0
});
assert.equal(groupedBundles.morningTickets, 75);
assert.equal(groupedBundles.morningRemaining, 0.70);
assert.throws(() => BusinessModel.calculatePreorderWeek({ ...pairWeek, weekday: { ...pairMorning, doubleBundleOrders: 3 } }), /two bundles sold/);
assert.throws(() => BusinessModel.calculatePreorderWeek({ ...pairWeek, saturday: { ...pairMorning, sandwiches: 9 } }), /two sandwiches sold/);
assert.throws(() => BusinessModel.calculatePreorderWeek({ ...preorderWeek, weekday: { ...morningPreorders, sandwiches: 25 } }), /24 sandwich slots/);

const splitShift = {
  morningStart: 420, morningEnd: 660, eveningStart: 960, eveningEnd: 1200,
  fridgeAnnualKwh: 360, wallOnlyKwh: 1.98, sunHours: 2.5, reservePercent: 20
};
const solar = BusinessModel.calculateSolarDay(splitShift);
assert.equal(solar.solarUsed.toFixed(2), "1.20");
assert.equal(solar.gridKwh.toFixed(2), "3.45");
assert.equal(Math.round(solar.totalShare), 26);
assert.equal(solar.morningCharge, 20);
assert.equal(Math.round(solar.eveningCharge), 43);
assert.equal(solar.morningStartNeeded, 59);
assert.equal(solar.eveningStartNeeded, 59);
assert.equal(BusinessModel.calculateSolarDay({ ...splitShift, batteryHealth: 80 }).eveningStartNeeded, 69);
assert.equal(BusinessModel.calculateSolarDay({ ...splitShift, lightsRun16Hours: true }).lightKwh, 3.36);
assert.equal(BusinessModel.calculateSolarDay({ ...splitShift, sunHours: 0 }).solarUsed, 0);
const noStorage = BusinessModel.calculateSolarDay({ ...splitShift, reservePercent: 100 });
assert.equal(noStorage.solarUsed.toFixed(2), "0.56");
assert.ok(noStorage.eveningStartNeeded > 100);
assert.throws(() => BusinessModel.calculateSolarDay({ ...splitShift, eveningStart: 600 }), /nonoverlapping/);

const browser = vm.createContext({});
vm.runInContext(fs.readFileSync(require.resolve("../assets/business-model"), "utf8"), browser);
assert.equal(browser.BusinessModel.calculate(bread).revenue, 3072);
assert.equal(browser.BusinessModel.calculateSolarDay(splitShift).eveningStartNeeded, 59);

console.log("Business model checks passed for browser and Node.");
