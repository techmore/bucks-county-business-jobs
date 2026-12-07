const breakfastSalesTaxRate = 0.06;

(() => {
  const form = document.querySelector("#business-model-form");
  const results = form.querySelector(".business-results");
  const summary = document.querySelector("#business-target-summary");
  const error = document.querySelector("#business-error");
  const presets = {
    bread: { price: 24, unitsPerSession: 32, sessions: 4, unitCost: 6, monthlyOverhead: 150, hoursPerSession: 12, ownerHourlyRate: 25, rentalPerHour: 0, rentedHoursPerSession: 0 },
    dinner: { price: 42, unitsPerSession: 18, sessions: 4, unitCost: 16, monthlyOverhead: 150, hoursPerSession: 7, ownerHourlyRate: 25, rentalPerHour: 25, rentedHoursPerSession: 4 },
    sandwich: { price: 8, unitsPerSession: 47, sessions: 8, unitCost: 4.13, monthlyOverhead: 150, hoursPerSession: 5, ownerHourlyRate: 25, rentalPerHour: 24, rentedHoursPerSession: 4 },
    route: { price: 9, unitsPerSession: 28, unsoldPerSession: 2, sessions: 8, unitCost: 4.75, monthlyOverhead: 250, hoursPerSession: 5, ownerHourlyRate: 25, rentalPerHour: 24, rentedHoursPerSession: 3 },
    valueBreakfast: { price: 5.99, unitsPerSession: 42, unsoldPerSession: 1, sessions: 8, unitCost: 2.22, monthlyOverhead: 250, hoursPerSession: 5, ownerHourlyRate: 25, rentalPerHour: 24, rentedHoursPerSession: 3 },
    hashbrown: { price: 10, unitsPerSession: 25, unsoldPerSession: 2, sessions: 8, unitCost: 3.75, monthlyOverhead: 250, hoursPerSession: 5, ownerHourlyRate: 25, rentalPerHour: 24, rentedHoursPerSession: 3 },
    hosting: { price: 99, unitsPerSession: 1, sessions: 31, unitCost: 12, monthlyOverhead: 80, hoursPerSession: 2, ownerHourlyRate: 25, rentalPerHour: 0, rentedHoursPerSession: 0 },
    website: { price: 300, unitsPerSession: 1, sessions: 10, unitCost: 12, monthlyOverhead: 80, hoursPerSession: 3, ownerHourlyRate: 25, rentalPerHour: 0, rentedHoursPerSession: 0 }
  };
  const whole = new Intl.NumberFormat("en-US");
  const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2, minimumFractionDigits: 0 });
  const hourly = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  const startingTarget = (offer) => ["route", "valueBreakfast", "hashbrown"].includes(offer) ? 2000 : Number(form.elements.target.defaultValue);
  let activePreset = form.elements.preset.value;
  const resultFields = results.querySelectorAll("[data-result]");
  const unitFields = new Set(["monthlyUnits", "monthlyUnsold", "requiredPerSession", "breakEvenUnits", "afterLaborBreakEvenUnits"]);

  function render() {
    const fields = [...form.querySelectorAll("input[type=number]")];
    try {
      const invalid = fields.find((field) => !field.validity.valid);
      if (invalid) {
        const label = invalid.closest("label").textContent.trim();
        throw new RangeError(`${label}. ${invalid.validationMessage}`);
      }
      const inputs = Object.fromEntries(fields.map((field) => [field.name, field.valueAsNumber]));
      const model = BusinessModel.calculate(inputs);
      const difference = Math.round((model.revenue - inputs.target) * 100) / 100;
      const progress = difference < 0 ? `${dollars.format(-difference)} below target.` :
        difference > 0 ? `${dollars.format(difference)} above target.` : "At target.";
      summary.textContent = `${whole.format(model.requiredUnits)} units a month to reach ${dollars.format(inputs.target)} in sales. ${progress}`;
      for (const field of resultFields) {
        const key = field.dataset.result;
        const value = model[key];
        if (value === null) {
          field.textContent = key === "effectiveHourly" ? "—" : "Unreachable";
          continue;
        }
        const format = unitFields.has(key) ? whole : key === "effectiveHourly" ? hourly : dollars;
        field.textContent = format.format(value);
      }
      error.hidden = true;
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
      summary.textContent = "Enter valid values to see your projection.";
      for (const field of resultFields) field.textContent = "—";
    }
  }

  function applyPreset(name) {
    for (const [key, value] of Object.entries({ unsoldPerSession: 0, ...presets[name] })) form.elements[key].value = value;
  }

  for (const comparison of document.querySelectorAll("[data-comparison]")) {
    const model = BusinessModel.calculate({ target: 3000, ...presets[comparison.dataset.comparison] });
    const cash = dollars.format(Math.abs(model.cashRemaining));
    comparison.textContent = model.cashRemaining < 0
      ? cash + " cash shortfall"
      : cash + " cash you keep";
  }

  form.addEventListener("input", ({ target }) => {
    if (target.name === "preset") {
      if (form.elements.target.valueAsNumber === startingTarget(activePreset)) {
        form.elements.target.value = startingTarget(target.value);
      }
      activePreset = target.value;
      applyPreset(activePreset);
    }
    render();
  });
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("reset", (event) => {
    event.preventDefault();
    form.elements.target.value = startingTarget(activePreset);
    applyPreset(activePreset);
    render();
  });
  render();
})();

function bindCostCalculator(form, error, resultAttribute, calculate, amountKeys = []) {
  const resultFields = form.querySelectorAll(`[${resultAttribute}]`);
  const amounts = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
  const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

  function render() {
    const inputs = [...form.querySelectorAll("input, select")];
    try {
      const invalid = inputs.find((input) => !input.validity.valid);
      if (invalid) {
        throw new RangeError(`${invalid.closest("label").textContent.trim()}. ${invalid.validationMessage}`);
      }
      const model = calculate(
        Object.fromEntries(inputs.map((input) => [input.name, input.tagName === "SELECT" ? Number(input.value) : input.valueAsNumber]))
      );
      for (const field of resultFields) {
        const key = field.getAttribute(resultAttribute);
        const value = model[key];
        field.textContent = value === null ? "—" : (amountKeys.includes(key) ? amounts : dollars).format(value);
      }
      error.hidden = true;
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
      for (const field of resultFields) field.textContent = "—";
    }
  }

  form.addEventListener("input", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
}

bindCostCalculator(
  document.querySelector("#sandwich-cost-form"),
  document.querySelector("#sandwich-cost-error"),
  "data-sandwich-result",
  BusinessModel.calculateSandwich
);
bindCostCalculator(
  document.querySelector("#coffee-model-form"),
  document.querySelector("#coffee-model-error"),
  "data-coffee-result",
  BusinessModel.calculateCoffee,
  ["brewOunces", "brewLiters", "groundsGrams", "recoveryCups"]
);
bindCostCalculator(
  document.querySelector("#oven-upgrade-form"),
  document.querySelector("#oven-upgrade-error"),
  "data-upgrade-result",
  BusinessModel.calculateOvenUpgrade,
  ["requiredOrders", "requiredOrdersPerStop", "weeksAtFullSurplus"]
);
bindCostCalculator(
  document.querySelector("#food-startup-form"),
  document.querySelector("#food-startup-error"),
  "data-startup-result",
  BusinessModel.calculateFoodStartup
);
bindCostCalculator(
  document.querySelector("#muffin-pilot-form"),
  document.querySelector("#muffin-pilot-error"),
  "data-muffin-result",
  BusinessModel.calculateMuffinPilot
);
bindCostCalculator(
  document.querySelector("#bagel-test-form"),
  document.querySelector("#bagel-test-error"),
  "data-bagel-result",
  BusinessModel.calculateBagelSubstitution
);

(() => {
  const section = document.querySelector("#breakfast-small-batch");
  const form = section.querySelector("#breakfast-batch-form");
  const weekly = document.querySelector("#preorder-week-form");
  const weeklyFields = [weekly.elements.coffeePrice, weekly.elements.kitchenHourlyRate];
  const saturdayHours = new Map([
    [form.elements.kitchenHours, weekly.elements.namedItem("saturday-kitchenHours")],
    [form.elements.ownerHours, weekly.elements.namedItem("saturday-ownerHours")]
  ]);
  const outputs = section.querySelectorAll("[data-batch-result]");
  const cases = section.querySelectorAll("[data-batch-case]");
  const error = section.querySelector("#breakfast-batch-error");
  const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

  function render() {
    const inputs = [...form.querySelectorAll("input"), ...weeklyFields];
    const invalid = inputs.find((input) => !input.validity.valid);
    if (invalid) {
      const coffeePriceInvalid = !weekly.elements.coffeePrice.validity.valid;
      error.textContent = weeklyFields.includes(invalid)
        ? "Check the coffee price and kitchen rate in the weekly plan."
        : invalid.validationMessage;
      error.hidden = false;
      for (const output of form.querySelectorAll("[data-batch-result]")) output.textContent = "—";
      if (coffeePriceInvalid) {
        for (const output of section.querySelectorAll(".batch-order-table [data-batch-result^='single']")) {
          output.textContent = "—";
        }
      }
      for (const scenario of cases) delete scenario.dataset.cash;
      return;
    }
    const model = BusinessModel.calculateBreakfastBatch({
      ...Object.fromEntries(inputs.map((input) => [input.name, input.valueAsNumber])), ownerHourlyRate: 0, salesTaxRate: breakfastSalesTaxRate
    });
    for (const output of outputs) {
      const [scenario, key] = output.dataset.batchResult.split(".");
      const value = key ? model[scenario][key] : model[scenario];
      output.textContent = value === null ? "—" : key === "coffees" ? String(value) : dollars.format(value);
    }
    for (const scenario of cases) scenario.dataset.cash = model[scenario.dataset.batchCase].remaining < 0 ? "loss" : "gain";
    error.hidden = true;
  }

  form.addEventListener("input", (event) => {
    const saturdayField = saturdayHours.get(event.target);
    if (saturdayField && event.target.validity.valid) {
      saturdayField.value = event.target.value;
      weekly.dispatchEvent(new Event("input", { bubbles: true }));
    } else {
      render();
    }
  });
  weekly.addEventListener("input", () => {
    for (const [quickField, saturdayField] of saturdayHours) quickField.value = saturdayField.value;
    render();
  });
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
})();

(() => {
  function revealLinkedSection() {
    let fragment;
    try {
      fragment = decodeURIComponent(location.hash.slice(1));
    } catch {
      return;
    }
    const target = document.getElementById(fragment);
    let opened = false;
    for (let disclosure = target?.closest("details"); disclosure; disclosure = disclosure.parentElement.closest("details")) {
      if (disclosure.open) continue;
      disclosure.open = true;
      opened = true;
    }
    if (opened) requestAnimationFrame(() => target.scrollIntoView());
  }

  window.addEventListener("hashchange", revealLinkedSection);
  revealLinkedSection();
})();

(() => {
  const form = document.querySelector("#preorder-week-form");
  const inputs = [...form.querySelectorAll("input")];
  const shifts = form.querySelectorAll("[data-preorder-shift]");
  const outputs = form.querySelectorAll("[data-preorder-result]");
  const error = document.querySelector("#preorder-week-error");
  const summary = document.querySelector("#preorder-week-summary");
  const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
  const counts = new Set([
    "morningCoffees", "morningIncludedCoffees", "morningBrewed", "morningSandwiches", "morningTickets",
    "repeatOrders", "repeatUnfilled", "repeatSandwiches", "repeatOpenSlots", "repeatSinglesForTarget"
  ]);

  function render() {
    try {
      const invalid = inputs.find((input) => !input.validity.valid);
      if (invalid) {
        const group = invalid.closest("fieldset").querySelector("legend").textContent;
        const label = invalid.closest("label").textContent.trim();
        throw new RangeError(`${group}, ${label}. ${invalid.validationMessage}`);
      }
      const values = Object.fromEntries(inputs.filter((input) => !input.name.includes("-")).map((input) => [input.name, input.valueAsNumber]));
      for (const group of shifts) {
        const key = group.dataset.preorderShift;
        values[key] = Object.fromEntries([...group.querySelectorAll("input")].map((input) => [input.name.slice(key.length + 1), input.valueAsNumber]));
      }
      const model = BusinessModel.calculatePreorderWeek({ ...values, ownerHourlyRate: 0, salesTaxRate: breakfastSalesTaxRate });
      summary.textContent = `${dollars.format(model.morningRemaining)} per week for you`;
      for (const output of outputs) {
        const key = output.dataset.preorderResult;
        const value = model[key];
        if (key.startsWith("coffeeWeeks")) output.textContent = value === null ? "No coffee brewed" : `${value.toFixed(1)} weeks`;
        else if (key === "sandwichesNeededPerMorning") output.textContent = value === null ? "More than 48" : String(value);
        else if (key === "repeatSinglesForTarget" && value === null) output.textContent = "No margin on singles";
        else if (key === "weeklyHourly" && value === null) output.textContent = "No hours entered";
        else if (value === null) output.textContent = "More than 12 slots";
        else if (key.startsWith("afternoonMinimum") || counts.has(key)) output.textContent = String(value);
        else output.textContent = dollars.format(value);
      }
      error.hidden = true;
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
      summary.textContent = "Check the weekly inputs";
      for (const output of outputs) output.textContent = "—";
    }
  }

  const presets = {
    six: { weekdays: 5, sandwiches: 24, coffees: 10, kitchenHours: 1.25, ownerHours: 2.5 },
    three: { weekdays: 2, sandwiches: 48, coffees: 19, kitchenHours: 2.5, ownerHours: 4 }
  };
  for (const button of form.querySelectorAll("[data-preorder-preset]")) {
    button.addEventListener("click", () => {
      const { weekdays, ...salesAndHours } = presets[button.dataset.preorderPreset];
      const morning = { ...salesAndHours, bundles: 0, doubleBundleOrders: 0, extraBuns: 0, extraCoffees: 1 };
      const fields = { weekdays, morningCapacity: morning.sandwiches, coffeePrice: 1.99, cashTarget: 700 };
      for (const key of ["weekday", "saturday"]) {
        for (const [name, value] of Object.entries(morning)) fields[`${key}-${name}`] = value;
      }
      for (const [name, value] of Object.entries(fields)) form.elements.namedItem(name).value = value;
      form.dispatchEvent(new Event("input", { bubbles: true }));

      const timing = document.querySelector("#sandwich-timing-form");
      timing.elements.sandwiches.value = morning.sandwiches;
      timing.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }

  form.addEventListener("input", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
})();

(() => {
  const form = document.querySelector("#sandwich-timing-form");
  const financials = document.querySelector("#preorder-financials");
  const preorderForm = document.querySelector("#preorder-week-form");
  const error = document.querySelector("#sandwich-timing-error");
  const status = document.querySelector("#sandwich-timing-status");
  const cases = [...form.querySelectorAll("[data-timing-size]")].map((row) => ({
    size: Number(row.dataset.timingSize),
    roundTime: row.querySelector("input"),
    rounds: row.querySelector("[data-timing-rounds]"),
    elapsed: row.querySelector("[data-timing-elapsed]"),
    button: row.querySelector("button"),
    result: null
  }));

  function render() {
    const { sandwiches, setupMinutes } = form.elements;
    let invalid = !sandwiches.validity.valid || !setupMinutes.validity.valid;
    for (const row of cases) {
      row.result = sandwiches.validity.valid && setupMinutes.validity.valid && row.roundTime.validity.valid
        ? BusinessModel.calculateSandwichTiming({
          sandwiches: sandwiches.valueAsNumber,
          setupMinutes: setupMinutes.valueAsNumber,
          minutesPerRound: row.roundTime.valueAsNumber,
          sandwichesPerRound: row.size
        }) : null;
      row.button.disabled = row.result === null;
      if (row.result) {
        row.rounds.textContent = `${row.result.rounds} ${row.result.rounds === 1 ? "round" : "rounds"}`;
        row.elapsed.textContent = `${row.result.elapsedMinutes} min`;
        row.button.textContent = `Use ${row.result.bookedHours} hr`;
        row.button.setAttribute("aria-label", `${row.button.textContent} from the ${row.size}-sandwich round`);
      } else {
        invalid = true;
        row.rounds.textContent = "—";
        row.elapsed.textContent = "—";
        row.button.textContent = "Use time";
      }
    }
    status.hidden = true;
    error.hidden = !invalid;
    error.textContent = invalid ? "Use 1–48 sandwiches, 0–120 other minutes and 1–60 minutes for each round." : "";
  }

  for (const row of cases) {
    row.button.addEventListener("click", () => {
      if (!row.result) return;
      const hours = row.result.bookedHours;
      preorderForm.elements.namedItem("weekday-kitchenHours").value = hours;
      preorderForm.elements.namedItem("saturday-kitchenHours").value = hours;
      preorderForm.dispatchEvent(new Event("input", { bubbles: true }));
      financials.open = true;
      status.textContent = `Applied ${hours} hr of kitchen time to each morning using ${row.size} sandwiches per round.`;
      status.hidden = false;
    });
  }
  form.addEventListener("input", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
})();

(() => {
  const form = document.querySelector("#solar-day-form");
  const error = document.querySelector("#solar-day-error");
  const progress = document.querySelector("#solar-share");
  const outputs = form.querySelectorAll("[data-solar-result]");
  const inputs = [...form.querySelectorAll("input")];

  function render() {
    try {
      const invalid = inputs.find((input) => !input.validity.valid);
      if (invalid) {
        throw new RangeError(`${invalid.closest("label").textContent.trim()}. ${invalid.validationMessage}`);
      }
      const values = Object.fromEntries(inputs.map((input) => [
        input.name, input.type === "time" ? input.valueAsNumber / 60000 : input.valueAsNumber
      ]));
      const model = BusinessModel.calculateSolarDay({
        ...values,
        lightsRun16Hours: form.elements.lightSchedule.value === "16-hours",
        batteryHealth: Number(form.elements.batteryHealth.value)
      });
      for (const output of outputs) {
        const key = output.dataset.solarResult;
        const value = model[key];
        if (key.endsWith("Needed") && value > 100) output.textContent = "Beyond full charge";
        else if (key.endsWith("Kwh") || key === "solarUsed") output.textContent = value.toFixed(2);
        else output.textContent = `${Math.round(value)}%`;
      }
      progress.value = Math.round(model.totalShare);
      progress.hidden = false;
      error.hidden = true;
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
      progress.hidden = true;
      for (const output of outputs) output.textContent = "—";
    }
  }

  form.addEventListener("input", render);
  form.addEventListener("submit", (event) => event.preventDefault());
  render();
})();

(() => {
  const storageKey = "bucks-breakfast-planner-v2";
  const previousStorageKey = "bucks-breakfast-planner-v1";
  const status = document.querySelector("#planner-storage-status");
  const forms = [...document.querySelectorAll([
    "#preorder-week-form", "#breakfast-batch-form", "#sandwich-timing-form",
    "#food-startup-form", "#muffin-pilot-form", "#bagel-test-form"
  ].join(","))];
  const savedFields = new Map(forms.map((form) => [form, [...form.elements].filter((field) =>
    field.name && (form.id !== "breakfast-batch-form" || field.name === "coffeeShare"))]));
  let saved = {};

  function recalculate() {
    for (const form of forms) form.dispatchEvent(new Event("input", { bubbles: true }));
  }

  try {
    const current = localStorage.getItem(storageKey);
    const stored = JSON.parse(current ?? localStorage.getItem(previousStorageKey));
    if (stored && typeof stored === "object" && !Array.isArray(stored)) saved = stored;
    if (current === null && saved["preorder-week-form"]) {
      // The old goal was a target after deducting owner wages.
      delete saved["preorder-week-form"].cashTarget;
    }
  } catch {
    // The planner is usable even if the browser blocks storage.
  }
  for (const [form, fields] of savedFields) {
    for (const field of fields) {
      const value = saved[form.id]?.[field.name];
      if (typeof value !== "string") continue;
      const previous = field.value;
      field.value = value;
      if (!field.value || !field.validity.valid) field.value = previous;
    }
  }
  recalculate();

  for (const [form, fields] of savedFields) {
    form.addEventListener("input", () => {
      if (fields.some((field) => !field.validity.valid) || form.querySelector(".business-error:not([hidden])")) return;
      saved[form.id] = Object.fromEntries(fields.map((field) => [field.name, field.value]));
      try {
        localStorage.setItem(storageKey, JSON.stringify(saved));
        status.textContent = "Plan saved in this browser.";
      } catch {
        status.textContent = "This browser couldn’t save the plan.";
      }
    });
  }

  document.querySelector("#planner-reset").addEventListener("click", () => {
    for (const form of forms) form.reset();
    recalculate();
    saved = {};
    try {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(previousStorageKey);
    } catch {
      // The input fields have already been reset.
    }
    status.textContent = "Starting assumptions restored.";
  });
})();
