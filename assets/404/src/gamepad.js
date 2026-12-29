// Copyright (c) 2014 The Chromium Authors. All rights reserved.
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.
//
// Based on the original Chromium T-Rex Runner (extracted by @liuwayong).
// Modified and extended version (c) 2026 vndmtrx — all modifications
// (combat system, HUD, power-ups, Web Audio SFX, localStorage) by vndmtrx.

/**
 * Leitura de Gamepad via Gamepad API.
 * Mapeia pulo, abaixar, defender e atacar com detecção de borda.
 */
const prevButtons = {
    jump: false,
    duck: false,
    defend: false,
    attack: false
};

function isPressed(button) {
    return Boolean(button && (button.pressed || button.value > 0.5));
}

export function pollGamepadState({ onJump, onDuckStart, onDuckEnd, onDefend, onAttack }) {
    if (!navigator || typeof navigator.getGamepads !== 'function') {
        return;
    }

    const gamepads = navigator.getGamepads();
    const gp = gamepads && Array.from(gamepads).find((pad) => pad && pad.connected);
    if (!gp) {
        return;
    }

    const buttons = gp.buttons || [];
    const axes = gp.axes || [];

    const jumpNow = isPressed(buttons[0]) || isPressed(buttons[12]) || (axes[1] !== undefined && axes[1] < -0.5);
    const duckNow = isPressed(buttons[1]) || isPressed(buttons[13]) || (axes[1] !== undefined && axes[1] > 0.5);
    const defendNow = isPressed(buttons[2]) || isPressed(buttons[4]) || isPressed(buttons[14]);
    const attackNow = isPressed(buttons[3]) || isPressed(buttons[5]) || isPressed(buttons[15]);

    if (jumpNow && !prevButtons.jump && typeof onJump === 'function') {
        onJump();
    }
    if (duckNow && !prevButtons.duck && typeof onDuckStart === 'function') {
        onDuckStart();
    } else if (!duckNow && prevButtons.duck && typeof onDuckEnd === 'function') {
        onDuckEnd();
    }
    if (defendNow && !prevButtons.defend && typeof onDefend === 'function') {
        onDefend();
    }
    if (attackNow && !prevButtons.attack && typeof onAttack === 'function') {
        onAttack();
    }

    prevButtons.jump = jumpNow;
    prevButtons.duck = duckNow;
    prevButtons.defend = defendNow;
    prevButtons.attack = attackNow;
}
