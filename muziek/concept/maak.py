# Conceptmuziek voor Aldervale: drie lussen (soundtrack, rust, strijd).
# Eigen composities, gesynthetiseerd met numpy (additieve synthese + galm).
# Stijl: modale mineur, hoorns, strijkers, koor, harp, pauken (in de geest van Jeremy Soule).
import sys, subprocess
import numpy as np
import scipy.signal as ss

SR = 44100
rng = np.random.default_rng(11)
PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(n):
    if isinstance(n, (int, float)):
        return n
    pc = PC[n[0]]
    i = 1
    while i < len(n) and n[i] in '#b':
        pc += 1 if n[i] == '#' else -1
        i += 1
    return 12 * (int(n[i:]) + 1) + pc


def hz(m):
    return 440.0 * 2 ** ((midi(m) - 69) / 12)


# ---------------------------------------------------------------- instrumenten
def envelope(n, n_on, att, rel, dec=None, sus=1.0):
    t = np.arange(n) / SR
    e = np.ones(n)
    a = max(1, int(att * SR))
    e[:a] = np.linspace(0, 1, a) ** 1.5
    if dec:
        d = t[a:] - t[a]
        e[a:] = sus + (1 - sus) * np.exp(-d / dec)
    r = n - n_on
    if r > 0:
        lvl = e[min(n_on, n - 1)]
        e[n_on:] = lvl * np.linspace(1, 0, r) ** 2
    return e


def additive(f0, dur, amps, att, rel, vib=(5.0, 0.0, 0.4), cents=0.0, dec=None, sus=1.0, scoop=0.0, trem=0.0):
    n_on = int(dur * SR)
    n = int((dur + rel) * SR)
    t = np.arange(n) / SR
    rate, depth, delay = vib
    vd = depth * np.clip((t - delay) / 0.6, 0, 1)
    f = f0 * 2 ** (cents / 1200) * (1 + vd * np.sin(2 * np.pi * rate * t + rng.uniform(0, 6.3)))
    if scoop:
        f *= 2 ** (-scoop * np.exp(-t / 0.06) / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    out = np.zeros(n)
    for k, a in enumerate(amps, 1):
        if a < 2e-4 or k * f0 > SR * 0.45:
            continue
        out += a * np.sin(k * ph + rng.uniform(0, 6.3))
    out *= envelope(n, n_on, att, rel, dec, sus)
    if trem:
        out *= 0.65 + 0.35 * np.sin(2 * np.pi * trem * t) ** 2
    return out


def spectrum(f0, slope, fc, K=48, order=4):
    k = np.arange(1, K + 1)
    return (1 / k ** slope) / np.sqrt(1 + (k * f0 / fc) ** order)


def strings(f0, dur, vel=0.7, att=0.6, rel=0.9, fc=None, stacc=False, trem=0.0):
    fc = fc or (1300 + 2200 * vel)
    amps = spectrum(f0, 1.0, fc)
    out = 0
    for c in (-7, 0, 6):
        if stacc:
            out = out + additive(f0, dur, amps, 0.008, 0.12, vib=(5.5, 0.002, 0.0), cents=c, dec=0.09, sus=0.25)
        else:
            out = out + additive(f0, dur, amps, att, rel, vib=(5.2, 0.0035, 0.25), cents=c, trem=trem)
    return out / 3


def choir(f0, dur, vel=0.6, att=0.9, rel=1.2):
    k = np.arange(1, 49)
    fk = k * f0
    form = 0.06 + 1.0 * np.exp(-((fk - 780) / 160) ** 2) + 0.55 * np.exp(-((fk - 1180) / 170) ** 2) \
        + 0.22 * np.exp(-((fk - 2800) / 260) ** 2) + 0.4 * np.exp(-((fk - 350) / 200) ** 2)
    amps = form / k ** 0.6
    out = 0
    for c in (-9, -2, 4, 10):
        out = out + additive(f0, dur, amps, att, rel, vib=(5.6, 0.006, 0.3), cents=c + rng.uniform(-2, 2))
    return out / 4 * (0.6 + 0.6 * vel)


def horn(f0, dur, vel=0.7, att=0.09, rel=0.5):
    amps = spectrum(f0, 1.3, 700 + 1300 * vel, order=3)
    out = 0
    for c in (-4, 3):
        out = out + additive(f0, dur, amps, att, rel, vib=(4.8, 0.003, 0.45), cents=c, scoop=0.25, dec=0.6, sus=0.82)
    return out / 2


def brass_stab(f0, dur, vel=0.9):
    amps = spectrum(f0, 1.0, 900 + 2200 * vel, order=3)
    out = 0
    for c in (-6, 0, 5):
        out = out + additive(f0, dur, amps, 0.02, 0.25, cents=c, dec=0.25, sus=0.55, scoop=0.3)
    return out / 3


def flute(f0, dur, vel=0.5, att=0.18, rel=0.5):
    amps = [1, 0.22, 0.09, 0.04, 0.02]
    out = additive(f0, dur, amps, att, rel, vib=(5.0, 0.005, 0.35))
    n = len(out)
    noise = rng.standard_normal(n)
    b, a = ss.butter(2, [max(50, f0 * 0.8) / (SR / 2), min(0.95, f0 * 4 / (SR / 2))], 'band')
    noise = ss.lfilter(b, a, noise) * envelope(n, int(dur * SR), att, rel) * 0.06
    return out + noise


def harp(f0, dur, vel=0.6):
    n = int(min(4.0, dur + 2.5) * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k in range(1, 18):
        if k * f0 > SR * 0.45:
            break
        a = abs(np.sin(np.pi * k * 0.13)) / k ** 1.2
        d = 2.6 / (1 + 0.55 * k) * (220 / f0) ** 0.3
        out += a * np.exp(-t / d) * np.sin(2 * np.pi * k * f0 * t * (1 + 0.0004 * k * k) + rng.uniform(0, 6.3))
    att = int(0.003 * SR)
    out[:att] *= np.linspace(0, 1, att)
    return out * vel


def bell(f0, dur, vel=0.4):
    n = int(4.0 * SR)
    t = np.arange(n) / SR
    out = np.zeros(n)
    for r, a, d in ((1, 1, 2.5), (2.76, 0.35, 0.9), (5.4, 0.15, 0.4), (8.9, 0.06, 0.2)):
        out += a * np.exp(-t / d) * np.sin(2 * np.pi * f0 * r * t)
    out[:80] *= np.linspace(0, 1, 80)
    return out * vel


def timpani(f0, dur, vel=0.8):
    n = int(2.8 * SR)
    t = np.arange(n) / SR
    f = f0 * (1 + 0.04 * np.exp(-t / 0.05))
    ph = 2 * np.pi * np.cumsum(f) / SR
    out = np.zeros(n)
    for r, a, d in ((1, 1, 1.4), (1.5, 0.5, 0.8), (1.98, 0.3, 0.6), (2.44, 0.18, 0.4)):
        out += a * np.exp(-t / d) * np.sin(r * ph)
    nz = rng.standard_normal(n) * np.exp(-t / 0.03)
    b, a = ss.butter(2, 400 / (SR / 2))
    out += ss.lfilter(b, a, nz) * 1.5
    out[:40] *= np.linspace(0, 1, 40)
    return out * vel


def taiko(f0=60, dur=0, vel=0.9):
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    f = f0 + 90 * np.exp(-t / 0.035)
    ph = 2 * np.pi * np.cumsum(f) / SR
    out = np.sin(ph) * np.exp(-t / 0.45)
    nz = rng.standard_normal(n) * np.exp(-t / 0.025)
    b, a = ss.butter(2, 700 / (SR / 2))
    out += ss.lfilter(b, a, nz) * 0.9
    return out * vel


def frame(f0=190, dur=0, vel=0.5):
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    b, a = ss.butter(2, [500 / (SR / 2), 3500 / (SR / 2)], 'band')
    out = ss.lfilter(b, a, nz) * np.exp(-t / 0.06) * 0.8 + np.sin(2 * np.pi * f0 * t) * np.exp(-t / 0.09)
    return out * vel


def swell(f0=0, dur=2.0, vel=0.5):
    n = int((dur + 0.6) * SR)
    t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    b, a = ss.butter(2, 3000 / (SR / 2), 'high')
    e = np.clip(t / dur, 0, 1) ** 3
    e[int(dur * SR):] = np.exp(-(t[int(dur * SR):] - dur) / 0.12)
    return ss.lfilter(b, a, nz) * e * vel * 0.5


def mannen(f0, dur, vel=0.7, att=0.7, rel=1.2):
    # diep mannenkoor op 'oh'
    k = np.arange(1, 61)
    fk = k * f0
    form = 0.05 + 1.0 * np.exp(-((fk - 450) / 120) ** 2) + 0.6 * np.exp(-((fk - 800) / 140) ** 2) \
        + 0.18 * np.exp(-((fk - 2500) / 250) ** 2) + 0.5 * np.exp(-((fk - 250) / 120) ** 2)
    amps = form / k ** 0.5
    out = 0
    for c in (-12, -4, 3, 11):
        out = out + additive(f0, dur, amps, att, rel, vib=(4.6, 0.005, 0.4), cents=c + rng.uniform(-3, 3))
    return out / 4 * (0.6 + 0.6 * vel)


def vedel(f0, dur, vel=0.7, att=0.06, rel=0.35):
    # nasale strijker (hardingfele/tagelharpa-achtig): sterke middenboventonen
    k = np.arange(1, 41)
    amps = (1 / k ** 0.9) * (0.4 + np.exp(-((k * f0 - 1600) / 900) ** 2)) / np.sqrt(1 + (k * f0 / 4500) ** 4)
    return additive(f0, dur, amps, att, rel, vib=(5.8, 0.004, 0.2), scoop=0.4) + \
        0.5 * additive(f0 * 1.5, dur, amps * 0.35, att, rel, cents=2)


def vedel_zacht(f0, dur, vel=0.6, att=0.08, rel=0.4):
    amps = spectrum(f0, 1.2, 1400, K=30, order=4)
    return additive(f0, dur, amps, att, rel, vib=(5.2, 0.004, 0.25), scoop=0.2)


def lur(f0, dur, vel=0.8):
    amps = spectrum(f0, 1.1, 1100, order=3)
    return additive(f0, dur, amps, 0.25, 0.9, vib=(3.5, 0.002, 0.8), scoop=0.6, dec=1.2, sus=0.7)


def drone(f0, dur, vel=0.5):
    amps = spectrum(f0, 0.9, 900)
    return (additive(f0, dur, amps, 2.0, 2.5, cents=-3) + additive(f0 * 1.5, dur, amps * 0.6, 2.0, 2.5, cents=4)) / 2


INSTR = {'str': strings, 'cho': choir, 'hor': horn, 'stab': brass_stab, 'flu': flute, 'harp': harp,
         'bell': bell, 'timp': timpani, 'taiko': taiko, 'frame': frame, 'swell': swell,
         'man': mannen, 'ved': vedel, 'vedz': vedel_zacht, 'lur': lur, 'drone': drone}


# ---------------------------------------------------------------- sequencer
class Stuk:
    def __init__(self, bpm, maten, per_maat):
        self.bpm, self.per = bpm, per_maat
        self.beat = 60 / bpm
        self.L = int(maten * per_maat * self.beat * SR)
        tail = int(8 * SR)
        self.dry = np.zeros((2, self.L + tail))
        self.send = np.zeros((2, self.L + tail))

    def noot(self, ins, maat, tel, duur, toon, vel=0.7, pan=0.0, gain=1.0, galm=0.35, **kw):
        start = int(((maat - 1) * self.per + tel) * self.beat * SR)
        f0 = kw.pop('f0', None) or (hz(toon) if toon is not None else 0)
        if ins in ('taiko', 'frame') and not f0:
            f0 = 60 if ins == 'taiko' else 190
        x = INSTR[ins](f0, duur * self.beat, vel=vel, **kw) * gain
        end = min(start + len(x), self.dry.shape[1])
        x = x[:end - start]
        l = np.cos((pan + 1) * np.pi / 4)
        r = np.sin((pan + 1) * np.pi / 4)
        self.dry[0, start:end] += x * l
        self.dry[1, start:end] += x * r
        self.send[0, start:end] += x * l * galm
        self.send[1, start:end] += x * r * galm

    def akkoord(self, ins, maat, tel, duur, tonen, **kw):
        for i, t in enumerate(tonen):
            kw2 = dict(kw)
            kw2.setdefault('pan', 0)
            kw2['pan'] = max(-0.9, min(0.9, kw2['pan'] + (i - (len(tonen) - 1) / 2) * 0.25))
            self.noot(ins, maat, tel, duur, t, **kw2)

    def render(self, pad, rt=3.4, natt=0.38, doel_rms=0.11, lp=None):
        n = int(rt * 1.4 * SR)
        t = np.arange(n) / SR
        ir = rng.standard_normal((2, n)) * np.exp(-6.9 * t / rt)
        b1, a1 = ss.butter(1, 5500 / (SR / 2))
        b2, a2 = ss.butter(1, 1300 / (SR / 2))
        w = np.clip(t / rt, 0, 1)
        ir = ss.lfilter(b1, a1, ir) * (1 - w) + ss.lfilter(b2, a2, ir) * w
        ir = np.concatenate([np.zeros((2, int(0.03 * SR))), ir], axis=1)
        ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
        wet = np.stack([ss.oaconvolve(self.send[c], ir[c])[:self.send.shape[1]] for c in range(2)])
        mix = self.dry + wet * natt * 6
        sos = ss.butter(2, 32 / (SR / 2), 'high', output='sos')
        mix = ss.sosfilt(sos, mix)
        if lp:
            mix = ss.sosfilt(ss.butter(2, lp / (SR / 2), output='sos'), mix)
        # lus: de staart van het einde komt over het begin
        out = mix[:, :self.L].copy()
        rest = mix[:, self.L:]
        out[:, :rest.shape[1]] += rest
        rms = np.sqrt((out ** 2).mean())
        out *= doel_rms / rms
        out = np.tanh(out * 1.3) / 1.3
        out *= 0.93 / max(1e-9, np.abs(out).max()) if np.abs(out).max() > 0.93 else 1
        wav = pad.replace('.mp3', '.wav')
        import wave
        pcm = (np.clip(out.T, -1, 1) * 32767).astype('<i2')
        with wave.open(wav, 'wb') as f:
            f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes(pcm.tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '112k', pad], check=True)
        print(pad, round(self.L / SR, 1), 's')


# ---------------------------------------------------------------- akkoorden
CH = {
    'Dm': ['D3', 'F3', 'A3'], 'Bb': ['D3', 'F3', 'Bb3'], 'F': ['C3', 'F3', 'A3'], 'C': ['C3', 'E3', 'G3'],
    'Gm': ['D3', 'G3', 'Bb3'], 'A': ['C#3', 'E3', 'A3'], 'Asus': ['D3', 'E3', 'A3'],
    'Em': ['E3', 'G3', 'B3'], 'G': ['D3', 'G3', 'B3'], 'D': ['D3', 'F#3', 'A3'], 'Am': ['C3', 'E3', 'A3'],
    'Bm': ['D3', 'F#3', 'B3'], 'Dsus': ['D3', 'G3', 'A3'], 'AM': ['C#3', 'E3', 'A3'],
}
BAS = {'Dm': 'D2', 'Bb': 'Bb1', 'F': 'F2', 'C': 'C2', 'Gm': 'G1', 'A': 'A1', 'Asus': 'A1', 'Em': 'E2', 'G': 'G1',
       'D': 'D2', 'Am': 'A1', 'Bm': 'B1', 'Dsus': 'D2', 'AM': 'A1'}


def op(tonen, oct):
    return [midi(t) + 12 * oct for t in tonen]


def melodie(stuk, ins, eerste_maat, frasen, oct=0, **kw):
    for i, maat in enumerate(frasen):
        tel = 0.0
        for toon, d in maat:
            if toon != '-':
                stuk.noot(ins, eerste_maat + i, tel, d, midi(toon) + 12 * oct, **kw)
            tel += d


# ================================================================ 1 soundtrack
def soundtrack(pad):
    s = Stuk(66, 32, 4)
    prog = ['Dm'] * 4 + ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A'] * 2 + \
           ['Bb', 'F', 'Gm', 'Dm', 'Bb', 'C', 'Dm', 'Dm'] + ['Dm', 'Bb', 'Gm', 'Asus']
    for m, c in enumerate(prog, 1):
        sterk = 0.45 if m <= 4 or m >= 29 else (0.6 if m <= 12 else 0.85)
        s.noot('str', m, 0, 4, BAS[c], vel=sterk, pan=0.3, gain=0.55, galm=0.3)
        s.noot('str', m, 0, 4, midi(BAS[c]) + 12, vel=sterk, pan=0.25, gain=0.35, galm=0.3)
        if m > 4:
            s.akkoord('str', m, 0, 4, op(CH[c], 1 if m > 12 else 0), vel=sterk, gain=0.22, galm=0.45, pan=-0.1)
        if m <= 4 or m > 12:
            s.akkoord('cho', m, 0, 4, op(CH[c], 0 if m <= 4 or m >= 29 else 1), vel=sterk, gain=0.3 if m <= 4 else 0.38, galm=0.55)
        # harp: zachte arpeggio's in achtsten
        if 5 <= m <= 12 or m >= 29:
            tonen = op(CH[c], 1) + [midi(CH[c][1]) + 24]
            for i in range(8):
                s.noot('harp', m, i * 0.5, 0.5, tonen[[0, 1, 2, 3, 2, 1, 2, 1][i]], vel=0.45, pan=-0.4, gain=0.5, galm=0.5)
        if 13 <= m <= 28:
            s.noot('timp', m, 0, 1, 'D2' if c in ('Dm', 'Bb', 'Gm') else 'A1', vel=0.8 if m % 4 == 1 else 0.5, gain=0.7, galm=0.3)
    # inzet: paukenroffel en bekkenzwelling naar maat 5, 13 en 21
    for m0 in (4, 12, 20):
        s.noot('swell', m0, 2, 2, None, vel=0.6, galm=0.5)
        for i in range(16):
            s.noot('timp', m0, 2 + i * 0.125, 0.1, 'D2', vel=0.12 + 0.025 * i, gain=0.5, galm=0.3)
    thema = [
        [('D4', 2), ('A4', 2)], [('G4', 1.5), ('F4', 0.5), ('D4', 2)], [('C4', 1), ('F4', 1), ('A4', 2)], [('G4', 3), ('E4', 1)],
        [('D4', 2), ('A4', 1), ('C5', 1)], [('D5', 2), ('C5', 1), ('Bb4', 1)], [('A4', 1.5), ('G4', 0.5), ('F4', 1), ('G4', 1)], [('A4', 4)],
    ]
    melodie(s, 'hor', 5, thema, vel=0.6, pan=-0.2, gain=0.55, galm=0.5)
    melodie(s, 'hor', 13, thema, vel=0.85, pan=-0.2, gain=0.6, galm=0.5)
    melodie(s, 'str', 13, thema, oct=1, vel=0.8, pan=-0.35, gain=0.5, galm=0.5, att=0.25)
    b = [
        [('F5', 2), ('D5', 2)], [('C5', 2), ('A4', 1), ('C5', 1)], [('D5', 3), ('Bb4', 1)], [('A4', 4)],
        [('Bb4', 1), ('C5', 1), ('D5', 2)], [('E5', 1.5), ('D5', 0.5), ('C5', 2)], [('D5', 4)], [('-', 4)],
    ]
    melodie(s, 'cho', 21, b, vel=0.9, gain=0.5, galm=0.6, att=0.4)
    melodie(s, 'str', 21, b, vel=0.8, pan=-0.3, gain=0.45, galm=0.5, att=0.3)
    melodie(s, 'hor', 21, b, oct=-1, vel=0.8, pan=0.2, gain=0.45, galm=0.5)
    melodie(s, 'hor', 28, [[('D4', 2), ('A4', 2)]], vel=0.5, gain=0.45, galm=0.6)
    # slot: een zachte echo van het thema
    melodie(s, 'hor', 30, [[('G4', 1.5), ('F4', 0.5), ('D4', 2)], [('-', 2), ('E4', 2)], [('E4', 4)]], vel=0.4, gain=0.4, galm=0.6)
    s.noot('bell', 29, 0, 1, 'A5', vel=0.25, galm=0.7)
    s.noot('bell', 31, 0, 1, 'D6', vel=0.2, galm=0.7)
    s.render(pad, rt=3.8, natt=0.42, doel_rms=0.12)


# ================================================================ 2 rust (tijdens het spelen): heel kalm
def rust(pad):
    s = Stuk(54, 40, 4)
    prog = ['Em', 'C', 'G', 'D', 'Em', 'Am', 'C', 'Dsus', 'Em', 'C', 'G', 'D', 'Am', 'Em', 'C', 'Em',
            'Em', 'C', 'Am', 'Em', 'C', 'G', 'D', 'Em']
    prog = prog + ['Em', 'C', 'G', 'D', 'Em', 'Am', 'C', 'Dsus', 'Em', 'C', 'Am', 'Em', 'C', 'D', 'Em', 'Em']
    for m, c in enumerate(prog, 1):
        # lange, zachte klankvlakken (strijkers ver weg), steeds twee maten
        if m % 2 == 1:
            nxt = c
            s.noot('str', m, 0, 8, BAS[c], vel=0.2, pan=0.25, gain=0.35, galm=0.6, att=3.0, rel=3.0, fc=700)
            s.akkoord('str', m, 0, 8, op(CH[nxt], 0), vel=0.2, gain=0.12, galm=0.7, att=3.5, rel=3.5, fc=900)
        # af en toe een losse harptoon
        if m % 2 == 0:
            s.noot('harp', m, 0, 2, midi(CH[c][rng.integers(0, 3)]) + 12, vel=0.3, pan=-0.3, gain=0.45, galm=0.75)
        if m % 4 == 3:
            s.noot('harp', m, 2, 2, midi(CH[c][2]) + 24, vel=0.2, pan=0.3, gain=0.4, galm=0.8)
    # twee korte fluitfrasen, ver uit elkaar, met veel ruimte
    melodie(s, 'flu', 9, [[('B4', 3), ('A4', 1)], [('G4', 4)], [('-', 4)], [('E4', 2), ('G4', 2)], [('F#4', 4)]],
            vel=0.35, gain=0.2, galm=0.75, pan=-0.15, att=0.5)
    melodie(s, 'flu', 27, [[('E5', 3), ('D5', 1)], [('B4', 4)], [('-', 4)], [('A4', 2), ('B4', 2)], [('E4', 4)]],
            vel=0.35, gain=0.18, galm=0.75, pan=-0.15, att=0.5)
    s.noot('bell', 20, 0, 1, 'B5', vel=0.1, galm=0.9)
    s.render(pad, rt=4.8, natt=0.5, doel_rms=0.05)


# ================================================================ 3 strijd (versie 3): bombastisch
def strijd(pad):
    s = Stuk(96, 32, 4)
    prog = ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Bb', 'A',
            'Dm', 'Bb', 'Gm', 'A', 'Dm', 'Bb', 'C', 'A',
            'Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'Gm', 'A',
            'Dm', 'F', 'C', 'Dm', 'Bb', 'C', 'A', 'A']
    for m, c in enumerate(prog, 1):
        vol = m > 8
        # oorlogstrommels: elke tel zwaar, met roffels
        for tel, v in ((0, 1.0), (1, 0.75), (2, 0.9), (3, 0.75)):
            s.noot('taiko', m, tel, 0.5, None, vel=v, gain=1.0, galm=0.4, f0=46)
        for tel in (1.5, 3.5):
            s.noot('taiko', m, tel, 0.3, None, vel=0.55, gain=0.8, galm=0.35, f0=58, pan=0.2)
        s.noot('timp', m, 0, 1, 'D2' if c in ('Dm', 'Gm', 'Bb', 'F') else 'A1', vel=1.0, gain=0.9, galm=0.4)
        s.noot('timp', m, 2, 1, 'A1', vel=0.7, gain=0.7, galm=0.4)
        # lage strijkers: stampende achtsten
        g = midi(BAS[c]) + 12
        for i in range(8):
            s.noot('str', m, i * 0.5, 0.45, g, vel=0.9, pan=0.35, gain=0.55, galm=0.3, stacc=True, fc=1800)
            s.noot('str', m, i * 0.5, 0.45, g - 12, vel=0.9, pan=0.4, gain=0.5, galm=0.3, stacc=True, fc=1500)
        # koper: lange, volle akkoorden
        s.akkoord('stab', m, 0, 2, op(CH[c], 0), vel=1.0, gain=0.3 if vol else 0.22, galm=0.45, pan=-0.15)
        s.akkoord('stab', m, 2, 2, op(CH[c], 0), vel=0.9, gain=0.25 if vol else 0.18, galm=0.45, pan=-0.15)
        s.noot('stab', m, 0, 4, BAS[c], vel=1.0, gain=0.35, galm=0.4, pan=0.1)
        # mannenkoor: scanderend, halve noten, octaaf erbij
        r = midi(BAS[c]) + 12
        for tel in (0, 2):
            for t in ([r, r + 7, r + 12] if vol else [r, r + 12]):
                s.noot('man', m, tel, 1.9, t, vel=1.0, gain=0.5 if vol else 0.35, galm=0.5, att=0.05, rel=0.4)
        if m >= 17:
            s.akkoord('cho', m, 0, 4, op(CH[c], 1), vel=0.9, gain=0.3, galm=0.6, att=0.2)
        if m % 4 == 0:
            s.noot('swell', m, 2, 2, None, vel=0.6, galm=0.5)
    # het thema: unisono hoorns en koor, groot en simpel
    thema = [
        [('D4', 1), ('D4', 1), ('F4', 1), ('A4', 1)], [('Bb4', 2), ('A4', 1), ('F4', 1)],
        [('G4', 1.5), ('F4', 0.5), ('E4', 1), ('C4', 1)], [('D4', 2), ('E4', 2)],
        [('F4', 1), ('A4', 1), ('D5', 2)], [('D5', 1), ('C5', 1), ('Bb4', 1), ('A4', 1)],
        [('Bb4', 1.5), ('A4', 0.5), ('G4', 2)], [('A4', 4)],
    ]
    for start in (9, 17, 25):
        sterk = 1.0 if start > 9 else 0.85
        melodie(s, 'hor', start, thema, vel=sterk, gain=0.7, galm=0.5, pan=-0.1)
        melodie(s, 'hor', start, thema, oct=-1, vel=sterk, gain=0.55, galm=0.5, pan=0.15)
        if start > 9:
            melodie(s, 'man', start, thema, vel=1.0, gain=0.5, galm=0.55, att=0.04, rel=0.4)
            melodie(s, 'str', start, thema, oct=1, vel=0.9, gain=0.4, galm=0.5, att=0.05, pan=-0.35)
    s.render(pad, rt=3.2, natt=0.36, doel_rms=0.14)


# ================================================================ 4 viking (level 8, White Dike): vrolijke jig
def tamb(f0=0, dur=0, vel=0.5):
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    b, a = ss.butter(2, 5000 / (SR / 2), 'high')
    jingle = ss.lfilter(b, a, nz) * np.exp(-t / 0.08) * (1 + 0.5 * np.sin(2 * np.pi * 40 * t))
    return (jingle * 0.6 + frame(240, 0, 0.4)[:n] * 0.5) * vel


def luit(f0, dur, vel=0.6):
    return harp(f0, min(dur, 0.6), vel) * np.exp(-np.arange(int(min(4.0, min(dur, 0.6) + 2.5) * SR)) / SR / 0.6)


def bodhran(f0=0, dur=0, vel=0.5):
    # warme lijsttrommel: lage toon + gedempte klap, geen hoog geruis
    n = int(0.6 * SR)
    t = np.arange(n) / SR
    f = 95 + 60 * np.exp(-t / 0.02)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.16)
    nz = rng.standard_normal(n) * np.exp(-t / 0.015)
    b, a = ss.butter(2, 900 / (SR / 2))
    return (body + ss.lfilter(b, a, nz) * 0.6) * vel


INSTR['tamb'] = tamb
INSTR['bodh'] = bodhran
INSTR['luit'] = luit


def viking(pad):
    # 6/8: een maat = 6 achtsten; bpm telt achtsten
    s = Stuk(330, 64, 6)
    prog = ['D', 'D', 'C', 'D', 'D', 'G', 'C', 'D',
            'D', 'C', 'G', 'D', 'G', 'C', 'Am', 'D',
            'D', 'D', 'C', 'D', 'D', 'G', 'C', 'D',
            'G', 'G', 'C', 'C', 'D', 'C', 'D', 'D'] * 2
    CHM = {'D': ['D3', 'F#3', 'A3'], 'C': ['C3', 'E3', 'G3'], 'G': ['D3', 'G3', 'B3'], 'Am': ['C3', 'E3', 'A3']}
    BM = {'D': 'D2', 'C': 'C2', 'G': 'G1', 'Am': 'A1'}
    for m in range(1, 65, 4):
        s.noot('drone', m, 0, 24, 'D2', vel=0.5, gain=0.45, galm=0.3)   # draailier
    for m, c in enumerate(prog, 1):
        # luit: bom-tsjak in 6/8
        g = midi(BM[c]) + 12
        s.noot('luit', m, 0, 1, g, vel=0.7, gain=0.6, galm=0.3, pan=0.3)
        for i in (1, 2):
            s.akkoord('luit', m, i, 1, op(CHM[c], 1)[1:], vel=0.25, gain=0.28, galm=0.35, pan=0.35)
        s.noot('luit', m, 3, 1, g + 7 if c != 'Am' else g + 7, vel=0.6, gain=0.55, galm=0.3, pan=0.3)
        for i in (4, 5):
            s.akkoord('luit', m, i, 1, op(CHM[c], 1)[1:], vel=0.25, gain=0.28, galm=0.35, pan=0.35)
        # bodhran in 6/8: DUM - ta DUM - ta
        if m > 2:
            for i, v in ((0, 0.8), (2, 0.35), (3, 0.6), (5, 0.35)):
                s.noot('bodh', m, i, 1, None, vel=v, gain=0.7, galm=0.3, pan=-0.1)
    jig = [
        [('A4', 2), ('F#4', 1), ('D4', 2), ('F#4', 1)], [('A4', 1), ('B4', 1), ('A4', 1), ('F#4', 3)],
        [('G4', 2), ('E4', 1), ('C4', 2), ('E4', 1)], [('F#4', 1), ('E4', 1), ('D4', 1), ('E4', 3)],
        [('A4', 2), ('F#4', 1), ('D5', 2), ('A4', 1)], [('B4', 1), ('C5', 1), ('B4', 1), ('G4', 3)],
        [('C5', 1), ('B4', 1), ('A4', 1), ('G4', 1), ('E4', 1), ('G4', 1)], [('F#4', 3), ('D4', 3)],
    ]
    deel2 = [
        [('D5', 1), ('C5', 1), ('A4', 1), ('D5', 2), ('A4', 1)], [('C5', 1), ('A4', 1), ('G4', 1), ('E4', 3)],
        [('B4', 2), ('G4', 1), ('D5', 2), ('B4', 1)], [('A4', 1), ('F#4', 1), ('A4', 1), ('D5', 3)],
        [('B4', 1), ('C5', 1), ('D5', 1), ('G4', 3)], [('C5', 1), ('D5', 1), ('E5', 1), ('C5', 3)],
        [('A4', 1), ('B4', 1), ('C5', 1), ('E5', 2), ('C5', 1)], [('D5', 3), ('A4', 3)],
    ]
    for o in (0, 32):
        melodie(s, 'vedz', 1 + o, jig, vel=0.8, gain=0.45, galm=0.6, pan=-0.2, att=0.05, rel=0.3)
        melodie(s, 'vedz', 9 + o, deel2, vel=0.85, gain=0.45, galm=0.6, pan=-0.2, att=0.05, rel=0.3)
        melodie(s, 'flu', 9 + o, deel2, oct=0, vel=0.5, gain=0.18, galm=0.4, pan=0.25, att=0.03, rel=0.15)
        melodie(s, 'vedz', 17 + o, jig, vel=0.9, gain=0.45, galm=0.6, pan=-0.2, att=0.05, rel=0.3)
        melodie(s, 'flu', 17 + o, jig, oct=0, vel=0.5, gain=0.2, galm=0.4, pan=0.25, att=0.03, rel=0.15)
        melodie(s, 'vedz', 25 + o, deel2, vel=0.9, gain=0.45, galm=0.6, pan=-0.2, att=0.05, rel=0.3)
        if o:
            # het drinklied: mannenkoor brult mee, met 'hey!'
            melodie(s, 'man', 17 + o, jig, oct=-1, vel=0.6, gain=0.25, galm=0.65, att=0.06, rel=0.3)
            melodie(s, 'man', 25 + o, deel2, oct=-1, vel=0.6, gain=0.25, galm=0.65, att=0.06, rel=0.3)
            for m in (20, 24, 28, 32):
                s.akkoord('man', m + o, 3, 0.6, ['D3', 'A3', 'D4'], vel=0.6, gain=0.22, galm=0.6, att=0.03, rel=0.2)
    s.render(pad, rt=3.8, natt=0.55, doel_rms=0.055, lp=4500)


if __name__ == '__main__':
    uit = sys.argv[1]
    wat = sys.argv[2:] or ['soundtrack', 'rust', 'strijd']
    for w in wat:
        {'soundtrack': soundtrack, 'rust': rust, 'strijd': strijd, 'viking': viking}[w](f'{uit}/{w}.mp3')
