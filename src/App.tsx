import { useAudioEngine } from './hooks/useAudioEngine';
import { useComputerKeyboard } from './hooks/useComputerKeyboard';
import { useWebMidi } from './hooks/useWebMidi';
import { Oscilloscope } from './components/Oscilloscope';
import { EffectsChain } from './components/EffectsChain';
import { DeviceBar } from './components/DeviceBar';
import { KeyboardHint } from './components/KeyboardHint';

function App() {
  const { engine, ready, arm, noteOn, noteOff, setMic } = useAudioEngine();

  useComputerKeyboard({ noteOn, noteOff });
  const { inputs: midiInputs, enabled: midiEnabled } = useWebMidi({ noteOn, noteOff });

  return (
    <div className="app-shell scanlines grain min-h-screen flex flex-col">
      {/* Header */}
      <header className="app-header flex items-center justify-between px-6 py-3 border-b border-violet-500/10">
        <div className="logo-group flex items-center gap-3">
          <h1
            className="chromatic text-2xl font-bold tracking-wider neon-text-cyan"
            style={{ fontFamily: 'var(--font-display)' }}
            data-text="VOCODER"
          >
            VOCODER
          </h1>
          <span className="text-[10px] uppercase tracking-[0.3em] opacity-20" style={{ fontFamily: 'var(--font-display)' }}>
            Signal Lab 2049
          </span>
        </div>
      </header>

      {/* Device bar */}
      <DeviceBar
        onArm={arm}
        ready={ready}
        midiInputs={midiInputs.map((i) => ({ id: i.id, name: i.name }))}
        midiEnabled={midiEnabled}
        micStream={engine?.micStream ?? null}
        onMicChange={setMic}
      />

      {/* Main content */}
      <main className="app-main flex-1 flex flex-col gap-4 px-6 py-4">
        {/* Big oscilloscope */}
        <div className="oscilloscope-container max-w-4xl w-full mx-auto">
          {ready ? (
            <Oscilloscope
              micAnalyser={engine?.micAnalyser ?? null}
              outputAnalyser={engine?.outputAnalyser ?? null}
            />
          ) : (
            <div className="crt-bezel">
              <div className="crt-screen flex items-center justify-center" style={{ height: '300px' }}>
                <div className="text-center">
                  <p className="text-sm neon-text-cyan animate-pulse" style={{ fontFamily: 'var(--font-display)' }}>
                    AWAITING SIGNAL
                  </p>
                  <p className="text-[10px] opacity-30 mt-2">
                    Press ARM to initialize audio engine
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Effects chain */}
        <div className="chain-container max-w-6xl w-full mx-auto overflow-x-auto">
          <EffectsChain />
        </div>

        {/* Keyboard hint */}
        <div className="keyboard-container max-w-2xl w-full mx-auto">
          <KeyboardHint />
        </div>
      </main>

      {/* Footer */}
      <footer className="app-footer text-center py-2 text-[9px] opacity-15 border-t border-violet-500/5">
        VOCODER // Tyrell Corp Signal Division &middot; 2049
      </footer>
    </div>
  );
}

export default App;
