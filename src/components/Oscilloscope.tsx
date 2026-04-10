import { useRef, useEffect } from 'react';
import { CRTFrame } from './CRTFrame';

interface OscilloscopeProps {
  micAnalyser: AnalyserNode | null;
  outputAnalyser: AnalyserNode | null;
}

export function Oscilloscope({ micAnalyser, outputAnalyser }: OscilloscopeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // High-DPI
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    // Buffers
    const micData = new Float32Array(micAnalyser?.fftSize ?? 2048);
    const fftData = new Uint8Array(outputAnalyser?.frequencyBinCount ?? 1024);

    const draw = () => {
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;

      // Clear
      ctx.fillStyle = '#020108';
      ctx.fillRect(0, 0, w, h);

      // ── Layer 1: Mic waveform (cyan) ──
      if (micAnalyser) {
        micAnalyser.getFloatTimeDomainData(micData);

        // Glow pass
        ctx.strokeStyle = 'rgba(21, 247, 255, 0.25)';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#15f7ff';
        ctx.shadowBlur = 12;
        drawWaveform(ctx, micData, w, h);

        // Crisp pass
        ctx.strokeStyle = '#15f7ff';
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 0;
        drawWaveform(ctx, micData, w, h);
      }

      // ── Layer 2: Output FFT bars (magenta) ──
      if (outputAnalyser) {
        outputAnalyser.getByteFrequencyData(fftData);
        drawFFTBars(ctx, fftData, w, h);
      }

      // ── Center line ──
      ctx.strokeStyle = 'rgba(138, 43, 226, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [micAnalyser, outputAnalyser]);

  return (
    <CRTFrame>
      <canvas
        ref={canvasRef}
        className="oscilloscope-canvas w-full"
        style={{ height: '300px', display: 'block' }}
      />
    </CRTFrame>
  );
}

function drawWaveform(ctx: CanvasRenderingContext2D, data: Float32Array, w: number, h: number) {
  const mid = h / 2;
  const step = w / data.length;

  ctx.beginPath();
  for (let i = 0; i < data.length; i++) {
    const x = i * step;
    const y = mid + data[i] * mid * 0.9;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawFFTBars(ctx: CanvasRenderingContext2D, data: Uint8Array, w: number, h: number) {
  // Show ~64 bars, log-spaced
  const barCount = 64;
  const barWidth = (w / barCount) * 0.7;
  const gap = (w / barCount) * 0.3;

  for (let i = 0; i < barCount; i++) {
    // Log-space index into FFT data
    const logIndex = Math.pow(i / barCount, 2) * (data.length * 0.5);
    const dataIndex = Math.min(Math.floor(logIndex), data.length - 1);
    const value = data[dataIndex] / 255;
    const barHeight = value * h * 0.65;

    const x = i * (barWidth + gap) + gap / 2;
    const y = h - barHeight;

    // Gradient from magenta to amber at top
    const intensity = value;
    const r = Math.round(255 * (0.18 + intensity * 0.82));
    const g = Math.round(46 + intensity * 123);
    const b = Math.round(136 - intensity * 59);

    ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.6 + intensity * 0.4})`;
    ctx.shadowColor = `rgba(${r}, ${g}, ${b}, 0.4)`;
    ctx.shadowBlur = 6;
    ctx.fillRect(x, y, barWidth, barHeight);
  }
  ctx.shadowBlur = 0;
}
