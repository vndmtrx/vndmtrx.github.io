// Copyright (c) 2014 The Chromium Authors. All rights reserved.
// Use of this source code is governed by a BSD-style license that can be
// found in the LICENSE file.
//
// Based on the original Chromium T-Rex Runner (extracted by @liuwayong).
// Modified and extended version (c) 2026 vndmtrx — all modifications
// (combat system, HUD, power-ups, Web Audio SFX, localStorage) by vndmtrx.

const VALID_SFX_TYPES = new Set([
    'jump',
    'duck',
    'sword',
    'magic',
    'shield',
    'ghost',
    'pickup',
    'score',
    'gameover',
    'restart'
]);

/**
 * Sintetizador de efeitos sonoros via Web Audio API.
 * Não depende de arquivos .mp3 externos.
 */
export function playSynthSfx(audioContext, type) {
    if (!audioContext || !VALID_SFX_TYPES.has(type)) {
        return;
    }

    if (audioContext.state === 'suspended') {
        audioContext.resume().catch(() => {});
    }

    try {
        const now = audioContext.currentTime;
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.connect(gain);
        gain.connect(audioContext.destination);

        switch (type) {
            case 'jump': {
                osc.type = 'square';
                osc.frequency.setValueAtTime(220, now);
                osc.frequency.exponentialRampToValueAtTime(480, now + 0.08);
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
                osc.start(now);
                osc.stop(now + 0.09);
                break;
            }
            case 'duck': {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(180, now);
                osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);
                gain.gain.setValueAtTime(0.06, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
                osc.start(now);
                osc.stop(now + 0.065);
                break;
            }
            case 'sword': {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(520, now);
                osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);
                gain.gain.setValueAtTime(0.11, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
                osc.start(now);
                osc.stop(now + 0.13);
                break;
            }
            case 'magic': {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(340, now);
                osc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
                gain.gain.setValueAtTime(0.1, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
                osc.start(now);
                osc.stop(now + 0.17);
                break;
            }
            case 'shield': {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(260, now);
                osc.frequency.linearRampToValueAtTime(390, now + 0.14);
                gain.gain.setValueAtTime(0.1, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
                osc.start(now);
                osc.stop(now + 0.16);
                break;
            }
            case 'ghost': {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(600, now);
                osc.frequency.exponentialRampToValueAtTime(240, now + 0.22);
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
                osc.start(now);
                osc.stop(now + 0.23);
                break;
            }
            case 'pickup': {
                osc.type = 'square';
                osc.frequency.setValueAtTime(523.25, now);
                osc.frequency.setValueAtTime(659.25, now + 0.06);
                osc.frequency.setValueAtTime(783.99, now + 0.12);
                gain.gain.setValueAtTime(0.08, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                osc.start(now);
                osc.stop(now + 0.2);
                break;
            }
            case 'score': {
                osc.type = 'square';
                osc.frequency.setValueAtTime(587.33, now);
                osc.frequency.setValueAtTime(880, now + 0.07);
                gain.gain.setValueAtTime(0.07, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                osc.start(now);
                osc.stop(now + 0.18);
                break;
            }
            case 'gameover': {
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(200, now);
                osc.frequency.exponentialRampToValueAtTime(70, now + 0.28);
                gain.gain.setValueAtTime(0.11, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
                osc.start(now);
                osc.stop(now + 0.3);
                break;
            }
            case 'restart': {
                const notes = [
                    { freq: 523.25, t: 0.00, dur: 0.11 }, // C5
                    { freq: 523.25, t: 0.13, dur: 0.11 }, // C5
                    { freq: 523.25, t: 0.26, dur: 0.11 }, // C5
                    { freq: 783.99, t: 0.39, dur: 0.36 }  // G5
                ];
                osc.type = 'square';
                for (let i = 0; i < notes.length; i++) {
                    const n = notes[i];
                    osc.frequency.setValueAtTime(n.freq, now + n.t);
                    gain.gain.setValueAtTime(0.0001, now + n.t);
                    gain.gain.exponentialRampToValueAtTime(0.11, now + n.t + 0.01);
                    gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.dur);
                }
                osc.start(now);
                osc.stop(now + 0.78);
                break;
            }
        }
    } catch (e) {}
}
