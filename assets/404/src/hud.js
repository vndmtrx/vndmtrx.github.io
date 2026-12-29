// Copyright (c) 2014 The Chromium Authors. All rights reserved.
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.
//
// Based on the original Chromium T-Rex Runner (extracted by @liuwayong).
// Modified and extended version (c) 2026 vndmtrx — all modifications
// (combat system, HUD, power-ups, Web Audio SFX, localStorage) by vndmtrx.

import { HUD_ITEMS } from './constants.js';

/**
 * Desenha o HUD de habilidades (Q, W, E, R) no canto superior esquerdo do canvas.
 */
export function drawHud(ctx, state, drawArmoryIcon, clearBg = false) {
    ctx.save();
    if (clearBg) {
        ctx.clearRect(0, 0, 160, 40);
    }
    ctx.font = 'bold 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'top';

    for (let h = 0; h < HUD_ITEMS.length; h++) {
        const item = HUD_ITEMS[h];
        const hx = 10 + h * 32;
        const hy = 7;
        const count = state.inventory[item.id] || 0;
        const onCooldown =
            (item.id === 'shield' && (state.shieldCooldown > 0 || state.shieldTimer > 0)) ||
            (item.id === 'ghost' && (state.ghostCooldown > 0 || state.ghostTimer > 0)) ||
            (item.id === 'sword' && state.meleeCooldown > 0) ||
            (item.id === 'magic' && state.rangedCooldown > 0);

        ctx.save();
        ctx.globalAlpha = (count > 0 && !onCooldown) ? 1 : 0.3;
        ctx.fillText(item.label, hx, hy);
        drawArmoryIcon(ctx, item.id, hx + 6, hy + 5, 14);
        ctx.fillText(String(count), hx + 20, hy + 15);
        if (state.equippedWeaponKey === item.id || state.equippedDefense === item.id) {
            ctx.fillRect(hx, hy + 25, 26, 2);
        }
        ctx.restore();
    }

    ctx.restore();
}

/**
 * Verifica se um toque/clique no canvas atingiu um dos ícones Q W E R do HUD.
 * Retorna true se um item foi selecionado (evitando que o toque dispare pulo).
 */
export function handleHudTouch(canvas, clientX, clientY, onSelect) {
    if (!canvas || typeof onSelect !== 'function') {
        return false;
    }

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
        return false;
    }

    // Coordenadas lógicas do canvas (alinhadas com Runner.updateCanvasScaling)
    const logicalWidth = parseFloat(canvas.style.width) ||
        (canvas.width / (Math.floor(window.devicePixelRatio) || 1)) || 600;
    const logicalHeight = parseFloat(canvas.style.height) || 185;
    const scaleX = logicalWidth / rect.width;
    const scaleY = logicalHeight / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    if (y < 0 || y > 50) {
        return false;
    }

    for (let h = 0; h < HUD_ITEMS.length; h++) {
        const hx = 10 + h * 32;
        if (x >= hx - 4 && x <= hx + 28) {
            onSelect(HUD_ITEMS[h].id);
            return true;
        }
    }

    return false;
}

/**
 * Cria botões discretos na tela para Defender (←) e Atacar (→) em dispositivos touch.
 */
export function createMobileControls(containerEl, { onDefend, onAttack }) {
    if (!containerEl || containerEl.querySelector('.mobile-combat-controls')) {
        return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'mobile-combat-controls';
    wrapper.setAttribute('aria-label', 'Controles de combate');

    const defendBtn = document.createElement('button');
    defendBtn.type = 'button';
    defendBtn.className = 'mobile-combat-btn mobile-defend-btn';
    defendBtn.setAttribute('aria-label', 'Defender');
    defendBtn.textContent = '←';

    const attackBtn = document.createElement('button');
    attackBtn.type = 'button';
    attackBtn.className = 'mobile-combat-btn mobile-attack-btn';
    attackBtn.setAttribute('aria-label', 'Atacar');
    attackBtn.textContent = '→';

    const bindAction = (btn, handler) => {
        const trigger = (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (typeof handler === 'function') {
                handler();
            }
        };
        btn.addEventListener('touchstart', trigger, { passive: false });
        btn.addEventListener('mousedown', trigger);
    };

    bindAction(defendBtn, onDefend);
    bindAction(attackBtn, onAttack);

    wrapper.appendChild(defendBtn);
    wrapper.appendChild(attackBtn);
    containerEl.appendChild(wrapper);
}

/**
 * Anuncia mensagens para leitores de tela via região aria-live.
 */
export function announce(message) {
    const el = document.getElementById('sr-announcer');
    if (!el || !message) {
        return;
    }
    el.textContent = '';
    setTimeout(() => {
        el.textContent = message;
    }, 20);
}
