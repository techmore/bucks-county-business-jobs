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

  const BusinessModel = { calculate };
  if (typeof module === "object" && module.exports) module.exports = BusinessModel;
  else root.BusinessModel = BusinessModel;
})(globalThis);
