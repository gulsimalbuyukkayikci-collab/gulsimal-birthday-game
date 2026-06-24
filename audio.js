// Retro 8-bit Sound Effects and Music using Web Audio API

class AudioManager {
    constructor() {
        this.ctx = null;
        this.bgmInterval = null;
        this.muted = false;
        this.bgmPlaying = false;
        this.tempo = 140; // BPM
        this.masterVolume = null;

        // Notes definitions (frequency in Hz)
        this.notes = {
            'C3': 130.81, 'C#3': 138.59, 'D3': 146.83, 'D#3': 155.56, 'E3': 164.81, 'F3': 174.61, 'F#3': 185.00, 'G3': 196.00, 'G#3': 207.65, 'A3': 220.00, 'A#3': 233.08, 'B3': 246.94,
            'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63, 'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00, 'A#4': 466.16, 'B4': 493.88,
            'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'D#5': 622.25, 'E5': 659.25, 'F5': 698.46, 'F#5': 739.99, 'G5': 783.99, 'G#5': 830.61, 'A5': 880.00, 'A#5': 932.33, 'B5': 987.77,
            'C6': 1046.50
        };

        // Chiptune Remix of "Happy Birthday" BGM
        // format: [note, duration in beats, harmonyNote]
        this.birthdayMelody = [
            ['C4', 0.75, 'C3'], ['C4', 0.25, 'G3'], ['D4', 1, 'A3'], ['C4', 1, 'E3'], ['F4', 1, 'A3'], ['E4', 2, 'C3'],
            ['C4', 0.75, 'C3'], ['C4', 0.25, 'G3'], ['D4', 1, 'A3'], ['C4', 1, 'E3'], ['G4', 1, 'B3'], ['F4', 2, 'C3'],
            ['C4', 0.75, 'C3'], ['C4', 0.25, 'G3'], ['C5', 1, 'C4'], ['A4', 1, 'F3'], ['F4', 1, 'D3'], ['E4', 1, 'C3'], ['D4', 2, 'G3'],
            ['A#4', 0.75, 'D3'], ['A#4', 0.25, 'F3'], ['A4', 1, 'F3'], ['F4', 1, 'A3'], ['G4', 1, 'B3'], ['F4', 2, 'C3']
        ];
    }

    init() {
        if (this.ctx) return;
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();
        
        // Create master volume node
        this.masterVolume = this.ctx.createGain();
        this.masterVolume.gain.setValueAtTime(0.15, this.ctx.currentTime); // Low default volume
        this.masterVolume.connect(this.ctx.destination);
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.masterVolume) {
            this.masterVolume.gain.setValueAtTime(this.muted ? 0 : 0.15, this.ctx.currentTime);
        }
        return this.muted;
    }

    // Play a retro jump sound effect
    playJump() {
        this.init();
        if (this.muted) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        // Pitch bend upwards quickly
        osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.15);

        gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);

        osc.connect(gain);
        gain.connect(this.masterVolume);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.15);
    }

    // Play a retro coin collect sound
    playCoin() {
        this.init();
        if (this.muted) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        // Classic Mario coin: two notes
        osc.frequency.setValueAtTime(987.77, this.ctx.currentTime); // B5
        osc.frequency.setValueAtTime(1318.51, this.ctx.currentTime + 0.08); // E6

        gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.4, this.ctx.currentTime + 0.08);
        gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.35);

        osc.connect(gain);
        gain.connect(this.masterVolume);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.35);
    }

    // Play a retro crunch/stomp sound when defeating an enemy
    playStomp() {
        this.init();
        if (this.muted) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(120, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(40, this.ctx.currentTime + 0.1);

        gain.gain.setValueAtTime(0.6, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);

        osc.connect(gain);
        gain.connect(this.masterVolume);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.12);
    }

    // Play player hurt sound
    playHurt() {
        this.init();
        if (this.muted) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(80, this.ctx.currentTime + 0.3);

        gain.gain.setValueAtTime(0.8, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);

        osc.connect(gain);
        gain.connect(this.masterVolume);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.3);
    }

    // Play win fanfare
    playWin() {
        this.init();
        if (this.muted) return;
        this.stopBGM();

        const notes = ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'];
        const duration = 0.12;

        notes.forEach((note, index) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(this.notes[note], this.ctx.currentTime + index * duration);

            gain.gain.setValueAtTime(0.5, this.ctx.currentTime + index * duration);
            gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + (index + 1) * duration + 0.1);

            osc.connect(gain);
            gain.connect(this.masterVolume);

            osc.start(this.ctx.currentTime + index * duration);
            osc.stop(this.ctx.currentTime + (index + 2) * duration);
        });
    }

    // Play a retro shoot sound
    playShoot() {
        this.init();
        if (this.muted) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, this.ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(200, this.ctx.currentTime + 0.1);

        gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);

        osc.connect(gain);
        gain.connect(this.masterVolume);

        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    }

    // Play a retro grow powerup sound
    playGrow() {
        this.init();
        if (this.muted) return;

        const freqs = [330, 392, 659, 523, 587, 784];
        const duration = 0.07;

        freqs.forEach((freq, index) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime + index * duration);

            gain.gain.setValueAtTime(0.4, this.ctx.currentTime + index * duration);
            gain.gain.linearRampToValueAtTime(0.01, this.ctx.currentTime + (index + 1) * duration);

            osc.connect(gain);
            gain.connect(this.masterVolume);

            osc.start(this.ctx.currentTime + index * duration);
            osc.stop(this.ctx.currentTime + (index + 1) * duration);
        });
    }

    // Play a single chiptune note (melody + bass)
    playChiptuneNote(noteName, harmonyName, startTime, duration) {
        if (!this.notes[noteName]) return;

        // Melody Note (Square Wave)
        const oscMelody = this.ctx.createOscillator();
        const gainMelody = this.ctx.createGain();
        oscMelody.type = 'square';
        oscMelody.frequency.setValueAtTime(this.notes[noteName], startTime);

        // Subtle vibrato
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();
        lfo.frequency.value = 6; // 6 Hz vibrato
        lfoGain.gain.value = 4; // vibrato range
        lfo.connect(lfoGain);
        lfoGain.connect(oscMelody.frequency);

        // Envelope
        gainMelody.gain.setValueAtTime(0.3, startTime);
        gainMelody.gain.setValueAtTime(0.3, startTime + duration - 0.05);
        gainMelody.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        oscMelody.connect(gainMelody);
        gainMelody.connect(this.masterVolume);

        lfo.start(startTime);
        oscMelody.start(startTime);
        
        lfo.stop(startTime + duration);
        oscMelody.stop(startTime + duration);

        // Bass/Harmony Note (Triangle Wave)
        if (harmonyName && this.notes[harmonyName]) {
            const oscHarm = this.ctx.createOscillator();
            const gainHarm = this.ctx.createGain();
            oscHarm.type = 'triangle';
            oscHarm.frequency.setValueAtTime(this.notes[harmonyName], startTime);

            gainHarm.gain.setValueAtTime(0.4, startTime);
            gainHarm.gain.setValueAtTime(0.4, startTime + duration - 0.05);
            gainHarm.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

            oscHarm.connect(gainHarm);
            gainHarm.connect(this.masterVolume);

            oscHarm.start(startTime);
            oscHarm.stop(startTime + duration);
        }
    }

    // Start background music loop
    startBGM() {
        this.init();
        if (this.bgmPlaying) return;
        this.bgmPlaying = true;
        this.ctx.resume();

        let noteIndex = 0;
        const playNextBgmNote = () => {
            if (!this.bgmPlaying) return;

            const [note, beats, harmony] = this.birthdayMelody[noteIndex];
            const beatDuration = 60 / this.tempo;
            const duration = beats * beatDuration;

            this.playChiptuneNote(note, harmony, this.ctx.currentTime, duration);

            noteIndex = (noteIndex + 1) % this.birthdayMelody.length;
            this.bgmTimeout = setTimeout(playNextBgmNote, duration * 1000);
        };

        playNextBgmNote();
    }

    // Stop background music
    stopBGM() {
        this.bgmPlaying = false;
        if (this.bgmTimeout) {
            clearTimeout(this.bgmTimeout);
            this.bgmTimeout = null;
        }
    }
}

// Global AudioManager instance
const audioManager = new AudioManager();
window.audioManager = audioManager;
