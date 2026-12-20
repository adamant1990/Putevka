export const truncateTo2 = value => {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  const adjustment = Math.sign(number || 1) * Number.EPSILON * Math.max(1, Math.abs(number));
  return Math.trunc((number + adjustment) * 100) / 100;
};

export const parseNumber = value => {
  const text = String(value ?? '').trim().replace(',', '.');
  if (!text || !/^\d+(?:\.\d+)?$/.test(text)) return 0;
  return Number(text);
};

export const isValidNumberList = value => {
  const text = String(value ?? '').trim();
  if (!text) return true;
  return text.split(/\s+/).every(item => /^\d+(?:[.,]\d+)?$/.test(item));
};

export const sumValues = value => String(value ?? '')
  .replace(/,/g, '.')
  .split(/\s+/)
  .map(item => parseNumber(item))
  .reduce((sum, item) => sum + item, 0);

export const numberValue = value => sumValues(value);

export const getTripKm = trip => numberValue(trip?.cityKm) + numberValue(trip?.highwayKm);

export const calculateTotals = (shift, vehicle) => {
  const trips = Array.isArray(shift?.trips) ? shift.trips : [];
  const refuels = Array.isArray(shift?.refuels) ? shift.refuels : [];
  const cityNorm = truncateTo2(numberValue(vehicle?.city));
  const highwayNorm = truncateTo2(numberValue(vehicle?.highway));
  const city = trips.reduce((sum, trip) => sum + numberValue(trip.cityKm), 0);
  const highway = trips.reduce((sum, trip) => sum + numberValue(trip.highwayKm), 0);
  const totalKm = city + highway;
  const cityFuel = truncateTo2(city * cityNorm / 100);
  const highwayFuel = truncateTo2(highway * highwayNorm / 100);
  const totalFuel = truncateTo2(cityFuel + highwayFuel);
  const totalRefuel = truncateTo2(refuels.reduce((sum, item) => sum + numberValue(item.liters), 0));
  const startFuel = truncateTo2(numberValue(shift?.startFuel));
  const estimatedEndFuel = truncateTo2(startFuel + totalRefuel - totalFuel);
  const remainingFuel = truncateTo2(Math.max(0, estimatedEndFuel));
  const remainingCityKm = truncateTo2(cityNorm > 0 ? remainingFuel * 100 / cityNorm : 0);
  const startOdometer = numberValue(shift?.odometer);
  const endOdometer = startOdometer > 0 ? startOdometer + totalKm : 0;

  return {
    cityNorm,
    highwayNorm,
    city,
    highway,
    totalKm,
    cityFuel,
    highwayFuel,
    totalFuel,
    totalRefuel,
    startFuel,
    estimatedEndFuel,
    remainingFuel,
    remainingCityKm,
    startOdometer,
    endOdometer
  };
};

export const calculateEndOdometer = shift => {
  const start = numberValue(shift?.odometer);
  const totalKm = Array.isArray(shift?.trips)
    ? shift.trips.reduce((sum, trip) => sum + getTripKm(trip), 0)
    : 0;
  return start > 0 ? start + totalKm : 0;
};
