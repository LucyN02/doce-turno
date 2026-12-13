(function (global) {
  'use strict';

  const DoceTurno = (global.DoceTurno = global.DoceTurno || {});

  const MONTHS = [
    { name: 'Jan', full: 'Janeiro', days: 31 },
    { name: 'Fev', full: 'Fevereiro', days: 28 },
    { name: 'Mar', full: 'Março', days: 31 },
    { name: 'Abr', full: 'Abril', days: 30 },
    { name: 'Mai', full: 'Maio', days: 31 },
    { name: 'Jun', full: 'Junho', days: 30 },
    { name: 'Jul', full: 'Julho', days: 31 },
    { name: 'Ago', full: 'Agosto', days: 31 },
    { name: 'Set', full: 'Setembro', days: 30 },
    { name: 'Out', full: 'Outubro', days: 31 },
    { name: 'Nov', full: 'Novembro', days: 30 },
    { name: 'Dez', full: 'Dezembro', days: 31 }
  ];

  const WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const WEEKDAYS_FULL = [
    'Segunda-feira', 'Terça-feira', 'Quarta-feira',
    'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'
  ];

  // Datas festivas fixas ao longo do calendário anual (mês 1-12, dia)
  const HOLIDAYS = [
    { month: 1, day: 1, name: 'Ano Novo Doce', icon: '🎆', bonusMult: 1.25 },
    { month: 2, day: 15, name: 'Dia do Confeiteiro', icon: '👨‍🍳', bonusMult: 1.28 },
    { month: 4, day: 5, name: 'Domingo de Páscoa', icon: '🐣', bonusMult: 1.35 },
    { month: 5, day: 10, name: 'Dia das Mães', icon: '💐', bonusMult: 1.32 },
    { month: 6, day: 12, name: 'Dia dos Namorados', icon: '💘', bonusMult: 1.35 },
    { month: 10, day: 12, name: 'Dia das Crianças', icon: '🎈', bonusMult: 1.30 },
    { month: 12, day: 25, name: 'Natal Artesanal', icon: '🎄', bonusMult: 1.42 }
  ];

  const WEATHERS = [
    { id: 'sunny', label: '☀️ Ensolarado', flowMod: 1.05, coffeeBoost: 1.0 },
    { id: 'mild', label: '🌤️ Ameno', flowMod: 1.0, coffeeBoost: 1.05 },
    { id: 'cloudy', label: '☁️ Nublado', flowMod: 0.96, coffeeBoost: 1.15 },
    { id: 'rainy', label: '🌧️ Chuvoso', flowMod: 0.9, coffeeBoost: 1.3 }
  ];

  class CalendarSystem {
    constructor(totalDay) {
      this.totalDay = totalDay || 1; // 1-indexed (1..365+)
    }

    getDayInfo(dayNumber) {
      const absDay = dayNumber != null ? dayNumber : this.totalDay;
      const year = Math.floor((absDay - 1) / 365) + 1;
      const dayOfYear = ((absDay - 1) % 365) + 1;

      let rem = dayOfYear;
      let monthIdx = 0;
      while (monthIdx < 11 && rem > MONTHS[monthIdx].days) {
        rem -= MONTHS[monthIdx].days;
        monthIdx++;
      }
      const dayOfMonth = rem;
      const month = MONTHS[monthIdx];
      const weekdayIdx = (absDay - 1) % 7; // 0=Seg .. 6=Dom
      const isWeekend = weekdayIdx >= 4; // Sex(4), Sáb(5), Dom(6)

      const holiday = HOLIDAYS.find(
        (h) => h.month === monthIdx + 1 && h.day === dayOfMonth
      ) || null;

      // Clima determinístico por dia para consistência na previsão
      const weatherIdx = ((absDay * 7 + monthIdx * 3) % WEATHERS.length);
      const weather = WEATHERS[weatherIdx];

      let flowMultiplier = 1.0;
      let complexDemandWeight = 1.0;
      let priceBonus = 1.0;
      let eventType = 'normal';
      let eventLabel = 'Dia Útil';

      if (holiday) {
        flowMultiplier = 1.8; // +80% fluxo
        complexDemandWeight = 1.75;
        priceBonus = holiday.bonusMult;
        eventType = 'holiday';
        eventLabel = `${holiday.icon} ${holiday.name}`;
      } else if (isWeekend) {
        flowMultiplier = 1.4; // +40% fluxo
        complexDemandWeight = 1.45;
        priceBonus = 1.1;
        eventType = 'weekend';
        eventLabel = '🎉 Fim de Semana (+40%)';
      }

      flowMultiplier *= weather.flowMod;

      return {
        totalDay: absDay,
        year,
        dayOfYear,
        monthNumber: monthIdx + 1,
        monthName: month.name,
        monthFull: month.full,
        dayOfMonth,
        weekdayIdx,
        weekdayShort: WEEKDAYS[weekdayIdx],
        weekdayFull: WEEKDAYS_FULL[weekdayIdx],
        isWeekend,
        holiday,
        weather,
        flowMultiplier,
        complexDemandWeight,
        priceBonus,
        eventType,
        eventLabel,
        formattedDate: `Dia ${absDay} • ${dayOfMonth} ${month.name}`
      };
    }

    getUpcomingWeek() {
      const list = [];
      for (let i = 0; i < 7; i++) {
        list.push(this.getDayInfo(this.totalDay + i));
      }
      return list;
    }

    getUpcomingHolidays(count) {
      const results = [];
      const maxSearch = 365;
      for (let offset = 0; offset < maxSearch && results.length < (count || 4); offset++) {
        const info = this.getDayInfo(this.totalDay + offset);
        if (info.holiday) {
          results.push({
            daysUntil: offset,
            info
          });
        }
      }
      return results;
    }

    advanceDay() {
      this.totalDay += 1;
      return this.getDayInfo();
    }
  }

  DoceTurno.CalendarSystem = CalendarSystem;
})(window);
