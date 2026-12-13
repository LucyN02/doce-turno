(function (global) {
  'use strict';

  const DoceTurno = (global.DoceTurno = global.DoceTurno || {});

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.time = 0;
      this.patterns = this.createProceduralPatterns();
    }

    /* ==================== PROCEDURAL TEXTURES ==================== */
    createProceduralPatterns() {
      return {
        woodFloor: this.makeWoodPattern(),
        kitchenTile: this.makeKitchenTilePattern(),
        cashierTile: this.makeCashierTilePattern(),
        stockFloor: this.makeStockPattern(),
        marble: this.makeMarblePattern(),
        sidewalk: this.makeSidewalkPattern()
      };
    }

    makeWoodPattern() {
      const c = document.createElement('canvas');
      c.width = 180;
      c.height = 104;
      const g = c.getContext('2d');
      const plankH = 26;
      const tones = ['#cfa477', '#c59666', '#d6ae82', '#be8e5e'];

      for (let row = 0; row < 4; row++) {
        const y = row * plankH;
        const grad = g.createLinearGradient(0, y, 0, y + plankH);
        grad.addColorStop(0, tones[row % tones.length]);
        grad.addColorStop(0.5, '#dab68e');
        grad.addColorStop(1, '#b48355');
        g.fillStyle = grad;
        g.fillRect(0, y, c.width, plankH);

        g.strokeStyle = 'rgba(92, 54, 26, 0.11)';
        g.lineWidth = 1;
        for (let v = 0; v < 4; v++) {
          const vy = y + 4 + v * 5.5;
          g.beginPath();
          g.moveTo(0, vy);
          g.bezierCurveTo(60, vy + ((row + v) % 2 ? 1.8 : -1.8), 120, vy - 1.2, c.width, vy + 0.5);
          g.stroke();
        }
        g.strokeStyle = 'rgba(74, 42, 20, 0.26)';
        g.beginPath();
        g.moveTo(0, y + 0.5);
        g.lineTo(c.width, y + 0.5);
        g.stroke();

        const jx = ((row * 63) % 150) + 14;
        g.beginPath();
        g.moveTo(jx, y);
        g.lineTo(jx, y + plankH);
        g.stroke();
      }
      return this.ctx.createPattern(c, 'repeat');
    }

    makeKitchenTilePattern() {
      const c = document.createElement('canvas');
      c.width = 72;
      c.height = 72;
      const g = c.getContext('2d');
      for (let r = 0; r < 2; r++) {
        for (let col = 0; col < 2; col++) {
          const x = col * 36;
          const y = r * 36;
          const isLight = (r + col) % 2 === 0;
          const grad = g.createLinearGradient(x, y, x + 36, y + 36);
          grad.addColorStop(0, isLight ? '#f4f0ea' : '#e6dfd5');
          grad.addColorStop(1, isLight ? '#e9e2d8' : '#dad1c5');
          g.fillStyle = grad;
          g.fillRect(x, y, 36, 36);
          g.strokeStyle = 'rgba(255,255,255,0.45)';
          g.beginPath();
          g.moveTo(x + 1, y + 35);
          g.lineTo(x + 1, y + 1);
          g.lineTo(x + 35, y + 1);
          g.stroke();
          g.strokeStyle = 'rgba(115, 105, 95, 0.2)';
          g.strokeRect(x + 0.5, y + 0.5, 35, 35);
        }
      }
      return this.ctx.createPattern(c, 'repeat');
    }

    makeCashierTilePattern() {
      const c = document.createElement('canvas');
      c.width = 72;
      c.height = 72;
      const g = c.getContext('2d');
      for (let r = 0; r < 2; r++) {
        for (let col = 0; col < 2; col++) {
          const x = col * 36;
          const y = r * 36;
          const alt = (r + col) % 2 === 0;
          const grad = g.createLinearGradient(x, y, x + 36, y + 36);
          grad.addColorStop(0, alt ? '#e8f0e4' : '#d6e3d1');
          grad.addColorStop(1, alt ? '#dce7d7' : '#cadac5');
          g.fillStyle = grad;
          g.fillRect(x, y, 36, 36);
          g.strokeStyle = 'rgba(72, 104, 82, 0.16)';
          g.strokeRect(x + 0.5, y + 0.5, 35, 35);
        }
      }
      return this.ctx.createPattern(c, 'repeat');
    }

    makeStockPattern() {
      const c = document.createElement('canvas');
      c.width = 76;
      c.height = 76;
      const g = c.getContext('2d');
      g.fillStyle = '#d3dee8';
      g.fillRect(0, 0, 76, 76);
      for (let i = 0; i < 95; i++) {
        const px = (i * 29) % 76;
        const py = (i * 47) % 76;
        g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(65, 86, 108, 0.12)';
        g.fillRect(px, py, 2, 2);
      }
      g.strokeStyle = 'rgba(74, 98, 122, 0.18)';
      g.strokeRect(0.5, 0.5, 75, 75);
      return this.ctx.createPattern(c, 'repeat');
    }

    makeMarblePattern() {
      const c = document.createElement('canvas');
      c.width = 96;
      c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = '#faf6f0';
      g.fillRect(0, 0, 96, 64);
      g.strokeStyle = 'rgba(162, 152, 142, 0.25)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(0, 18);
      g.bezierCurveTo(28, 10, 56, 36, 96, 22);
      g.moveTo(10, 52);
      g.bezierCurveTo(42, 42, 70, 58, 96, 46);
      g.stroke();
      return this.ctx.createPattern(c, 'repeat');
    }

    makeSidewalkPattern() {
      const c = document.createElement('canvas');
      c.width = 80;
      c.height = 48;
      const g = c.getContext('2d');
      g.fillStyle = '#8b8378';
      g.fillRect(0, 0, 80, 48);
      const stones = [
        [2, 2, 36, 20, '#a39b90'], [42, 2, 36, 20, '#968e83'],
        [20, 26, 38, 20, '#9c9489'], [-18, 26, 34, 20, '#a8a095'], [62, 26, 34, 20, '#a8a095']
      ];
      stones.forEach(([x, y, w, h, col]) => {
        g.fillStyle = col;
        g.fillRect(x, y, w, h);
        g.strokeStyle = 'rgba(54, 48, 42, 0.35)';
        g.strokeRect(x, y, w, h);
      });
      return this.ctx.createPattern(c, 'repeat');
    }

    /* ==================== MAIN RENDER PIPELINE (WITH CAMERA) ==================== */
    render(game, dt) {
      this.time += dt || 0.016;
      const ctx = this.ctx;
      const cw = this.canvas.width;
      const ch = this.canvas.height;
      const cam = game.camera || { x: game.map.width / 2, y: game.map.height / 2, zoom: Math.min(cw / game.map.width, ch / game.map.height) };

      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = '#1b1612';
      ctx.fillRect(0, 0, cw, ch);

      // Transformação da Câmera para o mundo amplo (1920 x 1120)
      ctx.save();
      ctx.translate(cw / 2, ch / 2);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      this.drawExteriorGround(ctx, game);
      this.drawBuildingFloors(ctx, game);
      this.drawInteriorDecor(ctx, game);
      this.draw3DWalls(ctx, game);
      this.drawEntryAndExit(ctx, game);
      this.drawStations(ctx, game);
      this.drawTableDishes(ctx, game);
      this.drawKitchenTickets(ctx, game);

      // Profundidade 2.5D ordenada por Y
      const renderables = [];
      game.customers.forEach((c) => renderables.push({ kind: 'customer', y: c.y, ref: c }));
      game.staff.forEach((s, idx) => renderables.push({ kind: 'staff', y: s.y, ref: s, idx }));
      renderables.sort((a, b) => a.y - b.y);

      for (const r of renderables) {
        if (r.kind === 'customer') {
          this.drawCustomer(ctx, r.ref, game);
        } else {
          this.drawStaff(ctx, r.ref, r.idx, game);
        }
      }

      this.drawParticles(ctx, game);
      this.drawStationOverlays(ctx, game);
      this.drawCustomerOverlays(ctx, game);
      this.drawFloatingTexts(ctx, game);

      ctx.restore();

      // Iluminação atmosférica, clima e vinheta em espaço de tela
      this.drawDaylightAndWeather(ctx, game, cw, ch);
    }

    drawRoundedRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    }

    /* ==================== EXTERIOR, CONTINUOUS BUILDING & 3D WALLS ==================== */
    drawExteriorGround(ctx, game) {
      const W = game.map.width;
      const H = game.map.height;
      const b = game.map.building;

      // Gramado e jardins externos ao redor do edifício
      const grassGrad = ctx.createLinearGradient(0, 0, 0, H);
      grassGrad.addColorStop(0, '#3e5e3d');
      grassGrad.addColorStop(1, '#2d472d');
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, 0, W, H);

      // Calçada de pedra na fachada frontal (y >= 980)
      ctx.fillStyle = this.patterns.sidewalk || '#9c9489';
      ctx.fillRect(0, b.y + b.h, W, H - (b.y + b.h));

      // Meio-fio de pedra separando jardim e calçada
      ctx.fillStyle = '#c4bcb0';
      ctx.fillRect(0, b.y + b.h, W, 8);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, b.y + b.h + 8, W, 10);

      // Sombra projetada do edifício inteiro no terreno externo
      ctx.fillStyle = 'rgba(10, 8, 6, 0.38)';
      ctx.fillRect(b.x + 14, b.y + 16, b.w, b.h);

      // Arbustos ornamentais externos
      [120, 480, 760, 1440, 1780].forEach((bx) => {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(bx + 3, 28, 30, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2d6a45';
        ctx.beginPath();
        ctx.arc(bx - 12, 24, 16, 0, Math.PI * 2);
        ctx.arc(bx + 12, 24, 15, 0, Math.PI * 2);
        ctx.arc(bx, 19, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4ea36e';
        ctx.beginPath();
        ctx.arc(bx - 4, 16, 10, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    drawBuildingFloors(ctx, game) {
      for (const z of game.map.zones) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(z.x, z.y, z.w, z.h);
        ctx.clip();

        if (z.id === 'hall') ctx.fillStyle = this.patterns.woodFloor || z.floorColor;
        else if (z.id === 'kitchen') ctx.fillStyle = this.patterns.kitchenTile || z.floorColor;
        else if (z.id === 'cashier') ctx.fillStyle = this.patterns.cashierTile || z.floorColor;
        else ctx.fillStyle = this.patterns.stockFloor || z.floorColor;
        ctx.fillRect(z.x, z.y, z.w, z.h);

        // Tapete bistrô bordado no centro do Salão
        if (z.id === 'hall') {
          const rx = 120, ry = 148, rw = 570, rh = 620;
          ctx.fillStyle = 'rgba(38, 18, 8, 0.16)';
          this.drawRoundedRect(ctx, rx + 4, ry + 5, rw, rh, 22);
          ctx.fill();

          const rugGrad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
          rugGrad.addColorStop(0, 'rgba(176, 82, 62, 0.34)');
          rugGrad.addColorStop(0.5, 'rgba(206, 128, 92, 0.22)');
          rugGrad.addColorStop(1, 'rgba(154, 68, 50, 0.34)');
          ctx.fillStyle = rugGrad;
          this.drawRoundedRect(ctx, rx, ry, rw, rh, 22);
          ctx.fill();
          ctx.strokeStyle = 'rgba(128, 52, 36, 0.45)';
          ctx.lineWidth = 3.5;
          ctx.stroke();

          this.drawRoundedRect(ctx, rx + 11, ry + 11, rw - 22, rh - 22, 15);
          ctx.strokeStyle = 'rgba(246, 206, 122, 0.6)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([9, 6]);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (z.id === 'cashier') {
          // Tapete runner até o balcão do caixa
          this.drawRoundedRect(ctx, 910, 765, 290, 90, 12);
          ctx.fillStyle = 'rgba(54, 118, 84, 0.16)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(54, 118, 84, 0.34)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        } else if (z.id === 'stock') {
          // Área demarcada de logística
          ctx.strokeStyle = 'rgba(232, 174, 58, 0.52)';
          ctx.lineWidth = 3;
          ctx.setLineDash([12, 8]);
          this.drawRoundedRect(ctx, z.x + 28, z.y + 72, z.w - 56, 365, 12);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Oclusão ambiental suave sob a parede norte de cada cômodo
        const topAo = ctx.createLinearGradient(z.x, z.y + 34, z.x, z.y + 72);
        topAo.addColorStop(0, 'rgba(22, 12, 6, 0.28)');
        topAo.addColorStop(1, 'rgba(22, 12, 6, 0)');
        ctx.fillStyle = topAo;
        ctx.fillRect(z.x, z.y + 34, z.w, 38);

        ctx.restore();
      }
    }

    draw3DWallSegment(ctx, x, y, w, h, faceColor, topColor) {
      // Sombra projetada 3D no piso
      ctx.fillStyle = 'rgba(18, 10, 5, 0.28)';
      ctx.fillRect(x + 4, y + h, w, 12);

      // Face vertical 3D (elevação da parede)
      ctx.fillStyle = faceColor || '#d8cbb8';
      ctx.fillRect(x, y + 12, w, Math.max(4, h - 12));
      // Rodapé de madeira escura
      ctx.fillStyle = '#4a2e1f';
      ctx.fillRect(x, y + h - 5, w, 5);

      // Topo espesso da parede (bevel 3D)
      const topGrad = ctx.createLinearGradient(x, y, x, y + 14);
      topGrad.addColorStop(0, topColor || '#5c3c2b');
      topGrad.addColorStop(1, '#362117');
      ctx.fillStyle = topGrad;
      ctx.fillRect(x, y, w, Math.min(h, 14));

      // Linha de destaque superior
      ctx.fillStyle = 'rgba(255, 232, 198, 0.22)';
      ctx.fillRect(x, y, w, 2);
    }

    draw3DWalls(ctx, game) {
      const b = game.map.building;
      const wallThick = 16;

      ctx.save();
      // 1) Parede Norte Contínua (com face interna estilizada por cômodo!)
      this.draw3DWallSegment(ctx, b.x, b.y, 830, 38, '#e8dac6', '#5a3a29');       // Salão (boiserie creme)
      this.draw3DWallSegment(ctx, 890, b.y, 590, 38, '#f0ece6', '#4a5568');       // Cozinha (azulejo metrô)
      this.draw3DWallSegment(ctx, 1480, b.y, 380, 38, '#cbd6e0', '#3f566e');      // Estoque

      // 2) Parede Oeste (com 2 janelas panorâmicas)
      this.draw3DWallSegment(ctx, b.x - wallThick, b.y, wallThick, b.h + wallThick, '#4a2e1f', '#5a3a29');

      // 3) Parede Leste
      this.draw3DWallSegment(ctx, b.x + b.w, b.y, wallThick, b.h + wallThick, '#4a2e1f', '#5a3a29');

      // 4) Parede Sul (Fachada com abertura da Porta de Entrada e Porta de Saída!)
      // Esquerda da entrada
      this.draw3DWallSegment(ctx, b.x, b.y + b.h - 14, 70, 22, '#6b422b', '#4a2c1c');
      // Entre entrada (x=130..230) e saída (x=1020..1120)
      this.draw3DWallSegment(ctx, 230, b.y + b.h - 14, 790, 22, '#6b422b', '#4a2c1c');
      // Direita da saída
      this.draw3DWallSegment(ctx, 1120, b.y + b.h - 14, 740, 22, '#6b422b', '#4a2c1c');

      // 5) Parede Divisória Interna: Salão (x=890) | Cozinha & Caixa
      // Trecho norte até janela de passagem (y=56..225)
      this.draw3DWallSegment(ctx, 882, b.y, 16, 170, '#d8cbb8', '#523424');
      // Trecho entre passagem (y=415) e porta vai-e-vem da cozinha (y=495)
      this.draw3DWallSegment(ctx, 882, 415, 16, 80, '#d8cbb8', '#523424');
      // Pilar separando cozinha do arco do caixa (y=600..715)
      this.draw3DWallSegment(ctx, 882, 600, 16, 115, '#d8cbb8', '#523424');
      // Pilar sul do arco do caixa (y=915..980)
      this.draw3DWallSegment(ctx, 882, 915, 16, 65, '#d8cbb8', '#523424');

      // 6) Parede Divisória Interna: Cozinha (y=640) | Caixa (com passagem de serviço à direita x=1355..1480)
      this.draw3DWallSegment(ctx, 890, 624, 465, 32, '#e2ddd4', '#4d3a2f');

      // 7) Parede Divisória Interna: Cozinha/Caixa (x=1480) | Estoque & Descanso
      // Trecho norte até porta do depósito (y=56..220)
      this.draw3DWallSegment(ctx, 1472, b.y, 16, 164, '#cbd6e0', '#3f566e');
      // Trecho central entre porta do depósito (y=360) e porta do descanso (y=720)
      this.draw3DWallSegment(ctx, 1472, 360, 16, 360, '#cbd6e0', '#3f566e');
      // Trecho sul (y=845..980)
      this.draw3DWallSegment(ctx, 1472, 845, 16, 135, '#cbd6e0', '#3f566e');

      // Placas arquitetônicas discretas em latão fixadas nas paredes norte
      this.drawRoomPlaque(ctx, 475, b.y + 20, 'SALÃO & BISTRÔ', '#e8b06b');
      this.drawRoomPlaque(ctx, 1185, b.y + 20, 'COZINHA ARTESANAL', '#e87a5d');
      this.drawRoomPlaque(ctx, 1120, 640, 'CAIXA & PAGAMENTOS', '#5ec28c');
      this.drawRoomPlaque(ctx, 1670, b.y + 20, 'ESTOQUE & EQUIPE', '#65b5e8');

      // Portas vai-e-vem estilizadas na passagem Salão <-> Cozinha (y=495..600)
      ctx.fillStyle = 'rgba(196, 142, 94, 0.65)';
      this.drawRoundedRect(ctx, 884, 502, 12, 40, 3);
      ctx.fill();
      this.drawRoundedRect(ctx, 884, 552, 12, 40, 3);
      ctx.fill();

      ctx.restore();
    }

    drawRoomPlaque(ctx, x, y, text, accent) {
      ctx.save();
      ctx.font = '700 11px Georgia, serif';
      const tw = ctx.measureText(text).width + 26;
      ctx.fillStyle = '#2a1a12';
      this.drawRoundedRect(ctx, x - tw / 2, y - 11, tw, 22, 6);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#fff5e6';
      ctx.textAlign = 'center';
      ctx.fillText(text, x, y + 4);
      ctx.restore();
    }

    drawInteriorDecor(ctx, game) {
      // Janelas panorâmicas na parede oeste com feixes volumétricos entrando no salão
      this.drawWindowGlow(ctx, 60, 185, 175, game);
      this.drawWindowGlow(ctx, 60, 485, 175, game);

      // Plantas ornamentais nos cantos do estabelecimento
      this.drawPottedPlant(ctx, 102, 122);
      this.drawPottedPlant(ctx, 835, 122);
      this.drawPottedPlant(ctx, 102, 790);
      this.drawPottedPlant(ctx, 1435, 690);
      this.drawPottedPlant(ctx, 1525, 920);

      // Bandeirinhas festivas em Fins de Semana / Feriados
      if (game.dayInfo && (game.dayInfo.holiday || game.dayInfo.isWeekend)) {
        this.drawFestiveBunting(
          ctx,
          game.dayInfo.holiday
            ? ['#e87a5d', '#f4c152', '#5ec28c', '#f78fb3', '#65b5e8']
            : ['#f4c152', '#fff5e6', '#d97b54']
        );
      }

      // Luminárias pendentes com halo quente sobre mesas ativas
      const activeTables = game.map.stations.filter((s) => s.type === 'table' && s.enabled !== false);
      ctx.save();
      for (const l of activeTables) {
        const g = ctx.createRadialGradient(l.x, l.y, 10, l.x, l.y, 110);
        g.addColorStop(0, 'rgba(255, 224, 152, 0.25)');
        g.addColorStop(0.55, 'rgba(255, 206, 120, 0.08)');
        g.addColorStop(1, 'rgba(255, 206, 120, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(l.x, l.y, 110, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawWindowGlow(ctx, x, y, height, game) {
      ctx.save();
      const ratio = game.phase === 'shift'
        ? DoceTurno.clamp(game.shiftElapsed / DoceTurno.CONSTANTS.SHIFT_DURATION_REAL_SEC, 0, 1)
        : 0.35;
      const isSunset = ratio > 0.65;
      const isRainy = game.dayInfo && game.dayInfo.weather && game.dayInfo.weather.id === 'rainy';

      ctx.fillStyle = isRainy ? '#a9c7dc' : (isSunset ? '#ffcf9e' : '#d8f3ff');
      this.drawRoundedRect(ctx, x - 6, y, 10, height, 3);
      ctx.fill();
      ctx.strokeStyle = '#5c3821';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const skew = 28 + ratio * 48;
      const beam = ctx.createLinearGradient(x, y, x + 170, y + skew);
      if (isRainy) {
        beam.addColorStop(0, 'rgba(180, 215, 240, 0.14)');
        beam.addColorStop(1, 'rgba(180, 215, 240, 0)');
      } else if (isSunset) {
        beam.addColorStop(0, 'rgba(255, 186, 112, 0.28)');
        beam.addColorStop(1, 'rgba(255, 186, 112, 0)');
      } else {
        beam.addColorStop(0, 'rgba(255, 246, 214, 0.26)');
        beam.addColorStop(1, 'rgba(255, 246, 214, 0)');
      }
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x + 170, y + skew);
      ctx.lineTo(x + 170, y + height + skew);
      ctx.lineTo(x + 4, y + height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    drawFestiveBunting(ctx, colors) {
      ctx.save();
      ctx.strokeStyle = 'rgba(84, 52, 30, 0.65)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(85, 102);
      ctx.quadraticCurveTo(475, 128, 865, 102);
      ctx.stroke();

      const count = 18;
      for (let i = 1; i < count; i++) {
        const t = i / count;
        const bx = 85 + t * 780;
        const by = 102 + Math.sin(t * Math.PI) * 14;
        const sway = Math.sin(this.time * 2.2 + i * 0.6) * 1.6;
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.moveTo(bx - 8, by);
        ctx.lineTo(bx + 8, by);
        ctx.lineTo(bx + sway, by + 16);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawPottedPlant(ctx, x, y) {
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(20, 12, 6, 0.28)';
      ctx.beginPath();
      ctx.ellipse(4, 16, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      const potGrad = ctx.createRadialGradient(-5, 1, 2, 0, 5, 16);
      potGrad.addColorStop(0, '#e39068');
      potGrad.addColorStop(0.65, '#b85c36');
      potGrad.addColorStop(1, '#7d381d');
      ctx.fillStyle = potGrad;
      ctx.beginPath();
      ctx.arc(0, 5, 15.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5c2813';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#3b2416';
      ctx.beginPath();
      ctx.arc(0, 4, 11, 0, Math.PI * 2);
      ctx.fill();

      const leafAngles = [0, 0.88, 1.76, 2.64, 3.52, 4.4, 5.28];
      leafAngles.forEach((a, i) => {
        ctx.save();
        ctx.rotate(a + Math.sin(this.time * 1.5 + i) * 0.04);
        ctx.fillStyle = i % 2 === 0 ? '#499966' : '#2e6b44';
        ctx.beginPath();
        ctx.ellipse(12, 0, 12.5, 5.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1f4d30';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      });

      ctx.fillStyle = '#7cd196';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawEntryAndExit(ctx, game) {
      ctx.save();
      // Toldo parisiense 3D sobre a Entrada Principal (x: 118..242, y: 974)
      const awningX = 118;
      const awningY = 974;
      const stripes = 6;
      const sw = 124 / stripes;
      ctx.fillStyle = 'rgba(15, 8, 5, 0.28)';
      ctx.fillRect(awningX + 4, awningY + 14, 124, 12);
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#c94c4c' : '#fff8ee';
        ctx.fillRect(awningX + i * sw, awningY, sw, 14);
        ctx.beginPath();
        ctx.arc(awningX + i * sw + sw / 2, awningY + 14, sw / 2, 0, Math.PI);
        ctx.fill();
      }

      // Capacho de entrada
      this.drawRoundedRect(ctx, 130, 996, 100, 34, 7);
      ctx.fillStyle = '#6e3d26';
      ctx.fill();
      ctx.strokeStyle = '#e5b869';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#fff5e6';
      ctx.font = '700 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('ENTRADA ⬆', 180, 1018);

      // Marcadores discretos da fila de espera
      game.map.entryQueueSpots.forEach((sp) => {
        ctx.beginPath();
        ctx.arc(sp.x, sp.y + 14, 14, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(92, 54, 28, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(92, 54, 28, 0.34)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      });

      // Tapete da Porta de Saída (x: 1020..1120)
      this.drawRoundedRect(ctx, 1020, 994, 100, 36, 7);
      ctx.fillStyle = '#296342';
      ctx.fill();
      ctx.strokeStyle = '#a8f0c6';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#fff5e6';
      ctx.fillText('SAÍDA ⬇', 1070, 1017);
      ctx.restore();
    }

    /* ==================== STATIONS & REALISTIC FURNITURE ==================== */
    drawStations(ctx, game) {
      const possessed = game.getPossessedStaff();
      const nearestToPlayer = possessed ? game.map.findNearestStation(possessed.x, possessed.y, 118) : null;

      for (const s of game.map.stations) {
        const isHighlighted = nearestToPlayer && nearestToPlayer.id === s.id;
        ctx.save();

        if (isHighlighted && !(s.type === 'table' && s.enabled === false && !s.occupantId)) {
          const pulse = 0.65 + 0.35 * Math.sin(this.time * 7);
          this.drawRoundedRect(ctx, s.x - s.w / 2 - 8, s.y - s.h / 2 - 8, s.w + 16, s.h + 16, 15);
          ctx.strokeStyle = `rgba(244, 193, 82, ${pulse})`;
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 5]);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        if (s.type === 'table') this.drawTable(ctx, s);
        else if (s.type === 'counter_seat') this.drawOrderCounter(ctx, s);
        else if (s.type === 'pass_counter') this.drawPassCounter(ctx, s);
        else if (s.type === 'kitchen_bench') this.drawKitchenBench(ctx, s, game);
        else if (['espresso', 'mixer', 'assembly', 'oven'].includes(s.type)) this.drawProductionStation(ctx, s);
        else if (s.type === 'cashier') this.drawCashier(ctx, s);
        else if (s.type === 'depot') this.drawDepot(ctx, s, game);
        else if (s.type === 'break_area') this.drawBreakArea(ctx, s);

        ctx.restore();
      }
    }

    drawTable(ctx, s) {
      const isClosed = s.enabled === false && !s.occupantId;
      if (isClosed) {
        ctx.save();
        ctx.globalAlpha = 0.38;
        ctx.fillStyle = '#7d6b5d';
        this.drawRoundedRect(ctx, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 12);
        ctx.fill();
        ctx.strokeStyle = '#4e3f32';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#3d2b1f';
        ctx.font = '700 11px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('FECHADA', s.x, s.y + 4);
        ctx.restore();
        return;
      }

      // Cadeira bistrô 3D estofada
      ctx.fillStyle = 'rgba(20, 10, 5, 0.25)';
      this.drawRoundedRect(ctx, s.seatPos.x - 16, s.seatPos.y - 14, 34, 40, 10);
      ctx.fill();
      ctx.fillStyle = '#5c351e';
      this.drawRoundedRect(ctx, s.seatPos.x - 20, s.seatPos.y - 20, 34, 40, 10);
      ctx.fill();
      const seatGrad = ctx.createLinearGradient(s.seatPos.x - 12, s.seatPos.y - 14, s.seatPos.x + 12, s.seatPos.y + 14);
      seatGrad.addColorStop(0, '#d98a6c');
      seatGrad.addColorStop(1, '#a8593f');
      ctx.fillStyle = seatGrad;
      this.drawRoundedRect(ctx, s.seatPos.x - 12, s.seatPos.y - 14, 22, 28, 7);
      ctx.fill();

      // Sombra projetada 3D da mesa
      ctx.fillStyle = 'rgba(18, 9, 4, 0.30)';
      this.drawRoundedRect(ctx, s.x - s.w / 2 + 6, s.y - s.h / 2 + 10, s.w, s.h, 13);
      ctx.fill();

      // Espessura frontal 3D do tampo
      ctx.fillStyle = '#5c331b';
      this.drawRoundedRect(ctx, s.x - s.w / 2, s.y - s.h / 2 + 5, s.w, s.h, 12);
      ctx.fill();

      // Tampo superior de carvalho polido
      const woodGrad = ctx.createLinearGradient(s.x - s.w / 2, s.y - s.h / 2, s.x + s.w / 2, s.y + s.h / 2);
      woodGrad.addColorStop(0, '#c7895c');
      woodGrad.addColorStop(0.5, '#a0643b');
      woodGrad.addColorStop(1, '#7a4524');
      ctx.fillStyle = woodGrad;
      this.drawRoundedRect(ctx, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 12);
      ctx.fill();
      ctx.strokeStyle = '#4a2814';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Linho creme
      ctx.fillStyle = '#fdf6eb';
      this.drawRoundedRect(ctx, s.x - s.w / 2 + 12, s.y - s.h / 2 + 9, s.w - 24, s.h - 18, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(196, 138, 98, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (!s.dirty) {
        ctx.fillStyle = '#f2e4d0';
        ctx.fillRect(s.x - 28, s.y - 9, 9, 18);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(s.x - 25, s.y - 7, 2, 14);

        ctx.fillStyle = 'rgba(200, 232, 245, 0.72)';
        ctx.beginPath();
        ctx.arc(s.x + 20, s.y - 9, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e87a5d';
        ctx.beginPath();
        ctx.arc(s.x + 20, s.y - 10, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f4c152';
        ctx.beginPath();
        ctx.arc(s.x + 20, s.y - 10, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#4e2d18';
        ctx.font = '700 11px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(s.label, s.x, s.y + s.h / 2 + 18);
      } else {
        ctx.fillStyle = '#e2dbd3';
        ctx.beginPath();
        ctx.arc(s.x - 10, s.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a3978b';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#6e3a1d';
        ctx.beginPath();
        ctx.arc(s.x + 12, s.y - 5, 3.2, 0, Math.PI * 2);
        ctx.arc(s.x + 6, s.y + 8, 2.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#c0392b';
        ctx.font = '800 11px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SUJA', s.x, s.y + s.h / 2 + 18);
      }
    }

    drawTableDishes(ctx, game) {
      for (const c of game.customers) {
        if (c.state === 'eating' && c.seatId) {
          const seat = game.map.getStation(c.seatId);
          if (!seat) continue;
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.beginPath();
          ctx.arc(seat.x - 6, seat.y + 2, 13.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(seat.x - 7, seat.y, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#d4af37';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          this.drawRecipeIcon(ctx, c.desiredRecipeId, seat.x - 7, seat.y, 0.85);
          ctx.restore();
        }
      }
    }

    drawOrderCounter(ctx, s) {
      ctx.fillStyle = 'rgba(20, 10, 5, 0.28)';
      this.drawRoundedRect(ctx, s.x - s.w / 2 + 6, s.y - s.h / 2 + 9, s.w, s.h, 10);
      ctx.fill();

      const grad = ctx.createLinearGradient(s.x - s.w / 2, s.y, s.x + s.w / 2, s.y);
      grad.addColorStop(0, '#c0855a');
      grad.addColorStop(1, '#7a4626');
      ctx.fillStyle = grad;
      this.drawRoundedRect(ctx, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#4a2814';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      const glassGrad = ctx.createLinearGradient(s.x - 20, s.y - 50, s.x + 20, s.y + 50);
      glassGrad.addColorStop(0, 'rgba(240, 252, 255, 0.92)');
      glassGrad.addColorStop(1, 'rgba(195, 226, 242, 0.72)');
      ctx.fillStyle = glassGrad;
      this.drawRoundedRect(ctx, s.x - s.w / 2 + 6, s.y - s.h / 2 + 8, s.w - 12, s.h - 16, 6);
      ctx.fill();

      this.drawRecipeIcon(ctx, 'cupcake', s.x, s.y - 32, 0.8);
      this.drawRecipeIcon(ctx, 'macaron', s.x, s.y, 0.8);
      this.drawRecipeIcon(ctx, 'cheesecake', s.x, s.y + 32, 0.8);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(s.x - 16, s.y - 42);
      ctx.lineTo(s.x + 14, s.y - 20);
      ctx.moveTo(s.x - 14, s.y + 10);
      ctx.lineTo(s.x + 15, s.y + 32);
      ctx.stroke();

      ctx.fillStyle = '#5c3821';
      ctx.font = '700 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.dirty ? 'SUJO' : 'Vitrine', s.x, s.y + s.h / 2 + 16);
    }

    drawPassCounter(ctx, s) {
      ctx.fillStyle = 'rgba(20, 10, 5, 0.25)';
      this.drawRoundedRect(ctx, s.x - s.w / 2 + 5, s.y - s.h / 2 + 7, s.w, s.h, 8);
      ctx.fill();

      ctx.fillStyle = this.patterns.marble || '#f5efe6';
      this.drawRoundedRect(ctx, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 8);
      ctx.fill();
      ctx.strokeStyle = '#8b5e34';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      const lampGrad = ctx.createLinearGradient(s.x - 20, s.y, s.x + 20, s.y);
      lampGrad.addColorStop(0, 'rgba(255, 198, 92, 0.26)');
      lampGrad.addColorStop(0.5, 'rgba(255, 214, 120, 0.08)');
      lampGrad.addColorStop(1, 'rgba(255, 198, 92, 0.26)');
      ctx.fillStyle = lampGrad;
      ctx.fillRect(s.x - s.w / 2 + 2, s.y - s.h / 2 + 2, s.w - 4, s.h - 4);

      s.items.forEach((item, idx) => {
        const iy = s.y - s.h / 2 + 26 + idx * 29;
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.beginPath();
        ctx.arc(s.x + 1, iy + 2, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(s.x, iy, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        this.drawRecipeIcon(ctx, item.recipeId, s.x, iy, 0.85);
      });

      ctx.fillStyle = '#5a3a22';
      ctx.font = '700 10.5px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PASSAGEM', s.x, s.y + s.h / 2 + 16);
    }

    drawKitchenBench(ctx, s, game) {
      const bw = s.w;
      const bh = s.h;
      const bx = s.x - bw / 2;
      const by = s.y - bh / 2;

      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      this.drawRoundedRect(ctx, bx + 5, by + 8, bw, bh, 10);
      ctx.fill();

      const grad = ctx.createLinearGradient(bx, by, bx, by + bh);
      grad.addColorStop(0, '#d2dbe6');
      grad.addColorStop(0.5, '#adbacc');
      grad.addColorStop(1, '#8291a6');
      ctx.fillStyle = grad;
      this.drawRoundedRect(ctx, bx, by, bw, bh, 10);
      ctx.fill();
      ctx.strokeStyle = '#4a5568';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      const keys = Object.keys(DoceTurno.CONSTANTS.INGREDIENTS);
      const cols = 5;
      const slotW = (bw - 14) / cols;
      const slotH = (bh - 12) / 2;

      keys.forEach((key, idx) => {
        const ing = DoceTurno.CONSTANTS.INGREDIENTS[key];
        const qty = game.kitchenBench[key] || 0;
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const sx = bx + 7 + col * slotW + slotW / 2;
        const sy = by + 6 + row * slotH + slotH / 2;

        ctx.fillStyle = qty === 0 ? 'rgba(218, 68, 68, 0.94)' : 'rgba(255, 253, 249, 0.95)';
        this.drawRoundedRect(ctx, sx - slotW / 2 + 3, sy - slotH / 2 + 2.5, slotW - 6, slotH - 5, 6);
        ctx.fill();

        ctx.fillStyle = qty === 0 ? '#fff' : (qty <= 2 ? '#c0392b' : '#241914');
        ctx.font = '800 12.5px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${ing.icon} ${qty}`, sx, sy + 4.5);
      });

      ctx.fillStyle = '#3d342f';
      ctx.font = '700 11px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BANCADA DE INSUMOS', s.x, by - 7);
    }

    drawProductionStation(ctx, s) {
      const isWorking = s.activeJob && s.activeJob.progress < 1;

      // Sombra 3D
      ctx.fillStyle = 'rgba(18, 10, 6, 0.28)';
      this.drawRoundedRect(ctx, s.x - s.w / 2 + 6, s.y - s.h / 2 + 9, s.w, s.h, 12);
      ctx.fill();

      // Base frontal 3D
      ctx.fillStyle = '#2d2420';
      this.drawRoundedRect(ctx, s.x - s.w / 2, s.y - s.h / 2 + 5, s.w, s.h, 11);
      ctx.fill();

      if (s.type === 'espresso') {
        const grad = ctx.createLinearGradient(s.x - 44, s.y - 34, s.x + 44, s.y + 34);
        grad.addColorStop(0, '#8c6045');
        grad.addColorStop(0.5, '#593b29');
        grad.addColorStop(1, '#332016');
        ctx.fillStyle = grad;
        this.drawRoundedRect(ctx, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 11);
        ctx.fill();
        ctx.strokeStyle = '#21130d';
        ctx.lineWidth = 2;
        ctx.stroke();

        const chrome = ctx.createLinearGradient(s.x - 32, s.y - 25, s.x + 32, s.y - 5);
        chrome.addColorStop(0, '#eef2f6');
        chrome.addColorStop(0.5, '#b8c2cc');
        chrome.addColorStop(1, '#dce3ea');
        ctx.fillStyle = chrome;
        this.drawRoundedRect(ctx, s.x - 32, s.y - 25, 64, 20, 5);
        ctx.fill();

        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(s.x - 14, s.y - 15, 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c0392b';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(s.x - 14, s.y - 15);
        const angle = isWorking ? -0.2 + Math.sin(this.time * 12) * 0.45 : -1.4;
        ctx.lineTo(s.x - 14 + Math.cos(angle) * 5, s.y - 15 + Math.sin(angle) * 5);
        ctx.stroke();

        ctx.fillStyle = isWorking ? '#4ade80' : '#94a3b8';
        ctx.beginPath();
        ctx.arc(s.x + 18, s.y - 15, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#334155';
        this.drawRoundedRect(ctx, s.x - 28, s.y + 3, 56, 20, 5);
        ctx.fill();
        if (isWorking) {
          ctx.fillStyle = '#5c3317';
          ctx.fillRect(s.x - 2, s.y - 5, 4, 15);
        }
        ctx.fillStyle = '#fff';
        this.drawRoundedRect(ctx, s.x - 8, s.y + 6, 16, 13, 3.5);
        ctx.fill();
      } else if (s.type === 'mixer') {
        const grad = ctx.createLinearGradient(s.x, s.y - 34, s.x, s.y + 34);
        grad.addColorStop(0, '#e5ebf2');
        grad.addColorStop(1, '#9ba7b8');
        ctx.fillStyle = grad;
        this.drawRoundedRect(ctx, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 11);
        ctx.fill();
        ctx.strokeStyle = '#4a5568';
        ctx.lineWidth = 2;
        ctx.stroke();

        const bowl = ctx.createRadialGradient(s.x - 5, s.y, 3, s.x, s.y + 5, 20);
        bowl.addColorStop(0, '#ffffff');
        bowl.addColorStop(0.7, '#cbd5e1');
        bowl.addColorStop(1, '#94a3b8');
        ctx.fillStyle = bowl;
        ctx.beginPath();
        ctx.arc(s.x, s.y + 5, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = isWorking ? '#f7d996' : '#e2e8f0';
        ctx.beginPath();
        ctx.arc(s.x, s.y + 5, 14.5, 0, Math.PI * 2);
        ctx.fill();
        if (isWorking) {
          const rot = this.time * 15;
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(s.x + Math.cos(rot) * 11, s.y + 5 + Math.sin(rot) * 11);
          ctx.lineTo(s.x - Math.cos(rot) * 11, s.y + 5 - Math.sin(rot) * 11);
          ctx.stroke();
        }

        const redGrad = ctx.createLinearGradient(s.x, s.y - 26, s.x, s.y - 9);
        redGrad.addColorStop(0, '#ef6a66');
        redGrad.addColorStop(1, '#b8322e');
        ctx.fillStyle = redGrad;
        this.drawRoundedRect(ctx, s.x - 22, s.y - 26, 44, 16, 7);
        ctx.fill();
        ctx.strokeStyle = '#7a1f1c';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (s.type === 'assembly') {
        ctx.fillStyle = this.patterns.marble || '#f8f3ec';
        this.drawRoundedRect(ctx, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 11);
        ctx.fill();
        ctx.strokeStyle = '#8b7765';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        const boardGrad = ctx.createLinearGradient(s.x - 30, s.y - 18, s.x + 16, s.y + 18);
        boardGrad.addColorStop(0, '#d9a46c');
        boardGrad.addColorStop(1, '#a8703b');
        ctx.fillStyle = boardGrad;
        this.drawRoundedRect(ctx, s.x - 32, s.y - 19, 48, 38, 6);
        ctx.fill();
        ctx.strokeStyle = '#6e4520';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#e8c48e';
        this.drawRoundedRect(ctx, s.x + 22, s.y - 15, 10, 30, 3.5);
        ctx.fill();
        if (isWorking) {
          this.drawRecipeIcon(ctx, s.activeJob.recipeId, s.x - 8, s.y, 1.05);
        }
      } else if (s.type === 'oven') {
        if (isWorking) {
          const floorGlow = ctx.createRadialGradient(s.x, s.y + 38, 5, s.x, s.y + 38, 64);
          floorGlow.addColorStop(0, 'rgba(255, 140, 48, 0.36)');
          floorGlow.addColorStop(1, 'rgba(255, 140, 48, 0)');
          ctx.fillStyle = floorGlow;
          ctx.beginPath();
          ctx.arc(s.x, s.y + 38, 64, 0, Math.PI * 2);
          ctx.fill();
        }

        const grad = ctx.createLinearGradient(s.x, s.y - 34, s.x, s.y + 34);
        grad.addColorStop(0, '#525775');
        grad.addColorStop(1, '#26293b');
        ctx.fillStyle = grad;
        this.drawRoundedRect(ctx, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 11);
        ctx.fill();
        ctx.strokeStyle = '#181a26';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        [-28, -9, 9, 28].forEach((ox, idx) => {
          ctx.fillStyle = isWorking && idx === 1 ? '#f4c152' : '#cbd5e1';
          ctx.beginPath();
          ctx.arc(s.x + ox, s.y - 22, 4, 0, Math.PI * 2);
          ctx.fill();
        });

        const glowPulse = isWorking ? 0.86 + 0.14 * Math.sin(this.time * 10) : 0;
        if (isWorking) {
          const ovenFire = ctx.createLinearGradient(s.x, s.y - 10, s.x, s.y + 24);
          ovenFire.addColorStop(0, `rgba(255, 186, 82, ${glowPulse})`);
          ovenFire.addColorStop(1, `rgba(232, 92, 34, ${glowPulse})`);
          ctx.fillStyle = ovenFire;
        } else {
          ctx.fillStyle = '#191c29';
        }
        this.drawRoundedRect(ctx, s.x - 34, s.y - 10, 68, 34, 6);
        ctx.fill();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#e2e8f0';
        this.drawRoundedRect(ctx, s.x - 22, s.y - 14, 44, 3.5, 1.5);
        ctx.fill();
      }

      ctx.fillStyle = '#3a2b22';
      ctx.font = '700 11.5px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(s.label, s.x, s.y + s.h / 2 + 19);
    }

    drawCashier(ctx, s) {
      ctx.fillStyle = 'rgba(18, 10, 6, 0.28)';
      this.drawRoundedRect(ctx, s.x - s.w / 2 + 5, s.y - s.h / 2 + 8, s.w, s.h, 11);
      ctx.fill();

      const grad = ctx.createLinearGradient(s.x, s.y - s.h / 2, s.x, s.y + s.h / 2);
      grad.addColorStop(0, '#449468');
      grad.addColorStop(1, '#245238');
      ctx.fillStyle = grad;
      this.drawRoundedRect(ctx, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 11);
      ctx.fill();
      ctx.strokeStyle = '#153322';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = '#d8f8e4';
      this.drawRoundedRect(ctx, s.x - 30, s.y - 24, 60, 22, 5);
      ctx.fill();
      ctx.fillStyle = '#143d27';
      ctx.font = '800 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('R$', s.x, s.y - 8);

      ctx.fillStyle = '#173624';
      this.drawRoundedRect(ctx, s.x - 28, s.y + 6, 36, 17, 4);
      ctx.fill();

      const bellGrad = ctx.createRadialGradient(s.x + 22, s.y + 12, 1, s.x + 24, s.y + 14, 7.5);
      bellGrad.addColorStop(0, '#fff2b2');
      bellGrad.addColorStop(1, '#c99028');
      ctx.fillStyle = bellGrad;
      ctx.beginPath();
      ctx.arc(s.x + 24, s.y + 14, 7.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#243b2e';
      ctx.font = '700 11.5px Segoe UI, sans-serif';
      ctx.fillText('CAIXA', s.x, s.y + s.h / 2 + 18);
    }

    drawDepot(ctx, s, game) {
      const dw = s.w;
      const dh = s.h;
      const dx = s.x - dw / 2;
      const dy = s.y - dh / 2;

      ctx.fillStyle = 'rgba(18, 10, 6, 0.26)';
      this.drawRoundedRect(ctx, dx + 6, dy + 8, dw, dh, 12);
      ctx.fill();

      const grad = ctx.createLinearGradient(dx, dy, dx, dy + dh);
      grad.addColorStop(0, '#5a80a3');
      grad.addColorStop(1, '#36506b');
      ctx.fillStyle = grad;
      this.drawRoundedRect(ctx, dx, dy, dw, dh, 12);
      ctx.fill();
      ctx.strokeStyle = '#213447';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      ctx.fillStyle = '#fff6ea';
      ctx.font = '700 12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DEPÓSITO PRINCIPAL', s.x, dy + 22);

      const keys = Object.keys(DoceTurno.CONSTANTS.INGREDIENTS);
      keys.forEach((k, idx) => {
        const ing = DoceTurno.CONSTANTS.INGREDIENTS[k];
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const bx = dx + 16 + col * 100 + 44;
        const by = dy + 44 + row * 30;
        const qty = game.depotStock[k] || 0;

        ctx.fillStyle = qty === 0 ? 'rgba(218, 68, 68, 0.94)' : 'rgba(255, 253, 249, 0.95)';
        this.drawRoundedRect(ctx, bx - 44, by - 12, 88, 24, 6);
        ctx.fill();
        ctx.fillStyle = qty === 0 ? '#fff' : '#241914';
        ctx.font = '700 12.5px Segoe UI, sans-serif';
        ctx.fillText(`${ing.icon} ${qty}`, bx, by + 4.5);
      });
    }

    drawBreakArea(ctx, s) {
      ctx.fillStyle = 'rgba(94, 194, 140, 0.16)';
      this.drawRoundedRect(ctx, s.x - s.w / 2, s.y - s.h / 2, s.w, s.h, 16);
      ctx.fill();
      ctx.strokeStyle = '#5ec28c';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.fillStyle = 'rgba(20, 10, 5, 0.24)';
      this.drawRoundedRect(ctx, s.x - 66, s.y - 20, 136, 48, 12);
      ctx.fill();

      const sofaFrame = ctx.createLinearGradient(s.x, s.y - 24, s.x, s.y + 24);
      sofaFrame.addColorStop(0, '#7d4f32');
      sofaFrame.addColorStop(1, '#52311d');
      ctx.fillStyle = sofaFrame;
      this.drawRoundedRect(ctx, s.x - 68, s.y - 24, 136, 48, 12);
      ctx.fill();

      const cushion = ctx.createLinearGradient(s.x, s.y - 16, s.x, s.y + 14);
      cushion.addColorStop(0, '#d49d72');
      cushion.addColorStop(1, '#a86e46');
      ctx.fillStyle = cushion;
      this.drawRoundedRect(ctx, s.x - 58, s.y - 15, 54, 28, 8);
      ctx.fill();
      this.drawRoundedRect(ctx, s.x + 4, s.y - 15, 54, 28, 8);
      ctx.fill();

      ctx.fillStyle = '#1f4d35';
      ctx.font = '700 12px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('☕ SALA DE DESCANSO', s.x, s.y + s.h / 2 - 14);
    }

    drawKitchenTickets(ctx, game) {
      const startX = 925;
      const y = 602;
      ctx.save();
      ctx.fillStyle = 'rgba(30, 19, 14, 0.9)';
      this.drawRoundedRect(ctx, startX, y - 18, 410, 30, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 193, 82, 0.4)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = '#f4c152';
      ctx.font = '700 11.5px Segoe UI, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`COMANDAS (${game.orderQueue.length}):`, startX + 10, y + 1);

      game.orderQueue.slice(0, 7).forEach((ord, idx) => {
        const tx = startX + 132 + idx * 38;
        ctx.fillStyle = ord.inProgress ? 'rgba(244, 193, 82, 0.34)' : 'rgba(255, 255, 255, 0.14)';
        this.drawRoundedRect(ctx, tx - 15, y - 14, 32, 22, 5);
        ctx.fill();
        this.drawRecipeIcon(ctx, ord.recipeId, tx + 1, y - 3, 0.72);
      });
      ctx.restore();
    }

    /* ==================== CHARACTERS (SCALED FOR LARGE WORLD) ==================== */
    drawStaff(ctx, staff, idx, game) {
      if (staff.isOffSite && !staff.marketRun) {
        return;
      }

      if (staff.isOffSite && staff.marketRun) {
        ctx.save();
        const sx = game.map.exit.x;
        const sy = game.map.exit.y - 34 - idx * 26;
        ctx.fillStyle = 'rgba(34, 62, 88, 0.94)';
        this.drawRoundedRect(ctx, sx - 82, sy - 13, 164, 24, 8);
        ctx.fill();
        ctx.strokeStyle = '#65b5e8';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = '700 11.5px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`🛒 ${staff.name} (${Math.ceil(Math.max(0, staff.marketRun.timer))}s)`, sx, sy + 4);
        ctx.restore();
        return;
      }

      const isPossessed = game.possessedStaffId === staff.id;
      const isMoving = Math.hypot(staff.vx, staff.vy) > 5;
      const bob = isMoving ? Math.sin(staff.walkPhase) * 3 : Math.sin(this.time * 2.2 + idx) * 0.7;
      const stride = isMoving ? Math.sin(staff.walkPhase) * 5 : 0;
      const roleCfg = DoceTurno.CONSTANTS.ROLES[staff.role] || DoceTurno.CONSTANTS.ROLES.allrounder;

      ctx.save();
      ctx.translate(staff.x, staff.y);
      ctx.scale(1.16, 1.16);

      if (isPossessed) {
        const pulse = 25 + Math.sin(this.time * 7) * 3.5;
        const glow = ctx.createRadialGradient(0, 4, 8, 0, 4, pulse + 9);
        glow.addColorStop(0, 'rgba(244, 193, 82, 0.44)');
        glow.addColorStop(1, 'rgba(244, 193, 82, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 4, pulse + 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 4, pulse, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#f4c152';
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(18, 10, 5, 0.32)';
      ctx.beginPath();
      ctx.ellipse(0, 16, 15.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#331e14';
      ctx.beginPath();
      ctx.ellipse(-5, 14 + stride * 0.35, 4.3, 2.8, 0, 0, Math.PI * 2);
      ctx.ellipse(5, 14 - stride * 0.35, 4.3, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = staff.skinColor;
      ctx.strokeStyle = '#241914';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(-12.5, 4 + bob + stride * 0.45, 4.2, 0, Math.PI * 2);
      ctx.arc(12.5, 4 + bob - stride * 0.45, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fff9f2';
      this.drawRoundedRect(ctx, -11, -5 + bob, 22, 10, 5);
      ctx.fill();

      const apronGrad = ctx.createLinearGradient(-12, -3 + bob, 12, 16 + bob);
      apronGrad.addColorStop(0, roleCfg.color);
      apronGrad.addColorStop(1, roleCfg.apron);
      ctx.fillStyle = apronGrad;
      this.drawRoundedRect(ctx, -12.5, -2 + bob, 25, 18.5, 8);
      ctx.fill();
      ctx.strokeStyle = '#241914';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.30)';
      this.drawRoundedRect(ctx, -6, 6 + bob, 12, 6, 2.5);
      ctx.fill();

      const headGrad = ctx.createRadialGradient(-3, -14 + bob, 2, 0, -11 + bob, 12);
      headGrad.addColorStop(0, '#fff2e6');
      headGrad.addColorStop(0.28, staff.skinColor);
      headGrad.addColorStop(1, staff.skinColor);
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.arc(0, -11 + bob, 11.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(235, 118, 118, 0.36)';
      ctx.beginPath();
      ctx.arc(-6, -8 + bob, 2.3, 0, Math.PI * 2);
      ctx.arc(6, -8 + bob, 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = staff.hairColor;
      ctx.beginPath();
      ctx.arc(0, -14 + bob, 11.4, Math.PI, Math.PI * 2);
      ctx.fill();

      if (staff.role === 'baker') {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-5.2, -24 + bob, 5.2, 0, Math.PI * 2);
        ctx.arc(0, -27.5 + bob, 6.4, 0, Math.PI * 2);
        ctx.arc(5.2, -24 + bob, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (staff.role === 'waiter') {
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(-4.5, -1 + bob);
        ctx.lineTo(4.5, 3 + bob);
        ctx.lineTo(4.5, -1 + bob);
        ctx.lineTo(-4.5, 3 + bob);
        ctx.closePath();
        ctx.fill();
      } else if (staff.role === 'cashier') {
        ctx.fillStyle = '#257a4e';
        ctx.beginPath();
        ctx.ellipse(staff.facing * 3, -19.5 + bob, 9.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (staff.role === 'stocker') {
        ctx.fillStyle = '#2e7cb3';
        ctx.beginPath();
        ctx.arc(0, -18 + bob, 8.8, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(staff.facing > 0 ? 0 : -11, -19 + bob, 11, 3);
      }

      if (staff.state === 'resting') {
        ctx.strokeStyle = '#241914';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(-3.5, -10 + bob, 2.2, 0.2, Math.PI - 0.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(3.5, -10 + bob, 2.2, 0.2, Math.PI - 0.2);
        ctx.stroke();
        ctx.fillStyle = '#65b5e8';
        ctx.font = '700 10px Segoe UI, sans-serif';
        ctx.fillText('Zzz', 13, -22 + Math.sin(this.time * 3) * 3);
      } else {
        ctx.fillStyle = '#241914';
        ctx.beginPath();
        ctx.arc(-3.6 + staff.facing * 1.4, -10 + bob, 1.8, 0, Math.PI * 2);
        ctx.arc(3.6 + staff.facing * 1.4, -10 + bob, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-4.1 + staff.facing * 1.4, -10.6 + bob, 0.6, 0, Math.PI * 2);
        ctx.arc(3.1 + staff.facing * 1.4, -10.6 + bob, 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#5c3424';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(staff.facing * 1.2, -7.2 + bob, 2.6, 0.15, Math.PI - 0.15);
        ctx.stroke();
      }

      if (staff.energy / staff.maxEnergy < 0.3) {
        ctx.fillStyle = '#65b5e8';
        ctx.beginPath();
        ctx.arc(10, -14 + bob, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      staff.carrying.forEach((item, cIdx) => {
        const ix = (cIdx === 0 ? 16 : -16) * staff.facing;
        const iy = 2 + bob;
        if (item.kind === 'crate') {
          ctx.fillStyle = '#c58f55';
          this.drawRoundedRect(ctx, ix - 9, iy - 8, 18, 16, 3);
          ctx.fill();
          ctx.strokeStyle = '#5c3d1e';
          ctx.stroke();
          ctx.font = '11px Segoe UI Emoji, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(DoceTurno.CONSTANTS.INGREDIENTS[item.ingredient].icon, ix, iy + 4);
        } else {
          ctx.fillStyle = item.kind === 'dish' ? '#e2e8f0' : '#f5deb3';
          ctx.beginPath();
          ctx.arc(ix, iy, 11.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#64748b';
          ctx.lineWidth = 1.3;
          ctx.stroke();
          this.drawRecipeIcon(ctx, item.recipeId, ix, iy, 0.72);
        }
      });

      const energyRatio = staff.energy / staff.maxEnergy;
      if (energyRatio < 0.45) {
        ctx.fillStyle = 'rgba(20, 14, 10, 0.82)';
        this.drawRoundedRect(ctx, -16, -33, 32, 4.5, 2);
        ctx.fill();
        ctx.fillStyle = energyRatio < 0.2 ? '#e45757' : '#f4c152';
        ctx.fillRect(-15, -32, 30 * energyRatio, 2.5);
      }

      ctx.fillStyle = isPossessed ? '#f4c152' : 'rgba(28, 18, 13, 0.92)';
      this.drawRoundedRect(ctx, -33, 19, 66, 16, 6);
      ctx.fill();
      ctx.fillStyle = isPossessed ? '#241914' : '#fff6ea';
      ctx.font = '700 9.5px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`[${idx + 1}] ${staff.name}`, 0, 30);

      if (staff.schedulePhase === 'lunch') {
        ctx.fillStyle = 'rgba(42, 28, 20, 0.92)';
        this.drawRoundedRect(ctx, -38, -46, 76, 18, 7);
        ctx.fill();
        ctx.strokeStyle = '#f4c152';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#fff5e6';
        ctx.font = '700 9.5px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🍽️ Almoço', 0, -34);
      }

      if (staff.alertText) {
        ctx.fillStyle = 'rgba(218, 68, 68, 0.95)';
        this.drawRoundedRect(ctx, -64, -51, 128, 19, 7);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '700 10px Segoe UI, sans-serif';
        ctx.fillText(staff.alertText, 0, -38);
      }

      ctx.restore();
    }

    drawCustomer(ctx, cust) {
      const bob = Math.sin(cust.walkPhase) * 2.4;
      const ratio = cust.patience / cust.maxPatience;
      const isAngry = cust.state === 'leaving_angry' || (ratio < 0.25 && cust.state !== 'eating' && cust.state !== 'leaving_happy');

      ctx.save();
      ctx.translate(cust.x, cust.y);
      ctx.scale(1.16, 1.16);

      ctx.fillStyle = 'rgba(18, 10, 5, 0.26)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 13.5, 5.8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = cust.shirtColor;
      this.drawRoundedRect(ctx, -11.5, -3 + bob, 23, 18, 7.5);
      ctx.fill();
      ctx.strokeStyle = '#241914';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(0, -2 + bob, 4.5, 0, Math.PI);
      ctx.fill();

      ctx.fillStyle = isAngry ? '#f29f8f' : cust.skinColor;
      ctx.beginPath();
      ctx.arc(0, -10 + bob, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cust.hairColor;
      ctx.beginPath();
      ctx.arc(0, -13 + bob, 10.3, Math.PI, Math.PI * 2);
      ctx.fill();

      if (cust.state === 'eating' || cust.state === 'leaving_happy') {
        ctx.strokeStyle = '#241914';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(-3.2, -9.5 + bob, 2, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(3.2, -9.5 + bob, 2, Math.PI, 0);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -6.5 + bob, 2.8, 0.1, Math.PI - 0.1);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#241914';
        ctx.beginPath();
        ctx.arc(-3.2, -9.5 + bob, 1.6, 0, Math.PI * 2);
        ctx.arc(3.2, -9.5 + bob, 1.6, 0, Math.PI * 2);
        ctx.fill();

        if (isAngry) {
          ctx.strokeStyle = '#7a1c1c';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(-6, -13 + bob);
          ctx.lineTo(-1, -11 + bob);
          ctx.moveTo(6, -13 + bob);
          ctx.lineTo(1, -11 + bob);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, -5 + bob, 2.4, Math.PI + 0.3, -0.3);
          ctx.stroke();
        } else if (ratio < 0.5) {
          ctx.strokeStyle = '#4a2e20';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(-2.5, -6.5 + bob);
          ctx.lineTo(2.5, -6.5 + bob);
          ctx.stroke();
        } else {
          ctx.strokeStyle = '#4a2e20';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, -7.2 + bob, 2.4, 0.15, Math.PI - 0.15);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    drawCustomerOverlays(ctx, game) {
      for (const cust of game.customers) {
        ctx.save();
        ctx.translate(cust.x, cust.y);

        if (['queued', 'waiting_order', 'waiting_food', 'waiting_pay', 'walking_to_cashier'].includes(cust.state)) {
          const ratio = DoceTurno.clamp(cust.patience / cust.maxPatience, 0, 1);
          const bw = 42;
          const bh = 6.5;
          ctx.fillStyle = 'rgba(20, 14, 10, 0.85)';
          this.drawRoundedRect(ctx, -bw / 2 - 1, -35, bw + 2, bh + 2, 3);
          ctx.fill();

          ctx.fillStyle = ratio > 0.5 ? '#5ec28c' : (ratio > 0.25 ? '#f4c152' : '#e45757');
          this.drawRoundedRect(ctx, -bw / 2, -34, Math.max(2, bw * ratio), bh, 2);
          ctx.fill();
        }

        // Progresso realista de anotação de pedido!
        if (cust.state === 'waiting_order' && cust.orderProgress > 0) {
          this.drawCircularProgress(ctx, 26, -64, 15, cust.orderProgress, '#65b5e8', null);
        }

        if (cust.state === 'waiting_order' || cust.state === 'waiting_food') {
          this.drawThoughtBubble(ctx, 0, -66, cust.desiredRecipeId, cust.state === 'waiting_order' ? '?' : null);
        } else if (cust.state === 'eating') {
          ctx.font = '18px Segoe UI Emoji, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('😋', 0, -40);
        } else if (cust.state === 'waiting_pay') {
          this.drawSimpleBubble(ctx, 0, -62, '💳', '#5ec28c');
        } else if (cust.state === 'leaving_angry') {
          this.drawSimpleBubble(ctx, 0, -60, '😡!', '#e45757');
        } else if (cust.state === 'leaving_happy') {
          ctx.font = '18px Segoe UI Emoji, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('💛', 0, -40);
        }

        ctx.restore();
      }
    }

    drawThoughtBubble(ctx, x, y, recipeId, badgeText) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.beginPath();
      ctx.arc(x + 2, y + 3, 21.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fffdf9';
      ctx.strokeStyle = '#6b4532';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 21.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x - 5, y + 24, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      this.drawRecipeIcon(ctx, recipeId, x, y, 1.12);

      if (badgeText) {
        ctx.fillStyle = '#e87a5d';
        ctx.beginPath();
        ctx.arc(x + 16, y - 15, 9.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.font = '800 11.5px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(badgeText, x + 16, y - 11);
      }
      ctx.restore();
    }

    drawSimpleBubble(ctx, x, y, text, borderColor) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      ctx.beginPath();
      ctx.arc(x + 2, y + 2.5, 19, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fffdf9';
      ctx.strokeStyle = borderColor || '#5c3d2e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(x, y, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#241914';
      ctx.font = '700 15.5px Segoe UI Emoji, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(text, x, y + 6);
      ctx.restore();
    }

    /* ==================== 9 ARTISANAL RECIPE ICONS ==================== */
    drawRecipeIcon(ctx, recipeId, x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(scale || 1, scale || 1);

      if (recipeId === 'espresso') {
        ctx.fillStyle = '#fff';
        ctx.strokeStyle = '#4a3728';
        ctx.lineWidth = 1.6;
        this.drawRoundedRect(ctx, -7, -4, 13, 11, 3);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(6.5, 1, 3.5, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(-5.5, -2.5, 10, 4);
      } else if (recipeId === 'cappuccino') {
        ctx.fillStyle = '#d4a373';
        ctx.strokeStyle = '#6f4e37';
        ctx.lineWidth = 1.5;
        this.drawRoundedRect(ctx, -7, -3, 13, 10, 3.5);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(6.5, 1.5, 3.3, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
        ctx.fillStyle = '#fff9f0';
        ctx.beginPath();
        ctx.ellipse(-0.5, -3.5, 6.5, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (recipeId === 'cupcake') {
        ctx.fillStyle = '#e0a96d';
        ctx.beginPath();
        ctx.moveTo(-7, 1);
        ctx.lineTo(7, 1);
        ctx.lineTo(5, 9);
        ctx.lineTo(-5, 9);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f78fb3';
        ctx.beginPath();
        ctx.arc(0, -1, 8, Math.PI, 0);
        ctx.arc(-4, 0, 4, 0, Math.PI * 2);
        ctx.arc(4, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e55039';
        ctx.beginPath();
        ctx.arc(0, -8, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (recipeId === 'brownie') {
        ctx.fillStyle = '#4e2a1e';
        ctx.strokeStyle = '#2b150e';
        ctx.lineWidth = 1.4;
        this.drawRoundedRect(ctx, -8, -5, 16, 13, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#7b432c';
        ctx.beginPath();
        ctx.ellipse(0, -4, 6.5, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0b06a';
        ctx.beginPath();
        ctx.arc(0, -4.5, 2.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (recipeId === 'croissant') {
        ctx.fillStyle = '#e29e4c';
        ctx.strokeStyle = '#9c5f21';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 1, 9.5, 5.5, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#5c3317';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-4, -3);
        ctx.lineTo(-2, 5);
        ctx.moveTo(2, -4);
        ctx.lineTo(4, 5);
        ctx.stroke();
      } else if (recipeId === 'pudding') {
        ctx.fillStyle = '#f5cd79';
        ctx.strokeStyle = '#b86b24';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-8, 7);
        ctx.lineTo(8, 7);
        ctx.lineTo(5.5, -5);
        ctx.lineTo(-5.5, -5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#a35116';
        ctx.beginPath();
        ctx.ellipse(0, -5, 5.8, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (recipeId === 'macaron') {
        ctx.fillStyle = '#93c572';
        ctx.strokeStyle = '#537d3a';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.ellipse(0, -4, 9, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff8e7';
        this.drawRoundedRect(ctx, -8.5, -1, 17, 4, 2);
        ctx.fill();
        ctx.fillStyle = '#93c572';
        ctx.beginPath();
        ctx.ellipse(0, 5, 9, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (recipeId === 'tart') {
        ctx.fillStyle = '#e5b97d';
        ctx.beginPath();
        ctx.ellipse(0, 3, 10, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#a47148';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#fff5e4';
        ctx.beginPath();
        ctx.ellipse(0, 1, 8, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e63946';
        ctx.beginPath();
        ctx.arc(-3.5, 0, 2.7, 0, Math.PI * 2);
        ctx.arc(3.5, 0, 2.7, 0, Math.PI * 2);
        ctx.arc(0, -2.5, 2.9, 0, Math.PI * 2);
        ctx.fill();
      } else if (recipeId === 'cheesecake') {
        ctx.fillStyle = '#d4a373';
        ctx.beginPath();
        ctx.moveTo(-9, 6);
        ctx.lineTo(9, 6);
        ctx.lineTo(9, 9);
        ctx.lineTo(-9, 9);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff5d9';
        ctx.strokeStyle = '#c4a678';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-9, 6);
        ctx.lineTo(9, 6);
        ctx.lineTo(6, -6);
        ctx.lineTo(-7, -2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#d63031';
        ctx.beginPath();
        ctx.moveTo(-7, -2);
        ctx.lineTo(6, -6);
        ctx.lineTo(7, -2);
        ctx.lineTo(-6, 1);
        ctx.closePath();
        ctx.fill();
      }

      ctx.restore();
    }

    drawParticles(ctx, game) {
      if (!game.particles || !game.particles.length) return;
      ctx.save();
      for (const p of game.particles) {
        const alpha = DoceTurno.clamp(p.life / p.maxLife, 0, 1);
        ctx.globalAlpha = alpha;
        if (p.kind === 'steam') {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1.5 - alpha * 0.45), 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'heart') {
          ctx.font = '14px Segoe UI Emoji, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('💗', p.x, p.y);
        } else if (p.kind === 'coin') {
          ctx.fillStyle = '#f4c152';
          ctx.strokeStyle = '#9c6f19';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawDaylightAndWeather(ctx, game, W, H) {
      ctx.save();
      if (game.dayInfo && game.dayInfo.weather && game.dayInfo.weather.id === 'rainy') {
        ctx.strokeStyle = 'rgba(165, 212, 245, 0.24)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 42; i++) {
          const rx = ((i * 97 + this.time * 140) % W);
          const ry = ((i * 61 + this.time * 320) % H);
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 5, ry + 14);
          ctx.stroke();
        }
      }

      if (game.phase === 'shift') {
        const ratio = DoceTurno.clamp(game.shiftElapsed / DoceTurno.CONSTANTS.SHIFT_DURATION_REAL_SEC, 0, 1);
        if (ratio < 0.22) {
          const a = (1 - ratio / 0.22) * 0.08;
          ctx.fillStyle = `rgba(255, 224, 158, ${a.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        } else if (ratio > 0.66) {
          const a = ((ratio - 0.66) / 0.34) * 0.15;
          ctx.fillStyle = `rgba(218, 108, 56, ${a.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.44, W / 2, H / 2, W * 0.68);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(14, 8, 5, 0.28)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    drawStationOverlays(ctx, game) {
      const possessed = game.getPossessedStaff();

      for (const s of game.map.stations) {
        if (s.activeJob) {
          const job = s.activeJob;
          const isPlayerNear = possessed && DoceTurno.dist(possessed.x, possessed.y, s.x, s.y) < 118;
          if (job.progress >= 1) {
            const bounce = Math.sin(this.time * 9) * 3.5;
            ctx.save();
            ctx.fillStyle = '#5ec28c';
            ctx.beginPath();
            ctx.arc(s.x, s.y - 46 + bounce, 17, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2.4;
            ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.font = '800 16px Segoe UI, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('✓', s.x, s.y - 40 + bounce);
            ctx.restore();
          } else {
            this.drawCircularProgress(
              ctx,
              s.x,
              s.y - 46,
              19,
              job.progress,
              '#f4c152',
              isPlayerNear && !job.qteUsed ? { start: job.qteStart, end: job.qteEnd } : null
            );
            if (isPlayerNear && !job.qteUsed && job.progress >= job.qteStart && job.progress <= job.qteEnd) {
              ctx.save();
              ctx.fillStyle = '#f4c152';
              ctx.font = '800 12.5px Segoe UI, sans-serif';
              ctx.textAlign = 'center';
              ctx.strokeStyle = '#241711';
              ctx.lineWidth = 3.5;
              ctx.strokeText('⚡ ESPAÇO!', s.x, s.y - 72);
              ctx.fillText('⚡ ESPAÇO!', s.x, s.y - 72);
              ctx.restore();
            }
          }
        }

        if (s.type === 'cashier' && s.progress > 0) {
          this.drawCircularProgress(ctx, s.x, s.y - 46, 18, s.progress, '#5ec28c', null);
        }

        if ((s.type === 'table' || s.type === 'counter_seat') && s.dirty && s.cleanProgress > 0) {
          this.drawCircularProgress(ctx, s.x, s.y - 42, 17, s.cleanProgress, '#65b5e8', null);
        }
      }
    }

    drawCircularProgress(ctx, x, y, radius, progress, color, qteRange) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, radius + 3.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(24, 15, 11, 0.9)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = 5;
      ctx.stroke();

      if (qteRange) {
        const a1 = -Math.PI / 2 + qteRange.start * Math.PI * 2;
        const a2 = -Math.PI / 2 + qteRange.end * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x, y, radius, a1, a2);
        ctx.strokeStyle = 'rgba(244, 193, 82, 0.95)';
        ctx.lineWidth = 7.5;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
      ctx.strokeStyle = color || '#f4c152';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = '700 10px Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(Math.round(progress * 100) + '%', x, y + 3.5);
      ctx.restore();
    }

    drawFloatingTexts(ctx, game) {
      ctx.save();
      for (const ft of game.floatingTexts) {
        ctx.globalAlpha = DoceTurno.clamp(ft.life / ft.maxLife, 0, 1);
        ctx.font = '800 15.5px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = 'rgba(20, 12, 8, 0.92)';
        ctx.lineWidth = 3.5;
        ctx.strokeText(ft.text, ft.x, ft.y);
        ctx.fillStyle = ft.color || '#fff6ea';
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.restore();
    }
  }

  DoceTurno.Renderer = Renderer;
})(window);
