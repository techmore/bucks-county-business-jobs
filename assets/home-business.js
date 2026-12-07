(() => {
  const form = document.querySelector("#business-model-form");
  const results = document.querySelector(".business-results");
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
    const inputs = [...form.querySelectorAll("input")];
    try {
      const invalid = inputs.find((input) => !input.validity.valid);
      if (invalid) {
        throw new RangeError(`${invalid.closest("label").textContent.trim()}. ${invalid.validationMessage}`);
      }
      const model = calculate(
        Object.fromEntries(inputs.map((input) => [input.name, input.valueAsNumber]))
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

(() => {
  const form = document.querySelector("#preorder-week-form");
  const inputs = [...form.querySelectorAll("input")];
  const shifts = form.querySelectorAll("[data-preorder-shift]");
  const outputs = form.querySelectorAll("[data-preorder-result]");
  const error = document.querySelector("#preorder-week-error");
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
      const model = BusinessModel.calculatePreorderWeek(values);
      for (const output of outputs) {
        const key = output.dataset.preorderResult;
        const value = model[key];
        if (key.startsWith("coffeeWeeks")) output.textContent = value === null ? "No coffee brewed" : `${value.toFixed(1)} weeks`;
        else if (key === "sandwichPriceForTarget" && value === null) output.textContent = "No single-sandwich sales";
        else if (key === "repeatSinglesForTarget" && value === null) output.textContent = "No margin on singles";
        else if (value === null) output.textContent = "More than 12 slots";
        else if (key.startsWith("afternoonMinimum") || counts.has(key)) output.textContent = String(value);
        else output.textContent = dollars.format(value);
      }
      error.hidden = true;
    } catch (problem) {
      error.textContent = problem.message;
      error.hidden = false;
      for (const output of outputs) output.textContent = "—";
    }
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
