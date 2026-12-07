// Shared by the home-business calculator and its Node tests.
(function (root) {
  "use strict";

  function number(value, label, minimum = 0) {
    if (!Number.isFinite(value) || value < minimum) {
      throw new RangeError(`${label} must be at least ${minimum}.`);
    }
    return value;
  }

  function count(value, label, minimum = 0) {
    if (!Number.isSafeInteger(value) || value < minimum) {
      throw new RangeError(`${label} must be a whole number of at least ${minimum}.`);
    }
    return value;
  }

  function cents(value, label, minimum = 0) {
    number(value, label, minimum);
    const rounded = Math.round(value * 100);
    if (!Number.isSafeInteger(rounded)) throw new RangeError(`${label} is too large.`);
    return rounded;
  }

  function breakEven(fixedCost, contribution) {
    if (fixedCost === 0) return 0;
    return contribution > 0 ? Math.ceil(fixedCost / contribution) : null;
  }

  function calculate({
    target, price, unitCost, sessions, hoursPerSession, rentalPerHour,
    monthlyOverhead, ownerHourlyRate, unitsPerSession, rentedHoursPerSession = hoursPerSession,
    unsoldPerSession = 0
  }) {
    const targetCents = cents(target, "Revenue target");
    const priceCents = cents(price, "Price per sale", 0.01);
    const unitCostCents = cents(unitCost, "Cost per sale");
    const overheadCents = cents(monthlyOverhead, "Monthly overhead");
    const rentalRateCents = cents(rentalPerHour, "Hourly rental rate");
    const ownerRateCents = cents(ownerHourlyRate, "Owner hourly rate");
    count(sessions, "Monthly sessions", 1);
    count(unitsPerSession, "Sales per session");
    count(unsoldPerSession, "Unsold units per session");
    number(hoursPerSession, "Owner hours per session");
    number(rentedHoursPerSession, "Rented hours per session");

    const requiredUnits = Math.ceil(targetCents / priceCents);
    const monthlyUnits = sessions * unitsPerSession;
    const monthlyUnsold = sessions * unsoldPerSession;
    const totalHours = sessions * hoursPerSession;
    const rentedHours = sessions * rentedHoursPerSession;
    const rentalCost = Math.round(rentalRateCents * rentedHours);
    // Project the same number of unsold units per session when calculating break-even.
    const wasteCost = monthlyUnsold * unitCostCents;
    const fixedCost = overheadCents + rentalCost + wasteCost;
    const revenue = monthlyUnits * priceCents;
    const cashCosts = (monthlyUnits * unitCostCents) + fixedCost;
    const cashRemaining = revenue - cashCosts;
    const laborValue = Math.round(ownerRateCents * totalHours);
    const fullFixedCost = fixedCost + laborValue;
    const afterLabor = cashRemaining - laborValue;
    const contribution = priceCents - unitCostCents;

    if (![monthlyUnits, monthlyUnsold, revenue, cashCosts, fullFixedCost, afterLabor].every(Number.isSafeInteger)) {
      throw new RangeError("The monthly totals are too large.");
    }

    return {
      requiredUnits,
      requiredPerSession: Math.ceil(requiredUnits / sessions),
      monthlyUnits,
      monthlyUnsold,
      wasteCost: wasteCost / 100,
      revenue: revenue / 100,
      cashCosts: cashCosts / 100,
      cashRemaining: cashRemaining / 100,
      laborValue: laborValue / 100,
      afterLabor: afterLabor / 100,
      breakEvenUnits: breakEven(fixedCost, contribution),
      afterLaborBreakEvenUnits: breakEven(fullFixedCost, contribution),
      effectiveHourly: totalHours > 0 ? cashRemaining / 100 / totalHours : null,
      totalHours,
      rentalCost: rentalCost / 100
    };
  }

  function calculateSandwich({
    flourBagPrice, flourBagPounds, flourGramsPerBun, otherBunCost,
    eggPackPrice, eggsPerPack, sausagePackPrice, linksPerPack, butterCost, wrapAndPayment
  }) {
    number(flourBagPounds, "Flour bag weight", 0.01);
    number(flourGramsPerBun, "Flour per bun", 1);
    count(eggsPerPack, "Eggs per carton", 1);
    count(linksPerPack, "Links per package", 1);

    const flour = Math.round(cents(flourBagPrice, "Flour bag price") * flourGramsPerBun / (flourBagPounds * 453.59237));
    const bun = flour + cents(otherBunCost, "Other bun ingredients");
    const eggs = Math.round(cents(eggPackPrice, "Egg carton price") * 2 / eggsPerPack);
    const sausage = Math.round(cents(sausagePackPrice, "Sausage package price") / linksPerPack / 2);
    const ingredients = bun + eggs + sausage + cents(butterCost, "Toasting butter");
    const sandwich = ingredients + cents(wrapAndPayment, "Wrapper and payment");
    if (!Number.isSafeInteger(sandwich * 24)) throw new RangeError("The sandwich costs are too large.");

    return {
      flour: flour / 100,
      bun: bun / 100,
      eggs: eggs / 100,
      sausage: sausage / 100,
      sandwich: sandwich / 100,
      dozen: sandwich * 12 / 100,
      twoDozen: sandwich * 24 / 100,
      dozenIngredients: ingredients * 12 / 100,
      twoDozenIngredients: ingredients * 24 / 100
    };
  }

  function calculateOvenUpgrade({
    ovenPrice, setupCost, savingWeeks, stopsPerWeek, ordersPerStop,
    orderContribution, weeklyFixedCosts, weeklyOwnerPay
  }) {
    const total = cents(ovenPrice, "Oven price") + cents(setupCost, "Setup cost");
    const contribution = cents(orderContribution, "Contribution per order", 0.01);
    const fixedCosts = cents(weeklyFixedCosts, "Weekly fixed costs") + cents(weeklyOwnerPay, "Weekly owner pay");
    count(savingWeeks, "Weeks to save", 1);
    count(stopsPerWeek, "Stops per week", 1);
    count(ordersPerStop, "Expected orders per stop");

    const weeklyOrders = stopsPerWeek * ordersPerStop;
    const weeklyContribution = weeklyOrders * contribution;
    const weeklyReserve = Math.ceil(total / savingWeeks);
    const weeklyTarget = fixedCosts + weeklyReserve;
    if (![total, weeklyOrders, weeklyContribution, weeklyTarget].every(Number.isSafeInteger)) {
      throw new RangeError("The upgrade totals are too large.");
    }
    const availableCash = weeklyContribution - fixedCosts;
    const requiredOrders = breakEven(weeklyTarget, contribution);

    return {
      total: total / 100,
      weeklyReserve: weeklyReserve / 100,
      perStopReserve: Math.ceil(weeklyReserve / stopsPerWeek) / 100,
      perOrderReserve: weeklyOrders ? Math.ceil(weeklyReserve / weeklyOrders) / 100 : null,
      requiredOrders,
      requiredOrdersPerStop: Math.ceil(requiredOrders / stopsPerWeek),
      cashAfterReserve: (weeklyContribution - weeklyTarget) / 100,
      weeksAtFullSurplus: breakEven(total, availableCash)
    };
  }

  function calculateCoffee({
    servingsBrewed, servingsSold, servingOunces, gramsPerServing,
    bagPrice, bagPounds, servingSupplies, standalonePrice, equipmentCost
  }) {
    count(servingsBrewed, "Cups brewed", 1);
    count(servingsSold, "Cups sold");
    if (servingsSold > servingsBrewed) throw new RangeError("Cups sold cannot exceed cups brewed.");
    number(servingOunces, "Serving size", 1);
    number(gramsPerServing, "Grounds per serving", 1);
    number(bagPounds, "Bag weight", 0.01);
    const bagCents = cents(bagPrice, "Coffee bag price");
    const supplyCents = cents(servingSupplies, "Supplies per serving");
    const priceCents = cents(standalonePrice, "Standalone price");
    const equipmentCents = cents(equipmentCost, "Equipment cost");

    const brewOunces = servingsBrewed * servingOunces;
    const groundsGrams = servingsBrewed * gramsPerServing;
    const batchCost = Math.round(groundsGrams * bagCents / (bagPounds * 453.59237)) +
      servingsSold * supplyCents;
    const standaloneContribution = servingsSold * priceCents - batchCost;
    if (![brewOunces, groundsGrams].every(Number.isFinite) ||
        ![batchCost, standaloneContribution].every(Number.isSafeInteger)) {
      throw new RangeError("The coffee batch totals are too large.");
    }

    return {
      brewOunces,
      brewLiters: brewOunces * 0.02957353,
      groundsGrams,
      batchCost: batchCost / 100,
      costPerCup: servingsSold ? batchCost / servingsSold / 100 : null,
      standaloneContribution: standaloneContribution / 100,
      recoveryCups: breakEven(equipmentCents, servingsSold ? standaloneContribution / servingsSold : 0)
    };
  }

  function calculateSandwichTiming({ sandwiches, setupMinutes, minutesPerRound, sandwichesPerRound }) {
    count(sandwiches, "Sandwiches", 1);
    count(setupMinutes, "Other kitchen minutes");
    count(minutesPerRound, "Minutes per round", 1);
    count(sandwichesPerRound, "Sandwiches per round", 1);
    const rounds = Math.ceil(sandwiches / sandwichesPerRound);
    const elapsedMinutes = setupMinutes + rounds * minutesPerRound;
    const bookedMinutes = Math.ceil(elapsedMinutes / 15) * 15;
    return { rounds, elapsedMinutes, bookedHours: bookedMinutes / 60 };
  }

  function calculateFoodStartup({ managers, coursePrice, countyCertificate, license, planReview, inspection, initialStock }) {
    count(managers, "Certified managers");
    const certification = managers * (cents(coursePrice, "Course and exam") + cents(countyCertificate, "County certificate"));
    const permits = certification + cents(license, "Food facility license") + cents(planReview, "Plan review")
      + cents(inspection, "Additional inspection fee");
    return {
      certification: certification / 100,
      permits: permits / 100,
      startup: (permits + cents(initialStock, "Initial stock")) / 100
    };
  }

  // Costed Saturday batch. Keep full cents through each shift calculation.
  const preorderRecipe = {
    sandwichesPerBatch: 24,
    sandwichSuppliesCents: 4010,
    coffeeServiceCents: 414,
    brewCentsPerCup: 1717 / 25,
    extraBunCents: 46
  };
  const breakfastSandwichPrice = 7.99;
  const preorderRates = { kitchenPerHour: 24, ownerPerHour: 25, cardRate: 0.03, cardFixedCents: 10 };

  function preorderSupplies(sandwiches, coffees) {
    const { sandwichesPerBatch, sandwichSuppliesCents, coffeeServiceCents, brewCentsPerCup } = preorderRecipe;
    return Math.round((sandwiches * sandwichSuppliesCents + coffees * coffeeServiceCents) / sandwichesPerBatch + coffees * brewCentsPerCup);
  }

  function preorderPaymentFee(revenue, tickets) {
    return Math.round(revenue * preorderRates.cardRate + tickets * preorderRates.cardFixedCents);
  }

  function preorderOrder(sandwiches, coffees, revenue, tickets = 1, salesTaxRate = 0) {
    const supplies = preorderSupplies(sandwiches, coffees);
    const fees = preorderPaymentFee(revenue * (1 + salesTaxRate), tickets);
    return { supplies, fees, contribution: revenue - supplies - fees };
  }

  function calculateBreakfastBatch({
    kitchenHours, ownerHours, coffeeShare, sandwichPrice = breakfastSandwichPrice, coffeePrice = 1.99,
    kitchenHourlyRate = preorderRates.kitchenPerHour, ownerHourlyRate = preorderRates.ownerPerHour, salesTaxRate = 0
  }) {
    const kitchen = cents(number(kitchenHours, "Kitchen hours") * number(kitchenHourlyRate, "Kitchen hourly rate"), "Kitchen cost");
    const hours = number(ownerHours, "Owner hours");
    const labor = cents(hours * number(ownerHourlyRate, "Owner hourly rate"), "Owner pay");
    const taxRate = number(salesTaxRate, "Sales tax rate");
    const sandwichCents = cents(sandwichPrice, "Sandwich price");
    const coffeeCents = cents(coffeePrice, "Coffee price");
    number(coffeeShare, "Coffee orders per 100 sandwiches");
    if (coffeeShare > 100) throw new RangeError("Choose up to 100 paid coffees per 100 sandwiches.");

    function ticket(sandwiches, coffees, revenue) {
      const order = preorderOrder(sandwiches, coffees, revenue, 1, taxRate);
      return { sale: revenue / 100, cost: (order.supplies + order.fees) / 100, contribution: order.contribution / 100 };
    }

    function morning(sandwiches) {
      const coffees = Math.round(sandwiches * coffeeShare / 100);
      const revenue = sandwiches * sandwichCents + coffees * coffeeCents;
      const { contribution } = preorderOrder(sandwiches, coffees, revenue, sandwiches, taxRate);
      const remaining = (contribution - kitchen - labor) / 100;
      return { coffees, sales: revenue / 100, remaining, hourly: hours > 0 ? remaining / hours : null };
    }

    return {
      dozen: morning(12), twoDozen: morning(24),
      coffeePrice: coffeeCents / 100,
      single: ticket(1, 0, sandwichCents), singleCoffee: ticket(1, 1, sandwichCents + coffeeCents),
      pair: ticket(2, 0, 1500), pairCoffee: ticket(2, 1, 1600), twoPairs: ticket(4, 0, 3000)
    };
  }

  function calculateMuffinPilot({ price }) {
    const unitPrice = cents(price, "Muffin price");
    const batchCost = 720;
    const ownerPay = cents(preorderRates.ownerPerHour * 0.25, "Owner pay");
    const extraKitchen = cents(preorderRates.kitchenPerHour * 0.5, "Extra kitchen cost");
    const results = {};
    for (const sold of [6, 10, 12]) {
      const revenue = sold * unitPrice;
      // An add-on shares an existing order's fixed payment fee.
      const remaining = revenue - preorderPaymentFee(revenue, 0) - batchCost - ownerPay;
      results[`sold${sold}`] = remaining / 100;
      results[`extra${sold}`] = (remaining - extraKitchen) / 100;
    }
    return results;
  }

  function calculateBagelSubstitution({ bagelPrice }) {
    const change = cents(bagelPrice, "Cost per bagel") - preorderRecipe.extraBunCents;
    const { supplies, fees } = preorderOrder(1, 0, Math.round(breakfastSandwichPrice * 100));
    return { singleCost: (supplies + fees + change) / 100, batchChange: (24 * change) / 100 };
  }

  function calculatePreorderWeek({
    weekday, saturday, afternoon, weeklyOverhead, weekdays, sandwichPrice = breakfastSandwichPrice, coffeePrice, morningCapacity = 24,
    bundlePrice = 16, bundleCoffee = 1, cashTarget = 100, repeatHouseholds = 12, repeatVisits = 2, repeatPaidCoffees = 0,
    kitchenHourlyRate = preorderRates.kitchenPerHour, ownerHourlyRate = preorderRates.ownerPerHour, salesTaxRate = 0
  }) {
    const kitchenRate = number(kitchenHourlyRate, "Kitchen hourly rate");
    const overhead = cents(weeklyOverhead, "Other weekly costs");
    const target = cents(cashTarget, "Weekly cash target");
    const hourlyRate = number(ownerHourlyRate, "Owner hourly rate");
    count(weekdays, "Weekdays");
    count(morningCapacity, "Morning sandwich slots");
    if (morningCapacity < 1 || morningCapacity > 48) throw new RangeError("Use 1–48 sandwich slots per morning.");
    count(repeatHouseholds, "Repeat households");
    count(repeatVisits, "Weekly visits per household");
    count(repeatPaidCoffees, "Paid coffees per repeat order");
    if (weekdays > 5) throw new RangeError("Use up to five weekdays plus Saturday.");
    const taxRate = number(salesTaxRate, "Sales tax rate");
    const sandwichCents = cents(sandwichPrice, "Sandwich price");
    const coffeeCents = cents(coffeePrice, "Coffee price");
    const bundleCents = cents(bundlePrice, "Two-sandwich price");
    count(bundleCoffee, "Coffees included per bundle");
    if (bundleCoffee > 2) throw new RangeError("Include up to two coffees per bundle.");
    const emptyShift = { kitchenCents: 0, ownerCents: 0, extraBuns: 0, extraCoffees: 0, bundles: 0, doubleBundleOrders: 0 };

    function shift(sandwiches, coffees, { kitchenCents, ownerCents, extraBuns, extraCoffees, bundles, doubleBundleOrders }) {
      const singles = sandwiches - 2 * bundles;
      const includedCoffees = bundles * bundleCoffee;
      const revenue = singles * sandwichCents + bundles * bundleCents + coffees * coffeeCents;
      const servedCoffees = coffees + includedCoffees;
      const brewed = servedCoffees + extraCoffees;
      const waste = Math.round(extraBuns * preorderRecipe.extraBunCents + extraCoffees * preorderRecipe.brewCentsPerCup);
      const tickets = Math.max(sandwiches, servedCoffees) - bundles - doubleBundleOrders;
      const { supplies, fees, contribution } = preorderOrder(sandwiches, servedCoffees, revenue, tickets, taxRate);
      return {
        revenue,
        supplies,
        waste,
        brewed,
        includedCoffees,
        tickets,
        singles,
        bundles,
        doubleBundleOrders,
        fees,
        kitchenCents,
        ownerCents,
        extraBuns,
        extraCoffees,
        remaining: contribution - waste - kitchenCents - ownerCents
      };
    }

    function readShift(input, label, capacity) {
      const sandwiches = count(input.sandwiches, `${label} sandwiches`);
      const coffees = count(input.coffees, `${label} coffees`);
      const bundles = count(input.bundles ?? 0, `${label} two-sandwich orders`);
      const doubleBundleOrders = count(input.doubleBundleOrders ?? 0, `${label} orders with two bundles`);
      if (sandwiches > capacity) throw new RangeError(`${label} has ${capacity} sandwich slots.`);
      if (coffees > capacity) throw new RangeError(`${label} can model up to ${capacity} coffees.`);
      if (2 * bundles > sandwiches) throw new RangeError(`${label} needs two sandwiches sold for every bundle.`);
      if (2 * doubleBundleOrders > bundles) throw new RangeError(`${label} needs two bundles sold for every combined order.`);
      return shift(sandwiches, coffees, {
        bundles,
        doubleBundleOrders,
        kitchenCents: cents(number(input.kitchenHours, `${label} kitchen hours`) * kitchenRate, `${label} kitchen cost`),
        ownerCents: cents(number(input.ownerHours, `${label} owner hours`) * hourlyRate, `${label} owner pay`),
        extraBuns: count(input.extraBuns ?? 0, `${label} extra buns`),
        extraCoffees: count(input.extraCoffees ?? 0, `${label} extra coffees`)
      });
    }

    const weekdayResult = readShift(weekday, "Weekday morning", morningCapacity);
    const saturdayResult = readShift(saturday, "Saturday morning", morningCapacity);
    const afternoonResult = readShift(afternoon, "Afternoon", 12);
    const morningRemaining = weekdayResult.remaining * weekdays + saturdayResult.remaining - overhead;
    const morningOwnerHours = weekday.ownerHours * weekdays + saturday.ownerHours;
    const weeklyHourly = morningOwnerHours > 0 ? morningRemaining / 100 / morningOwnerHours : null;
    function shiftAtVolume(input, current, sandwiches) {
      const coffees = input.sandwiches > 0
        ? Math.min(48, Math.round(input.coffees * sandwiches / input.sandwiches))
        : input.coffees;
      const bundles = Math.min(current.bundles, Math.floor(sandwiches / 2));
      const doubleBundleOrders = Math.min(current.doubleBundleOrders, Math.floor(bundles / 2));
      return shift(sandwiches, coffees, { ...current, bundles, doubleBundleOrders, extraBuns: 0 }).remaining;
    }
    const cashAtVolume = (sandwiches) => shiftAtVolume(weekday, weekdayResult, sandwiches) * weekdays
      + shiftAtVolume(saturday, saturdayResult, sandwiches) - overhead;
    const soldOutCash = cashAtVolume(morningCapacity);
    const morningBrewed = weekdayResult.brewed * weekdays + saturdayResult.brewed;
    const totalBrewed = morningBrewed + afternoonResult.brewed;
    let sandwichesNeededPerMorning = null;
    for (let sandwiches = 0; sandwiches <= 48; sandwiches += 1) {
      if (cashAtVolume(sandwiches) >= target) {
        sandwichesNeededPerMorning = sandwiches;
        break;
      }
    }

    function afternoonMinimum(coffees) {
      for (let sandwiches = 0; sandwiches <= 12; sandwiches += 1) {
        const bundles = Math.min(afternoonResult.bundles, Math.floor(sandwiches / 2));
        const doubleBundleOrders = Math.min(afternoonResult.doubleBundleOrders, Math.floor(bundles / 2));
        if (shift(sandwiches, coffees, { ...afternoonResult, bundles, doubleBundleOrders }).remaining > 0) {
          return sandwiches;
        }
      }
      return null;
    }

    const mornings = weekdays + 1;
    const repeatOrders = Math.min(repeatHouseholds * Math.min(repeatVisits, mornings), mornings * Math.floor(morningCapacity / 4));
    const openSlots = mornings * morningCapacity - repeatOrders * 4;
    const morningKitchen = weekdayResult.kitchenCents * weekdays + saturdayResult.kitchenCents;
    const morningOwner = weekdayResult.ownerCents * weekdays + saturdayResult.ownerCents;
    const familyOrderPrice = 3000 + repeatPaidCoffees * coffeeCents;
    const familyOrderContribution = preorderOrder(4, repeatPaidCoffees, familyOrderPrice, 1, taxRate).contribution;
    const repeatRemaining = repeatOrders * familyOrderContribution - morningKitchen - morningOwner - overhead;
    const singleContribution = shift(1, 0, emptyShift).remaining;

    return {
      morningRevenue: (weekdayResult.revenue * weekdays + saturdayResult.revenue) / 100,
      morningSupplies: (weekdayResult.supplies * weekdays + saturdayResult.supplies) / 100,
      morningWaste: (weekdayResult.waste * weekdays + saturdayResult.waste) / 100,
      morningFees: (weekdayResult.fees * weekdays + saturdayResult.fees) / 100,
      morningKitchen: morningKitchen / 100,
      morningOwner: morningOwner / 100,
      morningOverhead: overhead / 100,
      morningCoffees: weekday.coffees * weekdays + saturday.coffees,
      morningIncludedCoffees: weekdayResult.includedCoffees * weekdays + saturdayResult.includedCoffees,
      morningSandwiches: weekday.sandwiches * weekdays + saturday.sandwiches,
      morningTickets: weekdayResult.tickets * weekdays + saturdayResult.tickets,
      morningBrewed,
      weekdayRemaining: weekdayResult.remaining / 100,
      saturdayRemaining: saturdayResult.remaining / 100,
      morningRemaining: morningRemaining / 100,
      weeklyHourly,
      soldOutCash: soldOutCash / 100,
      cashTargetGap: Math.max(0, target - morningRemaining) / 100,
      sandwichesNeededPerMorning,
      bundleContribution: shift(2, 0, { ...emptyShift, bundles: 1 }).remaining / 100,
      repeatOrders,
      repeatUnfilled: repeatHouseholds * repeatVisits - repeatOrders,
      repeatRevenue: repeatOrders * familyOrderPrice / 100,
      repeatSandwiches: repeatOrders * 4,
      repeatOpenSlots: openSlots,
      repeatRemaining: repeatRemaining / 100,
      repeatWithSingles: (repeatRemaining + openSlots * singleContribution) / 100,
      repeatSinglesForTarget: breakEven(Math.max(0, target - repeatRemaining), singleContribution),
      afternoonRemaining: afternoonResult.remaining / 100,
      afternoonWaste: afternoonResult.waste / 100,
      withAfternoon: (morningRemaining + afternoonResult.remaining) / 100,
      coffeeWeeks: morningBrewed > 0 ? 5 * 453.59237 / (18 * morningBrewed) : null,
      coffeeWeeksWithAfternoon: totalBrewed > 0 ? 5 * 453.59237 / (18 * totalBrewed) : null,
      afternoonMinimum: afternoonMinimum(afternoon.coffees),
      afternoonMinimumWithoutCoffee: afternoonMinimum(0)
    };
  }

  function calculateSolarDay({
    morningStart, morningEnd, eveningStart, eveningEnd, lightsRun16Hours,
    fridgeAnnualKwh, wallOnlyKwh, sunHours, reservePercent, batteryHealth = 100
  }) {
    const minutesPerDay = 1440;
    const intervalMinutes = 15;
    const batteryKwh = 3.072;
    const inverterEfficiency = 0.85;
    const lightKw = 0.210;
    const solarKw = 0.600;
    const solarStart = 9 * 60;
    const solarEnd = 15 * 60;
    const solarHours = (solarEnd - solarStart) / 60;

    for (const minute of [morningStart, morningEnd, eveningStart, eveningEnd]) {
      if (!Number.isInteger(minute) || minute < 0 || minute >= minutesPerDay || minute % intervalMinutes !== 0) {
        throw new RangeError("Use times in 15-minute steps within the same day.");
      }
    }
    if (!(morningStart < morningEnd && morningEnd <= eveningStart && eveningStart < eveningEnd)) {
      throw new RangeError("Enter two nonoverlapping opening blocks in order.");
    }
    number(fridgeAnnualKwh, "Annual fridge energy");
    number(wallOnlyKwh, "Wall-only energy");
    number(sunHours, "Equivalent sun hours");
    number(reservePercent, "Battery reserve");
    if (batteryHealth !== 80 && batteryHealth !== 100) {
      throw new RangeError("Choose 100% or 80% battery capacity.");
    }
    if (sunHours > solarHours || reservePercent > 100) {
      throw new RangeError("Use at most 6 sun hours and a reserve up to 100%.");
    }

    const fridgeKwh = fridgeAnnualKwh / 365;
    const fridgeKw = fridgeKwh / 24;
    const hoursOpen = (morningEnd - morningStart + eveningEnd - eveningStart) / 60;
    const lightKwh = lightKw * (lightsRun16Hours ? 16 : hoursOpen);
    const solarKwh = solarKw * sunHours * 0.8;
    const usableBatteryKwh = batteryKwh * batteryHealth / 100 * inverterEfficiency;
    const capacityAboveReserve = usableBatteryKwh * (1 - reservePercent / 100);
    const kwhPerSolarInterval = solarKwh / (solarHours * 60 / intervalMinutes);
    let storedKwh = 0;
    let solarUsed = 0;
    let morningCharge;
    let eveningCharge;
    let morningKwh = 0;
    let eveningKwh = 0;

    for (let minute = 0; minute < minutesPerDay; minute += intervalMinutes) {
      const charge = reservePercent + storedKwh / usableBatteryKwh * 100;
      if (minute === morningStart) morningCharge = charge;
      if (minute === eveningStart) eveningCharge = charge;

      const morning = minute >= morningStart && minute < morningEnd;
      const evening = minute >= eveningStart && minute < eveningEnd;
      const lightsOn = lightsRun16Hours
        ? (minute - morningStart + minutesPerDay) % minutesPerDay < 16 * 60
        : morning || evening;
      const demand = (fridgeKw + (lightsOn ? lightKw : 0)) * intervalMinutes / 60;
      if (morning) morningKwh += demand;
      if (evening) eveningKwh += demand;

      const solar = minute >= solarStart && minute < solarEnd ? kwhPerSolarInterval : 0;
      const direct = Math.min(demand, solar);
      const fromBattery = Math.min(storedKwh, demand - direct);
      solarUsed += direct + fromBattery;
      storedKwh = Math.min(capacityAboveReserve, storedKwh - fromBattery + solar - direct);
    }

    const monitoredKwh = fridgeKwh + lightKwh;
    const totalKwh = monitoredKwh + wallOnlyKwh;
    const startChargeNeeded = (blockKwh) => Math.ceil(reservePercent + blockKwh / usableBatteryKwh * 100);

    return {
      fridgeKwh,
      lightKwh,
      monitoredKwh,
      solarKwh,
      solarUsed,
      wallOnlyKwh,
      gridKwh: Math.max(0, totalKwh - solarUsed),
      monitoredShare: monitoredKwh > 0 ? solarUsed / monitoredKwh * 100 : 0,
      totalShare: totalKwh > 0 ? solarUsed / totalKwh * 100 : 0,
      morningCharge,
      eveningCharge,
      morningStartNeeded: startChargeNeeded(morningKwh),
      eveningStartNeeded: startChargeNeeded(eveningKwh)
    };
  }

  const BusinessModel = {
    calculate, calculateCoffee, calculateSandwich, calculateOvenUpgrade,
    calculateSandwichTiming, calculateFoodStartup, calculateBreakfastBatch, calculateMuffinPilot,
    calculateBagelSubstitution, calculatePreorderWeek, calculateSolarDay
  };
  if (typeof module === "object" && module.exports) module.exports = BusinessModel;
  else root.BusinessModel = BusinessModel;
})(globalThis);
