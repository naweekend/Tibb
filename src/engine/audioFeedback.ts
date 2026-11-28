let sharedCtx: AudioContext | null = null;
let sharedCompressor: DynamicsCompressorNode | null = null;
let audioUnlocked = false;
let voicesCache: SpeechSynthesisVoice[] = [];
let pendingSpeechTimer: number | null = null;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function getSharedAudioGraph(): { ctx: AudioContext; out: AudioNode } | null {
  const Ctx = getAudioContextConstructor();
  if (!Ctx) return null;

  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new Ctx();
    sharedCompressor = sharedCtx.createDynamicsCompressor();
    sharedCompressor.threshold.setValueAtTime(-14, sharedCtx.currentTime);
    sharedCompressor.knee.setValueAtTime(10, sharedCtx.currentTime);
    sharedCompressor.ratio.setValueAtTime(6, sharedCtx.currentTime);
    sharedCompressor.attack.setValueAtTime(0.001, sharedCtx.currentTime);
    sharedCompressor.release.setValueAtTime(0.12, sharedCtx.currentTime);
    sharedCompressor.connect(sharedCtx.destination);
  }

  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }

  return { ctx: sharedCtx, out: sharedCompressor ?? sharedCtx.destination };
}

export function unlockOfflineAudio(): void {
  if (typeof window === 'undefined') return;
  const graph = getSharedAudioGraph();
  if (graph && !audioUnlocked) {
    try {
      const osc = graph.ctx.createOscillator();
      const gain = graph.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, graph.ctx.currentTime);
      osc.connect(gain);
      gain.connect(graph.out);
      osc.start();
      osc.stop(graph.ctx.currentTime + 0.01);
      audioUnlocked = true;
    } catch {
      // Ignored before gesture
    }
  }
  if ('speechSynthesis' in window) {
    try {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) voicesCache = list;
    } catch {
      // Ignore WebView SpeechSynthesis quirks
    }
  }
}

if (typeof window !== 'undefined') {
  const handleUnlock = () => {
    unlockOfflineAudio();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = () => {
        voicesCache = window.speechSynthesis.getVoices();
      };
    }
  };
  window.addEventListener('pointerdown', handleUnlock, { passive: true, once: true });
  window.addEventListener('keydown', handleUnlock, { passive: true, once: true });
}

export function triggerHapticPulse(pattern: number | number[] = 30): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Optional capability
    }
  }
}

/**
 * Generates a crisp, natural, non-musical percussive click/wood-tap transient.
 */
function triggerNaturalClick(
  ctx: AudioContext,
  out: AudioNode,
  startTime: number,
  startFreq: number,
  endFreq: number,
  peakGain: number,
  durationSec: number
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(startFreq, startTime);
  osc.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), startTime + durationSec);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.002);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + durationSec);

  osc.connect(gain);
  gain.connect(out);
  osc.start(startTime);
  osc.stop(startTime + durationSec + 0.005);
}

/**
 * Natural, non-musical tactile click/pulse feedback for UI taps, alarms, and emergency alerts.
 */
export function playClinicalChime(kind: 'emergency' | 'alarm' | 'tap'): void {
  const graph = getSharedAudioGraph();
  if (!graph) return;

  try {
    const { ctx, out } = graph;
    const now = ctx.currentTime;

    if (kind === 'tap') {
      triggerNaturalClick(ctx, out, now, 1150, 380, 0.55, 0.024);
      triggerHapticPulse(16);
      return;
    }

    if (kind === 'alarm') {
      triggerNaturalClick(ctx, out, now, 1320, 440, 0.85, 0.032);
      triggerNaturalClick(ctx, out, now + 0.11, 1480, 480, 0.90, 0.036);
      triggerHapticPulse([55, 45, 55]);
      return;
    }

    triggerNaturalClick(ctx, out, now, 1600, 520, 0.95, 0.038);
    triggerNaturalClick(ctx, out, now + 0.11, 1600, 520, 0.95, 0.038);
    triggerNaturalClick(ctx, out, now + 0.22, 1750, 580, 0.98, 0.042);
    triggerHapticPulse([90, 50, 90, 50, 120]);
  } catch {
    // Web Audio blocked before user gesture
  }
}

/**
 * Sharp, natural 110 BPM percussive wood-tap metronome click for live CPR / Rescue Breath pacer.
 */
export function playCprBeatTick(isAccent = false): void {
  const graph = getSharedAudioGraph();
  if (!graph) return;

  try {
    const { ctx, out } = graph;
    const now = ctx.currentTime;
    triggerNaturalClick(
      ctx,
      out,
      now,
      isAccent ? 1420 : 1020,
      isAccent ? 420 : 320,
      isAccent ? 0.92 : 0.68,
      isAccent ? 0.034 : 0.026
    );
    if (isAccent) triggerHapticPulse(28);
  } catch {
    // Ignore audio context block
  }
}

export function prepareSpeechText(text: string, lang: 'ur-PK' | 'en-US' = 'en-US'): string {
  const cleaned = (text || '').trim();
  if (!cleaned) return '';

  if (lang === 'ur-PK') {
    return cleaned
      .replace(/\b1122\b/g, 'گیارہ بائیس')
      .replace(/\b115\b/g, 'ایک سو پندرہ')
      .replace(/\b1166\b/g, 'گیارہ چھیاسٹھ')
      .replace(/\bORS\b/gi, 'او آر ایس')
      .replace(/\bCPR\b/gi, 'سی پی آر')
      .replace(/\bBHU\b/gi, 'بی ایچ یو')
      .replace(/mg\/dL/gi, 'ملی گرام فی ڈیسی لیٹر')
      .replace(/mmHg/gi, 'ملی میٹر')
      .replace(/\bBP\b/g, 'بلڈ پریشر')
      .replace(/(\d+)\s*%/g, '$1 فیصد')
      .replace(/(\d+)\s*\/\s*(\d+)/g, '$1 بٹا $2')
      .replace(/[·—|]/g, '، ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  return cleaned
    .replace(/\b1122\b/g, '1 1 2 2')
    .replace(/\b115\b/g, '1 1 5')
    .replace(/\b1166\b/g, '1 1 6 6')
    .replace(/\bORS\b/gi, 'O R S')
    .replace(/\bCPR\b/gi, 'C P R')
    .replace(/\bBHU\b/gi, 'B H U')
    .replace(/mg\/dL/gi, 'milligrams per deciliter')
    .replace(/mmHg/gi, 'millimeters of mercury')
    .replace(/\bBP\b/g, 'blood pressure')
    .replace(/(\d+)\s*°F/gi, '$1 degrees Fahrenheit')
    .replace(/(\d+)\s*°C/gi, '$1 degrees Celsius')
    .replace(/(\d+)\s*%/g, '$1 percent')
    .replace(/(\d+)\s*\/\s*(\d+)/g, '$1 over $2')
    .replace(/[·—|]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

const URDU_WORD_PHONETICS: Array<[RegExp, string]> = [
  [/گیارہ بائیس/g, 'gyara bais'],
  [/فوری|فوراً/g, 'fauran'],
  [/ہسپتال/g, 'haspatal'],
  [/کال کریں/g, 'call karein'],
  [/دوائی|دوا/g, 'dawa'],
  [/مریض/g, 'mareez'],
  [/بلڈ پریشر/g, 'blood pressure'],
  [/شوگر/g, 'sugar'],
  [/سانس/g, 'saans'],
  [/سینے/g, 'seenay'],
  [/درد/g, 'dard'],
  [/بخار/g, 'bukhar'],
  [/پانی/g, 'paani'],
  [/آرام/g, 'aaraam'],
  [/وقت/g, 'waqt'],
  [/ڈاکٹر/g, 'doctor'],
  [/خون/g, 'khoon'],
  [/بچے/g, 'bachay'],
  [/شہد/g, 'shehad'],
  [/او آر ایس/g, 'O R S'],
  [/سی پی آر/g, 'C P R'],
  [/بی ایچ یو/g, 'B H U'],
  [/ملی میٹر/g, 'millimeter'],
  [/فیصد/g, 'feesad'],
  [/بٹا/g, 'bata'],
  [/اور/g, 'aur'],
  [/میں/g, 'mein'],
  [/کی/g, 'ki'],
  [/کا/g, 'ka'],
  [/کے/g, 'ke'],
  [/کو/g, 'ko'],
  [/سے/g, 'se'],
  [/پر/g, 'par'],
  [/ہے/g, 'hai'],
  [/ہیں/g, 'hain'],
  [/نہیں/g, 'nahi'],
];

const URDU_CHAR_MAP: Record<string, string> = {
  ا: 'a', آ: 'aa', ب: 'b', پ: 'p', ت: 't', ٹ: 't', ث: 's',
  ج: 'j', چ: 'ch', ح: 'h', خ: 'kh', د: 'd', ڈ: 'd', ذ: 'z',
  ر: 'r', ڑ: 'r', ز: 'z', ژ: 'zh', س: 's', ش: 'sh', ص: 's',
  ض: 'z', ط: 't', ظ: 'z', ع: 'a', غ: 'gh', ف: 'f', ق: 'q',
  ک: 'k', گ: 'g', ل: 'l', م: 'm', ن: 'n', ں: 'n', و: 'o',
  ہ: 'h', ھ: 'h', ء: '', ی: 'i', ے: 'e', ئ: 'y', '۔': '.', '،': ',',
};

/**
 * Fallback phonetic transliterator used ONLY when the OS/browser has no Urdu TTS voice installed,
 * ensuring Urdu guidance still plays aloud cleanly instead of failing silently.
 */
export function transliterateUrduToRomanPhonetic(text: string): string {
  let out = text;
  for (const [re, rep] of URDU_WORD_PHONETICS) {
    out = out.replace(re, rep);
  }
  let result = '';
  for (const ch of out) {
    result += URDU_CHAR_MAP[ch] ?? ch;
  }
  return result.replace(/\s+/g, ' ').trim();
}

const PREFERRED_CLEAR_VOICE_RE =
  /(natural|neural|google|asad|uzma|salman|nauman|mark|david|daniel|george|rishi|guy|andrew|aria|jenny)/i;

export function selectPreferredMaleVoice(
  voices: SpeechSynthesisVoice[],
  lang: 'ur-PK' | 'en-US'
): SpeechSynthesisVoice | undefined {
  if (!voices || voices.length === 0) return undefined;
  const exact = lang.toLowerCase();
  const prefix = lang.slice(0, 2).toLowerCase();

  const exactPool = voices.filter((v) => v.lang.toLowerCase() === exact);
  const prefixPool = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const candidates = exactPool.length > 0 ? exactPool : prefixPool;

  if (candidates.length === 0) {
    return undefined;
  }

  return (
    candidates.find((v) => PREFERRED_CLEAR_VOICE_RE.test(v.name) && v.localService) ||
    candidates.find((v) => PREFERRED_CLEAR_VOICE_RE.test(v.name)) ||
    candidates.find((v) => v.localService) ||
    candidates[0]
  );
}

async function resolveAvailableVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const current = window.speechSynthesis.getVoices();
  if (current.length > 0) {
    voicesCache = current;
    return current;
  }
  if (voicesCache.length > 0) return voicesCache;

  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(window.speechSynthesis.getVoices()), 160);
    window.speechSynthesis.onvoiceschanged = () => {
      window.clearTimeout(timer);
      const loaded = window.speechSynthesis.getVoices();
      voicesCache = loaded;
      resolve(loaded);
    };
  });
}

export function stopOfflineSpeech(): void {
  if (typeof window === 'undefined') return;
  if (pendingSpeechTimer !== null) {
    window.clearTimeout(pendingSpeechTimer);
    pendingSpeechTimer = null;
  }
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore WebView SpeechSynthesis errors
    }
  }
}

export async function speakOfflineGuidance(text: string, lang: 'ur-PK' | 'en-US' = 'ur-PK'): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  unlockOfflineAudio();

  const normalized = prepareSpeechText(text, lang);
  if (!normalized) return false;

  if ('speechSynthesis' in window) {
    try {
      stopOfflineSpeech();
      const voices = await resolveAvailableVoices();
      const matched = selectPreferredMaleVoice(voices, lang);

      // If user requested Urdu but OS has no Urdu TTS voice installed, use phonetic Roman-Urdu on an English/South-Asian voice
      const hasUrduScript = /[\u0600-\u06FF]/.test(normalized);
      const usePhoneticFallback = lang === 'ur-PK' && !matched && hasUrduScript;
      const spokenText = usePhoneticFallback ? transliterateUrduToRomanPhonetic(normalized) : normalized;
      const fallbackVoice = usePhoneticFallback
        ? voices.find((v) => v.lang.toLowerCase().startsWith('en-in') || v.lang.toLowerCase().startsWith('en-gb')) ||
          selectPreferredMaleVoice(voices, 'en-US')
        : matched;

      const utterance = new SpeechSynthesisUtterance(spokenText);
      if (fallbackVoice) {
        utterance.voice = fallbackVoice;
        utterance.lang = fallbackVoice.lang;
      } else {
        utterance.lang = usePhoneticFallback ? 'en-IN' : lang;
      }
      utterance.volume = 1.0;
      utterance.rate = lang === 'ur-PK' ? 0.94 : 1.0;
      utterance.pitch = 1.0;
      utterance.onerror = () => {
        playClinicalChime('alarm');
      };

      // Small delay after cancel() prevents Chromium/WebView from swallowing the new utterance
      pendingSpeechTimer = window.setTimeout(() => {
        pendingSpeechTimer = null;
        try {
          window.speechSynthesis.resume();
          window.speechSynthesis.speak(utterance);
        } catch {
          playClinicalChime('alarm');
        }
      }, 45);
      return true;
    } catch {
      playClinicalChime('alarm');
      return false;
    }
  }

  playClinicalChime('alarm');
  return false;
}
