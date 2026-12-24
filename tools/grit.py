"""Makes a clean voice sound like a man who has smoked and shouted for twenty years: deeper, with a rattle at half the pitch, some breath and a little overdrive."""
import numpy as np
from scipy.signal import butter, resample_poly, sosfilt
from fractions import Fraction
def pitch(a, sr, hop=.005, win=.045, lo=60, hi=260):
    """How high the voice is at every sample, and how sure that is (0 to 1)."""
    h, w = int(sr*hop), int(sr*win); p = np.pad(a, (w//2, w)); n = len(a)//h+1; f, c = np.zeros(n), np.zeros(n); W = np.hanning(w); N = 2*w
    r0 = np.fft.irfft(np.abs(np.fft.rfft(W, N))**2)[:w]
    for i in range(n):
        s = p[i*h:i*h+w]*W; e = (s*s).sum()
        if e < 1e-4: continue
        r = np.fft.irfft(np.abs(np.fft.rfft(s, N))**2)[:w]/e/np.maximum(r0/r0[0], .05); a0, a1 = int(sr/hi), min(int(sr/lo), w-1); k = a0+int(np.argmax(r[a0:a1]-np.linspace(0, .12, a1-a0))); f[i], c[i] = sr/k, np.clip(r[k], 0, 1)
    ok = c > .45; t = np.arange(n)
    if ok.sum() < 3: return np.full(len(a), 100.), np.zeros(len(a))
    f = np.interp(t, t[ok], f[ok]); f = np.array([np.median(f[max(0, i-3):i+4]) for i in t]); x = np.arange(len(a))/h
    return np.interp(x, t, f), np.interp(x, t, np.convolve(np.where(ok, np.clip((c-.45)*3, 0, 1), 0), np.ones(5)/5, 'same'))
def band(a, sr, lo, hi, n=2): return sosfilt(butter(n, [lo, hi], 'band', fs=sr, output='sos'), a)
def grit(a, sr, low=.92, rattle=.35, breath=.05, drive=2., seed=1):
    """low: how much deeper and slower (below 1), rattle, breath and drive: how rough."""
    q = Fraction(low).limit_denominator(60); a = resample_poly(np.asarray(a, float), q.denominator, q.numerator); a = a/(np.abs(a).max()+1e-9); g = np.random.default_rng(seed); f, v = pitch(a, sr); n = len(a)
    wob = np.interp(np.arange(n), np.arange(0, n+400, 400), g.normal(0, 1, n//400+2)[:len(np.arange(0, n+400, 400))]); ph = np.cumsum(2*np.pi*f*(1+.012*wob)/sr)
    slow = np.clip(.65+.35*np.interp(np.arange(n), np.arange(0, n+3000, 3000), g.normal(0, 1, n//3000+3)[:len(np.arange(0, n+3000, 3000))]), .3, 1.1)  # it comes and goes, as it does in a real throat
    a = a*(1+rattle*v*slow*(np.sin(ph/2)+.35*np.sin(ph/3+1)))/(1+rattle*.4*v)
    env = np.sqrt(np.convolve(a*a, np.ones(480)/480, 'same')); a = a+breath*env*band(g.normal(0, 1, n), sr, 900, 5200)*(1+.8*v*np.sin(ph))
    a = a+.22*band(a, sr, 90, 230)+.18*band(a, sr, 1800, 3400); return np.tanh(a/(np.abs(a).max()+1e-9)*drive)/np.tanh(drive)
