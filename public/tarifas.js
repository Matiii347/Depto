// Seasonal rates per property. Shared by the server (require) and the browser (window.TARIFAS).
// Dates are 'MM-DD' (inclusive). A period can wrap the year end (e.g. 12-24 -> 01-06).
// Any night not inside a period is low season (precio + minimo de noches).
(function (root) {
  const TARIFAS = {
    1: { // Condomínio Costa do Sol
      limpieza: 300,
      minNoches: 10, // all year
      baja: { label: 'Temporada Baja (Abril a Octubre)', precio: 130 },
      periodos: [
        { label: 'Noviembre', desde: '11-01', hasta: '11-30', precio: 400 },
        { label: 'Diciembre (hasta 23/12)', desde: '12-01', hasta: '12-23', precio: 450 },
        { label: 'Año Nuevo / Fiestas (24/12 al 03/01)', desde: '12-24', hasta: '01-03', precio: 850, destacado: true },
        { label: 'Resto Enero (04/01 al 31/01)', desde: '01-04', hasta: '01-31', precio: 700 },
        { label: 'Febrero', desde: '02-01', hasta: '02-29', precio: 600 },
        { label: 'Marzo', desde: '03-01', hasta: '03-31', precio: 500 }
      ]
    },
    2: { // Residencial Villa Gentil
      limpieza: 300,
      minNoches: 10, // all year
      baja: { label: 'Temporada Baja (Abril a Octubre)', precio: 130 },
      periodos: [
        { label: 'Noviembre', desde: '11-01', hasta: '11-30', precio: 450 },
        { label: 'Diciembre (hasta 23/12)', desde: '12-01', hasta: '12-23', precio: 650 },
        { label: 'Año Nuevo / Fiestas (24/12 al 06/01)', desde: '12-24', hasta: '01-06', precio: 1100, destacado: true },
        { label: 'Resto Enero (07/01 al 31/01)', desde: '01-07', hasta: '01-31', precio: 950 },
        { label: 'Febrero', desde: '02-01', hasta: '02-29', precio: 850 },
        { label: 'Marzo', desde: '03-01', hasta: '03-31', precio: 700 }
      ]
    }
  };

  const pad = n => String(n).padStart(2, '0');

  function getTarifa(propiedadId) {
    return TARIFAS[propiedadId] || TARIFAS[1];
  }

  // Returns { precio, baja } for a given night.
  function getRateForNight(propiedadId, date) {
    const t = getTarifa(propiedadId);
    const key = `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    const p = t.periodos.find(({ desde, hasta }) =>
      desde <= hasta ? key >= desde && key <= hasta : key >= desde || key <= hasta);
    return p ? { precio: p.precio, baja: false } : { precio: t.baja.precio, baja: true };
  }

  function calculateStayQuote(propiedadId, startDate, endDate) {
    const t = getTarifa(propiedadId);
    let subtotal = 0, nights = 0, touchesLowSeason = false, minNights = 0;
    const current = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
    while (current < end) {
      const r = getRateForNight(propiedadId, current);
      if (r.baja) touchesLowSeason = true;
      minNights = t.minNoches || 0;
      subtotal += r.precio;
      nights++;
      current.setDate(current.getDate() + 1);
    }
    const cleaningFee = t.limpieza;
    return {
      nights,
      subtotal,
      cleaningFee,
      tasaLimpieza: cleaningFee,
      total: subtotal + cleaningFee,
      touchesLowSeason,
      minNights,
      belowMinNights: nights < minNights,
      averageRate: nights > 0 ? Math.round(subtotal / nights) : t.baja.precio
    };
  }

  const api = { TARIFAS, getTarifa, getRateForNight, calculateStayQuote };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Tarifas = api;
})(typeof window !== 'undefined' ? window : globalThis);
