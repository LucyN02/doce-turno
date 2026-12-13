(function (global) {
  'use strict';

  const DoceTurno = (global.DoceTurno = global.DoceTurno || {});

  let nextEntityId = 1;

  function syncEntityIdCounter(existingId) {
    if (typeof existingId !== 'string') return;
    const match = existingId.match(/(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num >= nextEntityId) nextEntityId = num + 1;
    }
  }

  /* =========================================================
     STAFF ENTITY (FSM AI + HYBRID MANUAL POSSESSION)
  ========================================================= */
  class StaffEntity {
    constructor(data) {
      if (data.id) {
        this.id = data.id;
        syncEntityIdCounter(data.id);
      } else {
        this.id = 'staff_' + Date.now().toString(36) + '_' + nextEntityId++;
      }
      this.name = data.name;
      this.role = data.role || 'allrounder'; // allrounder | waiter | baker | cashier | stocker
      this.salary = data.salary || 45;

      // Escala de trabalho (8h trabalhadas + 1h almoço), Folga Semanal e Férias
      const shifts = DoceTurno.CONSTANTS.SHIFTS;
      this.shiftId = data.shiftId && shifts[data.shiftId] ? data.shiftId : 'morning';
      const shiftCfg = shifts[this.shiftId];
      this.lunchHour =
        data.lunchHour != null && shiftCfg.lunchOptions.includes(data.lunchHour)
          ? data.lunchHour
          : shiftCfg.defaultLunch;
      this.dayOffWeekday = data.dayOffWeekday != null ? data.dayOffWeekday : 2; // 0=Seg .. 6=Dom (padrão Qua)
      this.daysWorkedSinceVacation = data.daysWorkedSinceVacation || 0;
      this.vacationDaysLeft = data.vacationDaysLeft || 0;
      this.schedulePhase = 'working'; // before_shift | working | lunch | leaving_shift | after_shift | day_off | vacation

      // Base attributes (1..10)
      this.baseSpeed = data.baseSpeed || 5;
      this.basePrecision = data.basePrecision || 5;
      this.baseStamina = data.baseStamina || 5;

      // Progression & Regression
      this.level = data.level || 1;
      this.xp = data.xp || 0;
      this.skillPoints = data.skillPoints != null ? data.skillPoints : 1;
      this.unlockedSkills = Array.isArray(data.unlockedSkills) ? [...data.unlockedSkills] : [];
      this.idleDays = data.idleDays || 0;

      // Appearance
      this.hairColor = data.hairColor || DoceTurno.CONSTANTS.HAIR_COLORS[0];
      this.skinColor = data.skinColor || DoceTurno.CONSTANTS.SKIN_COLORS[0];

      // Runtime state
      const mods = DoceTurno.SkillTreeSystem.computeModifiers(this);
      this.maxEnergy = 100 + mods.maxEnergyBonus;
      this.energy = data.energy != null ? data.energy : this.maxEnergy;

      this.x = data.x || 480;
      this.y = data.y || 260;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.walkPhase = 0;

      this.carrying = []; // array of items: { kind: 'dish'|'partial'|'crate', recipeId?, stepIdx?, orderId?, ingredient?, tipBonus? }
      this.state = 'idle'; // idle | moving | working | resting | market
      this.aiTask = null;
      this.marketRun = null; // { phase: 'going'|'shopping'|'returning', timer, totalTime, items: [{ ingredient, qty }] }
      this.isOffSite = false;
      this.aiThinkCooldown = 0;
      this.workTarget = null;
      this.actionTimer = 0;
      this.statusText = 'Pronto';
      this.alertText = '';
      this.alertTimer = 0;

      // Daily tracking for XP / Regression
      this.tasksCompletedToday = 0;
      this.errorsToday = 0;
      this.consecutiveErrors = 0;
      this.exhaustedTimeToday = 0;
      this.xpDeltaToday = 0;
    }

    resetForNewShift(index, dayInfo) {
      const mods = DoceTurno.SkillTreeSystem.computeModifiers(this);
      this.maxEnergy = 100 + mods.maxEnergyBonus;
      this.energy = this.maxEnergy;
      this.carrying = [];
      this.state = 'idle';
      this.aiTask = null;
      this.marketRun = null;
      this.isOffSite = false;
      this.workTarget = null;
      this.aiThinkCooldown = 0.25 * index;
      this.tasksCompletedToday = 0;
      this.errorsToday = 0;
      this.consecutiveErrors = 0;
      this.exhaustedTimeToday = 0;
      this.xpDeltaToday = 0;
      this.statusText = 'Pronto';
      this.alertText = '';
      this.alertTimer = 0;
      this.announcedShiftStart = false;
      this.announcedLunch = false;
      this.announcedShiftEnd = false;

      if (this.vacationDaysLeft > 0) {
        this.isOffSite = true;
        this.schedulePhase = 'vacation';
        this.statusText = `🌴 De Férias (${this.vacationDaysLeft}d)`;
        return;
      }

      if (dayInfo && dayInfo.weekdayIdx === this.dayOffWeekday) {
        this.isOffSite = true;
        this.schedulePhase = 'day_off';
        this.statusText = '🏖️ Folga semanal';
        return;
      }

      const shiftCfg = this.getShiftConfig();
      if (shiftCfg.startHour > DoceTurno.CONSTANTS.SHIFT_START_HOUR) {
        this.isOffSite = true;
        this.schedulePhase = 'before_shift';
        this.x = 180;
        this.y = 990;
        this.statusText = `Entra às ${String(shiftCfg.startHour).padStart(2, '0')}:00`;
        return;
      }

      this.isOffSite = false;
      this.schedulePhase = 'working';
      this.announcedShiftStart = true;

      // Posição inicial por setor no estabelecimento amplo (1920x1120)
      const spawns = {
        waiter: { x: 430, y: 380 },
        baker: { x: 1195, y: 415 },
        cashier: { x: 1326, y: 800 },
        stocker: { x: 1665, y: 460 },
        allrounder: { x: 760, y: 360 }
      };
      const sp = spawns[this.role] || spawns.allrounder;
      this.x = sp.x + (index % 3) * 42 - 42;
      this.y = sp.y + Math.floor(index / 3) * 44;
    }

    getShiftConfig() {
      return DoceTurno.CONSTANTS.SHIFTS[this.shiftId] || DoceTurno.CONSTANTS.SHIFTS.morning;
    }

    setShift(shiftId) {
      const cfg = DoceTurno.CONSTANTS.SHIFTS[shiftId];
      if (!cfg) return;
      this.shiftId = shiftId;
      if (!cfg.lunchOptions.includes(this.lunchHour)) {
        this.lunchHour = cfg.defaultLunch;
      }
    }

    isOffToday(dayInfo) {
      if (this.vacationDaysLeft > 0) return 'vacation';
      if (dayInfo && dayInfo.weekdayIdx === this.dayOffWeekday) return 'day_off';
      return null;
    }

    canTakeVacation() {
      return this.vacationDaysLeft === 0 && this.daysWorkedSinceVacation >= 30;
    }

    isOverdueVacation() {
      return this.vacationDaysLeft === 0 && this.daysWorkedSinceVacation >= 45;
    }

    isAvailableForControl() {
      return !this.marketRun && this.schedulePhase === 'working' && !this.isOffSite;
    }

    getModifiers() {
      return DoceTurno.SkillTreeSystem.computeModifiers(this);
    }

    getCarryCapacity() {
      return this.getModifiers().carryCapacity;
    }

    getEffectiveSalary() {
      const levelMult = 1 + (this.level - 1) * 0.08;
      const skillPremium = this.unlockedSkills.length * 3;
      return Math.round(this.salary * levelMult + skillPremium);
    }

    getPerformanceBonus() {
      if (this.tasksCompletedToday < 6 || this.errorsToday >= 2) return 0;
      let bonus = Math.round((this.tasksCompletedToday - 5) * 1.5);
      if (this.errorsToday === 0 && this.tasksCompletedToday >= 7) {
        bonus += 4;
      }
      return Math.min(18, bonus);
    }

    getMoveSpeed(isPossessed) {
      const mods = this.getModifiers();
      // Velocidade natural e imersiva (teto realista mesmo com habilidades maximizadas)
      let speed = (112 + this.baseSpeed * 5) * mods.moveSpeedMult;
      if (this.energy < 20) speed *= 0.76;
      else if (this.energy < 45) speed *= 0.90;
      if (isPossessed) speed *= 1.07;
      return Math.min(205, speed);
    }

    getWorkSpeed(isPossessed, taskZone) {
      const mods = this.getModifiers();
      let mult = (0.72 + this.baseSpeed * 0.038) * mods.workSpeedMult;
      if (this.energy < 20) mult *= 0.68;
      else if (this.energy < 45) mult *= 0.86;
      if (this.isOverdueVacation()) mult *= 0.85; // Fadiga por férias vencidas (> 45 dias trabalhados)
      if (isPossessed) mult *= 1.10;

      // Especialização de contrato: especialista brilha no seu setor, mas perde eficiência fora dele
      if (this.role === 'allrounder') {
        mult *= 0.85;
      } else if (taskZone) {
        if (this.matchesZone(taskZone)) {
          mult *= 1.10;
        } else {
          mult *= Math.min(0.92, 0.55 + mods.offRoleBonus);
        }
      }
      return Math.min(1.65, mult);
    }

    matchesZone(zone) {
      if (this.role === 'allrounder') return true;
      if (this.role === 'waiter' && zone === 'hall') return true;
      if (this.role === 'baker' && zone === 'kitchen') return true;
      if (this.role === 'cashier' && zone === 'cashier') return true;
      if (this.role === 'stocker' && zone === 'stock') return true;
      return false;
    }

    getErrorChance(taskZone) {
      const mods = this.getModifiers();
      let base = Math.max(0.02, 0.14 - this.basePrecision * 0.011);
      if (this.energy < 20) base += 0.10;
      if (this.role !== 'allrounder' && taskZone && !this.matchesZone(taskZone)) {
        base += 0.08; // Mais propenso a errar fora da função contratada
      }
      const finalChance = base * Math.max(0, 1 - mods.errorReduction);
      return DoceTurno.clamp(finalChance, 0, 0.42);
    }

    sendToMarket(items, game) {
      const baseTime = DoceTurno.CONSTANTS.MARKET_BASE_DURATION_SEC;
      const roleFactor = this.role === 'stocker' ? 0.6 : 1.0;
      const totalTime = Math.max(5, Math.round(baseTime * roleFactor));
      this.aiTask = null;
      this.carrying = [];
      this.marketRun = {
        phase: 'going',
        timer: totalTime,
        totalTime,
        items
      };
      this.state = 'market';
      this.statusText = 'Indo ao Mercado';
      if (game.possessedStaffId === this.id) {
        game.possessedStaffId = null;
      }
    }

    drainEnergy(dt, isHoliday) {
      const mods = this.getModifiers();
      let rate = 1.65 - this.baseStamina * 0.08;
      if (isHoliday) {
        rate *= 1.45 * (1 - mods.stressReduction);
      }
      rate = Math.max(0.45, rate);
      this.energy = Math.max(0, this.energy - rate * dt);
      if (this.energy < 15) {
        this.exhaustedTimeToday += dt;
      }
    }

    recoverEnergy(dt) {
      this.energy = Math.min(this.maxEnergy, this.energy + 18 * dt);
    }

    showAlert(text) {
      this.alertText = text;
      this.alertTimer = 2.0;
    }

    recordSuccess(game, xpGain) {
      this.tasksCompletedToday += 1;
      this.consecutiveErrors = 0;
      const res = DoceTurno.SkillTreeSystem.grantXp(this, xpGain);
      this.xpDeltaToday += xpGain;
      if (res.leveledUp) {
        game.sound.playLevelUp();
        game.spawnParticles(this.x, this.y - 20, '#f4c152', 14, 'star');
        game.spawnFloatingText(this.x, this.y - 42, `⭐ ${this.name} Nível ${this.level}!`, '#f4c152');
        game.ui.toast(`🎉 ${this.name} subiu para o Nível ${this.level} (+1 Ponto de Habilidade e reajuste salarial)!`, 'success');
      }
    }

    recordError(game, label) {
      this.errorsToday += 1;
      this.consecutiveErrors += 1;
      game.sound.playError();
      this.showAlert(label || 'Erro!');
      game.spawnFloatingText(this.x, this.y - 38, `❌ ${label || 'Queimou!'}`, '#e45757');

      // Regressão imediata por erros seguidos
      if (this.consecutiveErrors >= 3) {
        const reg = DoceTurno.SkillTreeSystem.applyRegression(this, 18, 'Erros seguidos');
        this.xpDeltaToday -= 18;
        this.consecutiveErrors = 0;
        game.ui.toast(`⚠️ ${this.name} perdeu XP por erros seguidos!`, 'danger');
        if (reg.regressedLevel) {
          game.ui.toast(`📉 ${this.name} regrediu para o Nível ${this.level}!`, 'danger');
        }
      }
    }

    update(dt, game, isPossessed) {
      if (this.alertTimer > 0) {
        this.alertTimer = Math.max(0, this.alertTimer - dt);
        if (this.alertTimer === 0) this.alertText = '';
      }

      if (this.schedulePhase === 'day_off' || this.schedulePhase === 'vacation') {
        this.isOffSite = true;
        this.vx = 0;
        this.vy = 0;
        return;
      }

      if (this.marketRun) {
        this.updateMarketRun(dt, game);
        if (Math.hypot(this.vx, this.vy) > 5) {
          this.walkPhase += dt * 9;
          if (Math.abs(this.vx) > 2) this.facing = this.vx >= 0 ? 1 : -1;
        }
        return;
      }

      // Controle da jornada de 8h + 1h de almoço
      const hour = game.getCurrentGameHour();
      const shift = this.getShiftConfig();

      if (hour < shift.startHour) {
        this.isOffSite = true;
        this.schedulePhase = 'before_shift';
        this.vx = 0;
        this.vy = 0;
        this.statusText = `Entra às ${String(shift.startHour).padStart(2, '0')}:00`;
        if (game.possessedStaffId === this.id) game.possessedStaffId = null;
        return;
      }

      // Acabou de entrar no expediente!
      if (this.schedulePhase === 'before_shift') {
        this.isOffSite = false;
        this.schedulePhase = 'working';
        this.x = game.map.entrance.x;
        this.y = 955;
        if (!this.announcedShiftStart) {
          this.announcedShiftStart = true;
          game.sound.playBell();
          game.spawnFloatingText(this.x, this.y - 36, `👋 ${this.name} chegou!`, '#5ec28c');
          game.ui.toast(`👋 ${this.name} iniciou o turno (${shift.short}).`, 'info');
        }
      }

      // Encerrou as 8h de trabalho (chegou no horário de saída)
      if (hour >= shift.endHour) {
        if (game.possessedStaffId === this.id) game.possessedStaffId = null;
        this.aiTask = null;
        if (this.schedulePhase !== 'after_shift') {
          this.schedulePhase = 'leaving_shift';
          this.statusText = 'Encerrando turno (8h)';
          if (!this.announcedShiftEnd) {
            this.announcedShiftEnd = true;
            game.ui.toast(`🕗 ${this.name} completou 8h de trabalho e encerrou o turno.`, 'info');
          }
          if (this.moveToward(game.map.exit.x, game.map.exit.y, dt, game)) {
            this.schedulePhase = 'after_shift';
            this.isOffSite = true;
            this.vx = 0;
            this.vy = 0;
            this.statusText = 'Turno encerrado (8h)';
          }
          if (Math.hypot(this.vx, this.vy) > 5) {
            this.walkPhase += dt * 9;
            if (Math.abs(this.vx) > 2) this.facing = this.vx >= 0 ? 1 : -1;
          }
        }
        return;
      }

      // Horário de Almoço (1h de pausa obrigatória)
      if (hour >= this.lunchHour && hour < this.lunchHour + 1) {
        if (game.possessedStaffId === this.id) {
          game.possessedStaffId = null;
          game.ui.updateTopHud();
        }
        this.aiTask = null;
        this.schedulePhase = 'lunch';
        if (!this.announcedLunch) {
          this.announcedLunch = true;
          game.ui.toast(`🍽️ ${this.name} saiu para o almoço (${this.lunchHour}h–${this.lunchHour + 1}h).`, 'info');
        }
        const br = game.map.getStation('break_area');
        if (this.moveToward(br.interactPos.x, br.interactPos.y, dt, game)) {
          this.state = 'resting';
          this.vx = 0;
          this.vy = 0;
          this.recoverEnergy(dt * 1.45);
        }
        this.statusText = `🍽️ Almoço (${this.lunchHour}h–${this.lunchHour + 1}h)`;
        if (Math.hypot(this.vx, this.vy) > 5) {
          this.walkPhase += dt * 9;
          if (Math.abs(this.vx) > 2) this.facing = this.vx >= 0 ? 1 : -1;
        }
        return;
      } else if (this.schedulePhase === 'lunch') {
        this.schedulePhase = 'working';
        this.state = 'idle';
        this.statusText = 'Voltou do almoço';
        game.spawnFloatingText(this.x, this.y - 34, '💪 Voltou do almoço!', '#5ec28c');
      }

      if (isPossessed) {
        this.updateManual(dt, game);
      } else {
        this.updateAI(dt, game);
      }

      if (Math.hypot(this.vx, this.vy) > 5) {
        this.walkPhase += dt * 9;
        if (Math.abs(this.vx) > 2) this.facing = this.vx >= 0 ? 1 : -1;
      }
    }

    updateMarketRun(dt, game) {
      const mr = this.marketRun;
      if (mr.phase === 'going') {
        this.statusText = 'Indo ao Mercado';
        if (this.moveToward(game.map.exit.x, game.map.exit.y, dt, game)) {
          mr.phase = 'shopping';
          this.isOffSite = true;
          this.vx = 0;
          this.vy = 0;
        }
        return;
      }

      if (mr.phase === 'shopping') {
        mr.timer -= dt;
        this.statusText = `🛒 Mercado (${Math.ceil(Math.max(0, mr.timer))}s)`;
        if (mr.timer <= 0) {
          mr.phase = 'returning';
          this.isOffSite = false;
          this.x = game.map.exit.x;
          this.y = game.map.exit.y;
          this.statusText = 'Voltando c/ compras';
        }
        return;
      }

      if (mr.phase === 'returning') {
        const depot = game.map.getStation('depot');
        this.statusText = 'Guardando compras';
        if (this.moveToward(depot.interactPos.x, depot.interactPos.y, dt, game)) {
          let totalUnits = 0;
          mr.items.forEach((entry) => {
            totalUnits += entry.qty;
            // Se a bancada da cozinha estiver zerada/baixa, coloca até 3 direto lá!
            const maxB = DoceTurno.CONSTANTS.INGREDIENTS[entry.ingredient].benchMax;
            const benchCur = game.kitchenBench[entry.ingredient] || 0;
            const directToBench = benchCur <= 1 ? Math.min(3, entry.qty, maxB - benchCur) : 0;
            game.kitchenBench[entry.ingredient] = benchCur + directToBench;
            game.depotStock[entry.ingredient] = (game.depotStock[entry.ingredient] || 0) + (entry.qty - directToBench);
          });
          game.sound.playSuccess();
          game.spawnParticles(depot.x, depot.y - 16, '#65b5e8', 10, 'star');
          game.spawnFloatingText(depot.x, depot.y - 30, `🛒 +${totalUnits} insumos!`, '#65b5e8');
          game.ui.toast(`🛒 ${this.name} voltou do mercado com ${totalUnits} insumos!`, 'success');
          this.recordSuccess(game, 10);
          this.marketRun = null;
          this.state = 'idle';
          this.statusText = 'Pronto';
        }
      }
    }

    updateManual(dt, game) {
      const input = game.input;
      let dx = 0;
      let dy = 0;
      if (input.left) dx -= 1;
      if (input.right) dx += 1;
      if (input.up) dy -= 1;
      if (input.down) dy += 1;

      const speed = this.getMoveSpeed(true);
      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
        this.vx = dx * speed;
        this.vy = dy * speed;
        const next = game.map.clampPosition(this.x + this.vx * dt, this.y + this.vy * dt, 18);
        this.x = next.x;
        this.y = next.y;
        this.state = 'moving';
        this.statusText = 'Controle Manual';
        this.drainEnergy(dt * 0.7, !!game.dayInfo.holiday);
      } else {
        this.vx = 0;
        this.vy = 0;
        // Se estiver próximo da área de descanso, recupera energia
        const breakSt = game.map.getStation('break_area');
        if (breakSt && DoceTurno.dist(this.x, this.y, breakSt.x, breakSt.y) < 88) {
          this.recoverEnergy(dt);
          this.state = 'resting';
          this.statusText = 'Descansando';
        } else {
          this.state = 'idle';
          this.statusText = 'Controle Manual';
        }
      }

      // Se estiver ao lado de uma estação ativa, trabalha continuamente (anotando pedido, cozinhando, caixa ou limpando)
      const near = game.map.findNearestStation(this.x, this.y, 108);
      if (near) {
        if (near.activeJob && near.activeJob.progress < 1) {
          const boost = this.getWorkSpeed(true, 'kitchen');
          near.activeJob.progress = Math.min(1, near.activeJob.progress + (dt * boost) / near.activeJob.duration);
          near.activeJob.attended = true;
          this.state = 'working';
          const offTag = this.role !== 'allrounder' && !this.matchesZone('kitchen') ? ' (fora do setor)' : '';
          this.statusText = `Preparando${offTag}`;
          this.drainEnergy(dt * 0.8, !!game.dayInfo.holiday);
        } else if (near.type === 'cashier' && game.cashierQueue.length > 0) {
          this.processCashierWork(dt, game, near, true);
        } else if ((near.type === 'table' || near.type === 'counter_seat') && near.dirty) {
          this.processCleanTable(dt, game, near, true);
        } else if ((near.type === 'table' || near.type === 'counter_seat') && near.occupantId) {
          const cust = game.customers.find((c) => c.id === near.occupantId && c.state === 'waiting_order');
          if (cust) {
            this.processTakeOrder(dt, game, cust, true);
          }
        }
      }
    }

    triggerManualInteract(game) {
      const near = game.map.findNearestStation(this.x, this.y, 118);
      if (!near) {
        this.showAlert('Aproxime-se de uma estação');
        return;
      }

      // 1) QTE Turbo se estação está trabalhando
      if (near.activeJob && near.activeJob.progress < 1) {
        const job = near.activeJob;
        if (!job.qteUsed && job.progress >= job.qteStart && job.progress <= job.qteEnd) {
          job.qteUsed = true;
          job.progress = Math.min(1, job.progress + 0.42);
          job.noErrorGuaranteed = true;
          game.sound.playQteBoost();
          game.spawnParticles(near.x, near.y - 24, '#f4c152', 10, 'star');
          game.spawnFloatingText(near.x, near.y - 36, '⚡ TURBO! +42%', '#f4c152');
          this.recordSuccess(game, 6);
          return;
        }
        // Pequeno impulso manual mesmo fora da janela QTE
        job.progress = Math.min(1, job.progress + 0.08);
        game.sound.playClick();
        return;
      }

      // 2) Recolher item pronto de uma estação de produção
      if (near.activeJob && near.activeJob.progress >= 1) {
        if (this.carrying.length >= this.getCarryCapacity()) {
          this.showAlert('Mãos cheias!');
          return;
        }
        this.collectFromProductionStation(game, near);
        return;
      }

      // 3) Mesa ou Balcão (Anotar pedido, Entregar doce, ou Limpar)
      if (near.type === 'table' || near.type === 'counter_seat') {
        if (near.dirty) {
          near.cleanProgress = Math.min(1, near.cleanProgress + 0.55);
          game.sound.playClick();
          if (near.cleanProgress >= 1) {
            this.finishCleanTable(game, near);
          }
          return;
        }
        if (near.occupantId) {
          const cust = game.customers.find((c) => c.id === near.occupantId);
          if (cust && cust.state === 'waiting_order') {
            cust.orderProgress = Math.min(1, (cust.orderProgress || 0) + 0.45);
            game.sound.playClick();
            if (cust.orderProgress >= 1) {
              this.takeCustomerOrder(game, cust);
            }
            return;
          }
          if (cust && cust.state === 'waiting_food') {
            const idx = this.carrying.findIndex(
              (item) => item.kind === 'dish' && item.recipeId === cust.desiredRecipeId
            );
            if (idx !== -1) {
              const dish = this.carrying.splice(idx, 1)[0];
              this.deliverDishToCustomer(game, cust, dish);
              return;
            } else {
              this.showAlert(`Precisa de ${DoceTurno.CONSTANTS.RECIPES[cust.desiredRecipeId].short}`);
              return;
            }
          }
        }
      }

      // 4) Balcão de Passagem (Depositar doce pronto ou Pegar doce pronto)
      if (near.type === 'pass_counter') {
        const dishIdx = this.carrying.findIndex((i) => i.kind === 'dish');
        if (dishIdx !== -1 && near.items.length < 6) {
          const item = this.carrying.splice(dishIdx, 1)[0];
          near.items.push(item);
          game.sound.playSuccess();
          game.spawnFloatingText(near.x, near.y - 25, 'Pronto na passagem!', '#5ec28c');
          return;
        }
        if (near.items.length > 0 && this.carrying.length < this.getCarryCapacity()) {
          // Prioriza item cujo cliente está esperando
          let pickIdx = near.items.findIndex((it) =>
            game.customers.some((c) => c.state === 'waiting_food' && c.desiredRecipeId === it.recipeId)
          );
          if (pickIdx === -1) pickIdx = 0;
          const picked = near.items.splice(pickIdx, 1)[0];
          this.carrying.push(picked);
          game.sound.playClick();
          return;
        }
      }

      // 5) Depósito (Pegar caixa de reposição)
      if (near.type === 'depot') {
        if (this.carrying.length >= this.getCarryCapacity()) {
          this.showAlert('Mãos cheias!');
          return;
        }
        const needed = game.getLowestBenchIngredient(true);
        if (!needed) {
          this.showAlert('Bancada cheia ou sem depósito!');
          return;
        }
        const takeAmt = Math.min(4, game.depotStock[needed]);
        game.depotStock[needed] -= takeAmt;
        this.carrying.push({ kind: 'crate', ingredient: needed, amount: takeAmt });
        game.sound.playClick();
        game.spawnFloatingText(this.x, this.y - 28, `📦 +${takeAmt} ${DoceTurno.CONSTANTS.INGREDIENTS[needed].icon}`, '#65b5e8');
        return;
      }

      // 6) Bancada de Ingredientes da Cozinha (Entregar caixa)
      if (near.type === 'kitchen_bench') {
        const crateIdx = this.carrying.findIndex((i) => i.kind === 'crate');
        if (crateIdx !== -1) {
          const crate = this.carrying.splice(crateIdx, 1)[0];
          const maxB = DoceTurno.CONSTANTS.INGREDIENTS[crate.ingredient].benchMax;
          const added = Math.min(crate.amount, maxB - game.kitchenBench[crate.ingredient]);
          game.kitchenBench[crate.ingredient] += added;
          // Se sobrou, devolve ao depósito
          const leftover = crate.amount - added;
          if (leftover > 0) game.depotStock[crate.ingredient] += leftover;
          game.sound.playSuccess();
          game.spawnFloatingText(near.x, near.y - 25, `✅ Reabastecido!`, '#65b5e8');
          this.recordSuccess(game, 9);
          return;
        }
      }

      // 7) Estações de Produção (Iniciar próximo passo de item carregado ou novo pedido da fila)
      if (['espresso', 'mixer', 'assembly', 'oven'].includes(near.type) && !near.activeJob) {
        // Primeiro tenta continuar um item parcial nas mãos
        const partialIdx = this.carrying.findIndex((item) => {
          if (item.kind !== 'partial') return false;
          const rec = DoceTurno.CONSTANTS.RECIPES[item.recipeId];
          return rec.steps[item.stepIdx] && rec.steps[item.stepIdx].stationType === near.type;
        });
        if (partialIdx !== -1) {
          const partial = this.carrying[partialIdx];
          if (this.startProductionJob(game, near, partial.recipeId, partial.stepIdx, partial.orderId)) {
            this.carrying.splice(partialIdx, 1);
          }
          return;
        }

        // Senão busca um pedido pendente cuja etapa 0 seja esta estação
        const order = game.orderQueue.find((o) => {
          if (o.inProgress) return false;
          const rec = DoceTurno.CONSTANTS.RECIPES[o.recipeId];
          return rec.steps[0].stationType === near.type;
        });
        if (order) {
          if (this.startProductionJob(game, near, order.recipeId, 0, order.id)) {
            order.inProgress = true;
          }
          return;
        }
        this.showAlert('Sem pedido para esta estação');
        return;
      }

      // 8) Caixa Registradora (Impulso rápido de pagamento)
      if (near.type === 'cashier' && game.cashierQueue.length > 0) {
        near.progress = Math.min(1, near.progress + 0.55);
        game.sound.playClick();
        if (near.progress >= 1) {
          this.finishCashierPayment(game, near);
        }
        return;
      }

      // 9) Descanso
      if (near.type === 'break_area') {
        this.recoverEnergy(0.8);
        game.spawnFloatingText(this.x, this.y - 28, '☕ +Energia', '#5ec28c');
      }
    }

    /* ---------------- SHARED WORK ACTIONS ---------------- */
    processTakeOrder(dt, game, cust, isPossessed) {
      const speed = this.getWorkSpeed(isPossessed, 'hall');
      cust.orderProgress = Math.min(1, (cust.orderProgress || 0) + (dt * speed) / 2.2);
      this.state = 'working';
      const offTag = this.role !== 'allrounder' && !this.matchesZone('hall') ? ' (lento)' : '';
      this.statusText = `Anotando pedido${offTag}`;
      this.drainEnergy(dt * 0.55, !!game.dayInfo.holiday);
      if (cust.orderProgress >= 1) {
        this.takeCustomerOrder(game, cust);
        return true;
      }
      return false;
    }

    takeCustomerOrder(game, cust) {
      cust.orderProgress = 0;
      cust.state = 'waiting_food';
      cust.patience = Math.min(cust.maxPatience, cust.patience + 18);
      const orderId = 'ord_' + nextEntityId++;
      cust.orderId = orderId;
      game.orderQueue.push({
        id: orderId,
        customerId: cust.id,
        recipeId: cust.desiredRecipeId,
        inProgress: false
      });
      game.sound.playClick();
      game.spawnFloatingText(cust.x, cust.y - 34, '📝 Pedido anotado!', '#f4c152');
      this.recordSuccess(game, 8);
    }

    deliverDishToCustomer(game, cust, dish) {
      cust.state = 'eating';
      cust.eatTimer = 7.8;
      cust.servedTipBonus = (dish.tipBonus || 0) + this.getModifiers().tipBonus;
      cust.servedPatienceRatio = cust.patience / cust.maxPatience;
      game.sound.playSuccess();
      game.spawnParticles(cust.x, cust.y - 22, '#f78fb3', 6, 'heart');
      game.spawnFloatingText(cust.x, cust.y - 36, '😋 Entregue!', '#5ec28c');
      this.recordSuccess(game, 14);
    }

    startProductionJob(game, station, recipeId, stepIdx, orderId) {
      const rec = DoceTurno.CONSTANTS.RECIPES[recipeId];
      const step = rec.steps[stepIdx];
      if (!step) return false;

      if (game.kitchenBench[step.ingredient] <= 0) {
        this.showAlert(`Falta ${DoceTurno.CONSTANTS.INGREDIENTS[step.ingredient].icon} na bancada!`);
        game.sound.playError();
        return false;
      }

      game.kitchenBench[step.ingredient] -= 1;
      station.activeJob = {
        recipeId,
        stepIdx,
        orderId,
        progress: 0,
        duration: step.duration,
        staffId: this.id,
        attended: true,
        qteStart: 0.42,
        qteEnd: 0.72,
        qteUsed: false,
        noErrorGuaranteed: false
      };
      game.sound.playClick();
      return true;
    }

    collectFromProductionStation(game, station) {
      const job = station.activeJob;
      if (!job) return;
      const rec = DoceTurno.CONSTANTS.RECIPES[job.recipeId];
      const isFinalStep = job.stepIdx >= rec.steps.length - 1;

      // Verifica chance de erro/queima (nunca ocorre se usou QTE Turbo)
      if (!job.noErrorGuaranteed && Math.random() < this.getErrorChance('kitchen')) {
        station.activeJob = null;
        // Reabre o pedido na fila se necessário
        const ord = game.orderQueue.find((o) => o.id === job.orderId);
        if (ord) ord.inProgress = false;
        this.recordError(game, 'Queimou!');
        return;
      }

      station.activeJob = null;
      if (isFinalStep) {
        this.carrying.push({
          kind: 'dish',
          recipeId: job.recipeId,
          orderId: job.orderId,
          tipBonus: this.getModifiers().tipBonus
        });
        // Remove da fila da cozinha
        const oIdx = game.orderQueue.findIndex((o) => o.id === job.orderId);
        if (oIdx !== -1) game.orderQueue.splice(oIdx, 1);
        game.sound.playSuccess();
        game.spawnFloatingText(station.x, station.y - 30, `✨ ${rec.short} pronto!`, '#5ec28c');
        this.recordSuccess(game, 12 + rec.complexity * 3);
      } else {
        this.carrying.push({
          kind: 'partial',
          recipeId: job.recipeId,
          stepIdx: job.stepIdx + 1,
          orderId: job.orderId
        });
        game.sound.playClick();
        this.recordSuccess(game, 6);
      }
    }

    processCleanTable(dt, game, station, isPossessed) {
      const speed = this.getWorkSpeed(isPossessed, 'hall');
      station.cleanProgress = Math.min(1, station.cleanProgress + (dt * speed) / 3.6);
      this.state = 'working';
      const offTag = this.role !== 'allrounder' && !this.matchesZone('hall') ? ' (lento)' : '';
      this.statusText = `Limpando ${station.label}${offTag}`;
      this.drainEnergy(dt * 0.65, !!game.dayInfo.holiday);
      if (station.cleanProgress >= 1) {
        this.finishCleanTable(game, station);
      }
    }

    finishCleanTable(game, station) {
      station.dirty = false;
      station.cleanProgress = 0;
      game.sound.playSuccess();
      game.spawnParticles(station.x, station.y - 10, '#8ac9f5', 8, 'bubble');
      game.spawnFloatingText(station.x, station.y - 26, '✨ Mesa limpa!', '#e8b06b');
      this.recordSuccess(game, 7);
    }

    processCashierWork(dt, game, cashierStation, isPossessed) {
      if (game.cashierQueue.length === 0) return;
      const speed = this.getWorkSpeed(isPossessed, 'cashier');
      cashierStation.progress = Math.min(1, cashierStation.progress + (dt * speed) / 3.4);
      this.state = 'working';
      const offTag = this.role !== 'allrounder' && !this.matchesZone('cashier') ? ' (lento)' : '';
      this.statusText = `Cobrando cliente${offTag}`;
      this.drainEnergy(dt * 0.75, !!game.dayInfo.holiday);
      if (cashierStation.progress >= 1) {
        this.finishCashierPayment(game, cashierStation);
      }
    }

    finishCashierPayment(game, cashierStation) {
      cashierStation.progress = 0;
      const cust = game.cashierQueue.shift();
      if (!cust) return;
      game.completeCustomerPayment(cust, this);
    }

    /* ---------------- FINITE STATE MACHINE AI ---------------- */
    updateAI(dt, game) {
      // Se exausto (< 14 energia), vai descansar na área de descanso
      if (!this.aiTask && this.energy < 14 && this.carrying.length === 0) {
        this.aiTask = { type: 'rest' };
      }

      if (this.aiTask && this.aiTask.type === 'rest') {
        const br = game.map.getStation('break_area');
        if (this.moveToward(br.interactPos.x, br.interactPos.y, dt, game)) {
          this.state = 'resting';
          this.statusText = 'Descansando';
          this.recoverEnergy(dt);
          if (this.energy >= this.maxEnergy * 0.65) {
            this.aiTask = null;
          }
        }
        return;
      }

      if (!this.aiTask) {
        this.aiThinkCooldown -= dt;
        if (this.aiThinkCooldown > 0) {
          this.vx = 0;
          this.vy = 0;
          this.state = 'idle';
          this.statusText = 'Aguardando';
          this.recoverEnergy(dt * 0.18);
          return;
        }
        // Delay de decisão da IA (controlar manualmente elimina esse atraso!)
        this.aiThinkCooldown = Math.max(0.22, 0.72 - this.level * 0.05);
        this.aiTask = this.pickBestAITask(game);
        if (!this.aiTask) {
          this.state = 'idle';
          this.statusText = 'Livre';
          return;
        }
      }

      this.executeAITask(dt, game);
    }

    pickBestAITask(game) {
      // Se já está carregando algo, precisa finalizar a entrega primeiro!
      if (this.carrying.length > 0) {
        const first = this.carrying[0];
        if (first.kind === 'crate') {
          return { type: 'deliver_crate' };
        }
        if (first.kind === 'partial') {
          const rec = DoceTurno.CONSTANTS.RECIPES[first.recipeId];
          const step = rec.steps[first.stepIdx];
          const st = game.map.getStationsByType(step.stationType).find((s) => !s.activeJob);
          if (st && game.kitchenBench[step.ingredient] > 0) {
            return { type: 'continue_partial', stationId: st.id };
          }
          return null;
        }
        if (first.kind === 'dish') {
          // Se for confeiteiro puro, coloca na passagem; senão entrega direto ao cliente
          const cust = game.customers.find(
            (c) => c.state === 'waiting_food' && c.desiredRecipeId === first.recipeId && !game.isCustomerTargetedByOther(c.id, this.id)
          );
          if (this.role === 'baker') {
            const pass = game.map.getStation('pass_counter');
            if (pass.items.length < 6) return { type: 'place_on_pass' };
          }
          if (cust) return { type: 'deliver_dish', customerId: cust.id };
          const pass = game.map.getStation('pass_counter');
          if (pass.items.length < 6) return { type: 'place_on_pass' };
          return null;
        }
      }

      const priorityList = this.getRoleTaskOrder();
      for (const taskKind of priorityList) {
        const found = this.findTaskOfKind(taskKind, game);
        if (found) return found;
      }

      // Especialistas respeitam seu contrato; só cobrem outros setores em emergência crítica (com penalidade de velocidade)
      if (this.role !== 'allrounder') {
        const emergency = this.findEmergencyOffRoleTask(game);
        if (emergency) return emergency;
      }
      return null;
    }

    getRoleTaskOrder() {
      switch (this.role) {
        case 'waiter':
          return ['pickup_pass', 'take_order', 'clean_table'];
        case 'baker':
          return ['finish_station', 'start_cook', 'attend_station'];
        case 'cashier':
          return ['cashier'];
        case 'stocker':
          return ['restock'];
        case 'allrounder':
        default:
          return ['cashier', 'pickup_pass', 'finish_station', 'take_order', 'start_cook', 'attend_station', 'restock', 'clean_table'];
      }
    }

    findEmergencyOffRoleTask(game) {
      // Emergência 1: Fila do caixa acumulando (2+ clientes) sem ninguém atendendo
      if (game.cashierQueue.length >= 2 && !game.isTaskClaimed('cashier', null, this.id)) {
        return { type: 'cashier' };
      }
      // Emergência 2: Algum cliente esperando pedido com paciência crítica (< 32%)
      const urgentCust = game.customers.find(
        (c) => c.state === 'waiting_order' && (c.patience / c.maxPatience) < 0.32 && !game.isTaskClaimed('take_order', c.id, this.id)
      );
      if (urgentCust) {
        return { type: 'take_order', customerId: urgentCust.id };
      }
      // Emergência 3: Ingrediente totalmente zerado na bancada (e disponível no depósito)
      const zeroIng = Object.keys(DoceTurno.CONSTANTS.INGREDIENTS).find(
        (k) => (game.kitchenBench[k] || 0) === 0 && (game.depotStock[k] || 0) > 0 && !game.isTaskClaimed('restock', k, this.id)
      );
      if (zeroIng) {
        return { type: 'restock', ingredient: zeroIng };
      }
      return null;
    }

    findTaskOfKind(kind, game) {
      if (kind === 'cashier') {
        if (game.cashierQueue.length > 0 && !game.isTaskClaimed('cashier', null, this.id)) {
          return { type: 'cashier' };
        }
      }

      if (kind === 'pickup_pass') {
        const pass = game.map.getStation('pass_counter');
        if (pass.items.length > 0 && this.carrying.length < this.getCarryCapacity()) {
          const dish = pass.items.find((it) =>
            game.customers.some((c) => c.state === 'waiting_food' && c.desiredRecipeId === it.recipeId)
          );
          if (dish && !game.isTaskClaimed('pickup_pass', dish.orderId, this.id)) {
            return { type: 'pickup_pass', orderId: dish.orderId };
          }
        }
      }

      if (kind === 'take_order') {
        const cust = game.customers.find(
          (c) => c.state === 'waiting_order' && !game.isTaskClaimed('take_order', c.id, this.id)
        );
        if (cust) return { type: 'take_order', customerId: cust.id };
      }

      if (kind === 'finish_station') {
        const st = game.map.stations.find(
          (s) => s.activeJob && s.activeJob.progress >= 1 && !game.isTaskClaimed('finish_station', s.id, this.id)
        );
        if (st && this.carrying.length < this.getCarryCapacity()) {
          return { type: 'finish_station', stationId: st.id };
        }
      }

      if (kind === 'start_cook') {
        for (const order of game.orderQueue) {
          if (order.inProgress) continue;
          const rec = DoceTurno.CONSTANTS.RECIPES[order.recipeId];
          const step0 = rec.steps[0];
          const st = game.map.getStationsByType(step0.stationType).find((s) => !s.activeJob);
          if (st && game.kitchenBench[step0.ingredient] > 0 && !game.isTaskClaimed('start_cook', order.id, this.id)) {
            return { type: 'start_cook', orderId: order.id, stationId: st.id };
          }
        }
      }

      if (kind === 'attend_station') {
        const st = game.map.stations.find(
          (s) => s.activeJob && s.activeJob.progress < 1 && !game.isTaskClaimed('attend_station', s.id, this.id)
        );
        if (st) return { type: 'attend_station', stationId: st.id };
      }

      if (kind === 'restock') {
        const lowIng = game.getLowestBenchIngredient(false);
        if (lowIng && !game.isTaskClaimed('restock', lowIng, this.id)) {
          return { type: 'restock', ingredient: lowIng };
        }
      }

      if (kind === 'clean_table') {
        const dirtyTable = game.map.stations.find(
          (s) => (s.type === 'table' || s.type === 'counter_seat') && s.dirty && !game.isTaskClaimed('clean_table', s.id, this.id)
        );
        if (dirtyTable) return { type: 'clean_table', stationId: dirtyTable.id };
      }

      return null;
    }

    executeAITask(dt, game) {
      const t = this.aiTask;
      if (!t) return;

      if (t.type === 'cashier') {
        if (game.cashierQueue.length === 0) { this.aiTask = null; return; }
        const st = game.map.getStation('cashier_1');
        if (this.moveToward(st.interactPos.x, st.interactPos.y, dt, game)) {
          this.processCashierWork(dt, game, st, false);
        }
        return;
      }

      if (t.type === 'take_order') {
        const cust = game.customers.find((c) => c.id === t.customerId && c.state === 'waiting_order');
        if (!cust) { this.aiTask = null; return; }
        const seat = game.map.getStation(cust.seatId);
        const target = seat ? seat.interactPos : { x: cust.x, y: cust.y + 34 };
        if (this.moveToward(target.x, target.y, dt, game)) {
          if (this.processTakeOrder(dt, game, cust, false)) {
            this.aiTask = null;
          }
        }
        return;
      }

      if (t.type === 'pickup_pass') {
        const pass = game.map.getStation('pass_counter');
        const idx = pass.items.findIndex((i) => i.orderId === t.orderId);
        if (idx === -1 || this.carrying.length >= this.getCarryCapacity()) {
          this.aiTask = null;
          return;
        }
        const pos = this.role === 'baker' ? pass.interactPos : pass.waiterInteractPos;
        if (this.moveToward(pos.x, pos.y, dt, game)) {
          const item = pass.items.splice(idx, 1)[0];
          this.carrying.push(item);
          game.sound.playClick();
          this.aiTask = null;
        }
        return;
      }

      if (t.type === 'place_on_pass') {
        const pass = game.map.getStation('pass_counter');
        const dishIdx = this.carrying.findIndex((i) => i.kind === 'dish');
        if (dishIdx === -1 || pass.items.length >= 6) {
          this.aiTask = null;
          return;
        }
        if (this.moveToward(pass.interactPos.x, pass.interactPos.y, dt, game)) {
          const item = this.carrying.splice(dishIdx, 1)[0];
          pass.items.push(item);
          game.sound.playSuccess();
          this.aiTask = null;
        }
        return;
      }

      if (t.type === 'deliver_dish') {
        const cust = game.customers.find((c) => c.id === t.customerId && c.state === 'waiting_food');
        const dishIdx = this.carrying.findIndex((i) => i.kind === 'dish' && (!cust || i.recipeId === cust.desiredRecipeId));
        if (!cust || dishIdx === -1) { this.aiTask = null; return; }
        const seat = game.map.getStation(cust.seatId);
        const target = seat ? seat.interactPos : { x: cust.x, y: cust.y + 30 };
        if (this.moveToward(target.x, target.y, dt, game)) {
          const dish = this.carrying.splice(dishIdx, 1)[0];
          this.deliverDishToCustomer(game, cust, dish);
          this.aiTask = null;
        }
        return;
      }

      if (t.type === 'start_cook') {
        const order = game.orderQueue.find((o) => o.id === t.orderId && !o.inProgress);
        const st = game.map.getStation(t.stationId);
        if (!order || !st || st.activeJob) { this.aiTask = null; return; }
        if (this.moveToward(st.interactPos.x, st.interactPos.y, dt, game)) {
          if (this.startProductionJob(game, st, order.recipeId, 0, order.id)) {
            order.inProgress = true;
            this.aiTask = { type: 'attend_station', stationId: st.id };
          } else {
            this.aiTask = null;
          }
        }
        return;
      }

      if (t.type === 'continue_partial') {
        const st = game.map.getStation(t.stationId);
        const pIdx = this.carrying.findIndex((i) => i.kind === 'partial');
        if (!st || st.activeJob || pIdx === -1) { this.aiTask = null; return; }
        if (this.moveToward(st.interactPos.x, st.interactPos.y, dt, game)) {
          const partial = this.carrying[pIdx];
          if (this.startProductionJob(game, st, partial.recipeId, partial.stepIdx, partial.orderId)) {
            this.carrying.splice(pIdx, 1);
            this.aiTask = { type: 'attend_station', stationId: st.id };
          } else {
            this.aiTask = null;
          }
        }
        return;
      }

      if (t.type === 'attend_station') {
        const st = game.map.getStation(t.stationId);
        if (!st || !st.activeJob) { this.aiTask = null; return; }
        if (st.activeJob.progress >= 1) {
          this.aiTask = { type: 'finish_station', stationId: st.id };
          return;
        }
        if (this.moveToward(st.interactPos.x, st.interactPos.y, dt, game)) {
          const speed = this.getWorkSpeed(false, 'kitchen');
          st.activeJob.progress = Math.min(1, st.activeJob.progress + (dt * speed) / st.activeJob.duration);
          st.activeJob.attended = true;
          this.state = 'working';
          this.statusText = `Preparando (${st.label})`;
          this.drainEnergy(dt * 0.9, !!game.dayInfo.holiday);
        }
        return;
      }

      if (t.type === 'finish_station') {
        const st = game.map.getStation(t.stationId);
        if (!st || !st.activeJob || st.activeJob.progress < 1) { this.aiTask = null; return; }
        if (this.moveToward(st.interactPos.x, st.interactPos.y, dt, game)) {
          this.collectFromProductionStation(game, st);
          this.aiTask = null;
        }
        return;
      }

      if (t.type === 'restock') {
        const depot = game.map.getStation('depot');
        if (game.depotStock[t.ingredient] <= 0) { this.aiTask = null; return; }
        if (this.moveToward(depot.interactPos.x, depot.interactPos.y, dt, game)) {
          const takeAmt = Math.min(4, game.depotStock[t.ingredient]);
          if (takeAmt > 0) {
            game.depotStock[t.ingredient] -= takeAmt;
            this.carrying.push({ kind: 'crate', ingredient: t.ingredient, amount: takeAmt });
            game.sound.playClick();
            this.aiTask = { type: 'deliver_crate' };
          } else {
            this.aiTask = null;
          }
        }
        return;
      }

      if (t.type === 'deliver_crate') {
        const bench = game.map.getStation('kitchen_bench');
        const cIdx = this.carrying.findIndex((i) => i.kind === 'crate');
        if (cIdx === -1) { this.aiTask = null; return; }
        if (this.moveToward(bench.interactPos.x, bench.interactPos.y, dt, game)) {
          const crate = this.carrying.splice(cIdx, 1)[0];
          const maxB = DoceTurno.CONSTANTS.INGREDIENTS[crate.ingredient].benchMax;
          const added = Math.min(crate.amount, maxB - game.kitchenBench[crate.ingredient]);
          game.kitchenBench[crate.ingredient] += added;
          if (crate.amount - added > 0) game.depotStock[crate.ingredient] += crate.amount - added;
          game.sound.playSuccess();
          game.spawnFloatingText(bench.x, bench.y - 24, `📦 +${added} ${DoceTurno.CONSTANTS.INGREDIENTS[crate.ingredient].icon}`, '#65b5e8');
          this.recordSuccess(game, 9);
          this.aiTask = null;
        }
        return;
      }

      if (t.type === 'clean_table') {
        const st = game.map.getStation(t.stationId);
        if (!st || !st.dirty) { this.aiTask = null; return; }
        if (this.moveToward(st.interactPos.x, st.interactPos.y, dt, game)) {
          this.processCleanTable(dt, game, st, false);
          if (!st.dirty) this.aiTask = null;
        }
        return;
      }
    }

    moveToward(tx, ty, dt, game) {
      const dx = tx - this.x;
      const dy = ty - this.y;
      const d = Math.hypot(dx, dy);
      if (d <= 8) {
        this.vx = 0;
        this.vy = 0;
        return true;
      }
      const speed = this.getMoveSpeed(false);
      this.vx = (dx / d) * speed;
      this.vy = (dy / d) * speed;
      const step = Math.min(d, speed * dt);
      const next = game.map.clampPosition(this.x + (dx / d) * step, this.y + (dy / d) * step, 18);
      this.x = next.x;
      this.y = next.y;
      this.state = 'moving';
      this.statusText = 'Em movimento';
      this.drainEnergy(dt * 0.55, !!game.dayInfo.holiday);
      return false;
    }

    serialize() {
      return {
        id: this.id,
        name: this.name,
        role: this.role,
        shiftId: this.shiftId,
        lunchHour: this.lunchHour,
        dayOffWeekday: this.dayOffWeekday,
        daysWorkedSinceVacation: this.daysWorkedSinceVacation,
        vacationDaysLeft: this.vacationDaysLeft,
        salary: this.salary,
        baseSpeed: this.baseSpeed,
        basePrecision: this.basePrecision,
        baseStamina: this.baseStamina,
        level: this.level,
        xp: this.xp,
        skillPoints: this.skillPoints,
        unlockedSkills: [...this.unlockedSkills],
        idleDays: this.idleDays,
        hairColor: this.hairColor,
        skinColor: this.skinColor
      };
    }
  }

  /* =========================================================
     CUSTOMER ENTITY
  ========================================================= */
  class CustomerEntity {
    constructor(data) {
      this.id = 'cust_' + nextEntityId++;
      this.name = data.name;
      this.desiredRecipeId = data.desiredRecipeId;
      this.x = data.x;
      this.y = data.y;
      this.targetX = data.x;
      this.targetY = data.y;
      this.speed = 76 + Math.random() * 14;
      this.walkPhase = 0;

      this.shirtColor = data.shirtColor || '#6c8ebf';
      this.hairColor = data.hairColor || DoceTurno.CONSTANTS.HAIR_COLORS[Math.floor(Math.random() * 6)];
      this.skinColor = data.skinColor || DoceTurno.CONSTANTS.SKIN_COLORS[Math.floor(Math.random() * 5)];

      // States: queued | walking_to_seat | waiting_order | waiting_food | eating | walking_to_cashier | waiting_pay | leaving_happy | leaving_angry
      this.state = 'queued';
      this.seatId = null;
      this.orderId = null;
      this.orderProgress = 0;
      this.eatTimer = 0;
      this.maxPatience = data.maxPatience || 115;
      this.patience = this.maxPatience;
      this.servedTipBonus = 0;
      this.servedPatienceRatio = 1;
      this.removed = false;
    }

    update(dt, game) {
      // Movimento até o alvo
      const dx = this.targetX - this.x;
      const dy = this.targetY - this.y;
      const d = Math.hypot(dx, dy);
      if (d > 4) {
        const step = Math.min(d, this.speed * dt);
        this.x += (dx / d) * step;
        this.y += (dy / d) * step;
        this.walkPhase += dt * 9;
      }

      if (this.state === 'queued') {
        const seat = game.map.getFreeSeat();
        if (seat && game.cashierQueue.length < 4) {
          seat.occupantId = this.id;
          this.seatId = seat.id;
          this.targetX = seat.seatPos.x;
          this.targetY = seat.seatPos.y;
          this.state = 'walking_to_seat';
          const qIdx = game.entryQueue.indexOf(this);
          if (qIdx !== -1) game.entryQueue.splice(qIdx, 1);
          return;
        }
        this.drainPatience(dt * 0.82, game);
        return;
      }

      if (this.state === 'walking_to_seat') {
        if (d <= 5) {
          this.state = 'waiting_order';
        }
        return;
      }

      if (this.state === 'waiting_order') {
        this.drainPatience(dt * 0.72, game);
        return;
      }

      if (this.state === 'waiting_food') {
        this.drainPatience(dt * 0.54, game);
        return;
      }

      if (this.state === 'eating') {
        this.eatTimer -= dt;
        if (this.eatTimer <= 0) {
          const seat = game.map.getStation(this.seatId);
          if (seat) {
            seat.occupantId = null;
            seat.dirty = true;
            seat.cleanProgress = 0;
          }
          this.seatId = null;
          this.state = 'walking_to_cashier';
          game.cashierQueue.push(this);
          this.patience = Math.min(this.maxPatience, this.patience + 18);
        }
        return;
      }

      if (this.state === 'walking_to_cashier' || this.state === 'waiting_pay') {
        const idx = game.cashierQueue.indexOf(this);
        if (idx !== -1) {
          const spot = game.map.cashierQueueSpots[Math.min(idx, game.map.cashierQueueSpots.length - 1)];
          this.targetX = spot.x;
          this.targetY = spot.y;
          if (d <= 6) this.state = 'waiting_pay';
        }
        this.drainPatience(dt * 0.76, game);
        return;
      }

      if (this.state === 'leaving_happy' || this.state === 'leaving_angry') {
        if (d <= 8) {
          this.removed = true;
        }
      }
    }

    drainPatience(amount, game) {
      this.patience = Math.max(0, this.patience - amount);
      if (this.patience <= 0) {
        this.triggerComplaint(game);
      }
    }

    triggerComplaint(game) {
      // Libera mesa e filas
      if (this.seatId) {
        const seat = game.map.getStation(this.seatId);
        if (seat && seat.occupantId === this.id) seat.occupantId = null;
        this.seatId = null;
      }
      const eq = game.entryQueue.indexOf(this);
      if (eq !== -1) game.entryQueue.splice(eq, 1);
      const cq = game.cashierQueue.indexOf(this);
      if (cq !== -1) game.cashierQueue.splice(cq, 1);

      // Remove pedido não concluído
      if (this.orderId) {
        const oIdx = game.orderQueue.findIndex((o) => o.id === this.orderId);
        if (oIdx !== -1) game.orderQueue.splice(oIdx, 1);
      }

      this.state = 'leaving_angry';
      this.targetX = game.map.exit.x;
      this.targetY = game.map.exit.y;

      game.registerComplaint(this);
    }
  }

  DoceTurno.StaffEntity = StaffEntity;
  DoceTurno.CustomerEntity = CustomerEntity;
})(window);
