(function (global) {
  'use strict';

  const DoceTurno = (global.DoceTurno = global.DoceTurno || {});

  window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    const game = new DoceTurno.GameLoop(canvas);
    global.__doceTurno = game;

    // Clique no Canvas para assumir controle de personagens
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      game.handleCanvasClick(x, y);
    });

    // Controles de teclado
    window.addEventListener('keydown', (e) => {
      const titleOverlay = document.getElementById('screen-title');
      const isMenuOpen = titleOverlay && !titleOverlay.classList.contains('hidden');
      if (isMenuOpen) {
        if (e.key === 'Escape' && game.phase !== 'title' && game.phase !== 'gameover') {
          game.ui.resumeFromMenu();
        }
        return;
      }

      const marketModal = document.getElementById('modal-market');
      if (marketModal && !marketModal.classList.contains('hidden')) {
        if (e.key === 'Escape') game.ui.closeMarketModal();
        return;
      }

      if (game.phase !== 'shift') return;

      const key = e.key.toLowerCase();

      if (key === 'w' || e.key === 'ArrowUp') { game.input.up = true; e.preventDefault(); }
      if (key === 's' || e.key === 'ArrowDown') { game.input.down = true; e.preventDefault(); }
      if (key === 'a' || e.key === 'ArrowLeft') { game.input.left = true; e.preventDefault(); }
      if (key === 'd' || e.key === 'ArrowRight') { game.input.right = true; e.preventDefault(); }

      // Interagir / QTE Turbo
      if (e.code === 'Space' || key === 'e') {
        e.preventDefault();
        if (!game.paused) {
          const possessed = game.getPossessedStaff();
          if (possessed) possessed.triggerManualInteract(game);
        }
      }

      // Soltar controle para IA
      if (e.key === 'Escape') {
        game.releasePossession();
      }

      // Pausar
      if (key === 'p') {
        game.togglePause();
      }

      // Alternar câmera (Auto / Aproximada / Panorâmica)
      if (key === 'c') {
        game.cycleCameraMode();
      }

      // Atalhos 1..6 para assumir controle
      if (/^[1-6]$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        if (game.staff[idx]) {
          game.togglePossessStaff(game.staff[idx].id);
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      if (key === 'w' || e.key === 'ArrowUp') game.input.up = false;
      if (key === 's' || e.key === 'ArrowDown') game.input.down = false;
      if (key === 'a' || e.key === 'ArrowLeft') game.input.left = false;
      if (key === 'd' || e.key === 'ArrowRight') game.input.right = false;
    });

    window.addEventListener('blur', () => {
      game.input.up = false;
      game.input.down = false;
      game.input.left = false;
      game.input.right = false;
    });
  });
})(window);
