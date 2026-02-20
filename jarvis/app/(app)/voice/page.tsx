'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

type VoiceState = 'idle' | 'listening' | 'processing' | 'speaking';

const WAVEFORM_BARS = 20;

export default function VoicePage() {
  const router = useRouter();
  const [state, setState] = useState<VoiceState>('listening');
  const [transcript, setTranscript] = useState('');
  const [response, setResponse] = useState('');
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  const startListening = useCallback(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = window.SpeechRecognition || (window as unknown as { webkitSpeechRecognition: typeof window.SpeechRecognition }).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in your browser. Try Chrome.');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      const text = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join('');
      setTranscript(text);
    };

    recognition.onend = async () => {
      if (transcript) {
        setState('processing');
        try {
          const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: transcript }),
          });

          if (!res.body) return;

          setState('speaking');
          let fullResponse = '';
          const reader = res.body.getReader();
          const decoder = new TextDecoder();

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const text = decoder.decode(value);
            for (const line of text.split('\n')) {
              if (!line.startsWith('data: ')) continue;
              try {
                const event = JSON.parse(line.slice(6));
                if (event.type === 'token') fullResponse += event.token;
                if (event.type === 'done') setResponse(fullResponse);
              } catch { /* ignore */ }
            }
          }

          // TTS via Web Speech API
          if (fullResponse && 'speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(fullResponse.slice(0, 500));
            utterance.onend = () => setState('listening');
            window.speechSynthesis.speak(utterance);
          } else {
            setState('listening');
          }
        } catch {
          setState('listening');
        }
      } else {
        setState('listening');
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    setState('listening');
  }, [transcript]);

  useEffect(() => {
    startListening();
    return () => {
      recognitionRef.current?.abort();
      window.speechSynthesis?.cancel();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleListening() {
    if (state === 'listening') {
      recognitionRef.current?.stop();
      setState('idle');
    } else if (state === 'idle') {
      startListening();
    }
  }

  const isActive = state === 'listening' || state === 'speaking';

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Top bar */}
      <div className="h-14 flex items-center justify-between px-4 border-b border-gray-100">
        <h1 className="font-semibold text-gray-900">Voice Mode</h1>
        <button
          type="button"
          onClick={() => {
            recognitionRef.current?.abort();
            window.speechSynthesis?.cancel();
            router.push('/chat');
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-500 rounded-full text-sm font-medium hover:bg-red-100 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          End
        </button>
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-8 gap-8">
        {/* Pulsing circle */}
        <div className="relative flex items-center justify-center">
          {/* Pulse rings */}
          {isActive && [1, 2, 3].map((i) => (
            <div
              key={i}
              className="voice-ring absolute rounded-full border border-[#1A56DB]/30 bg-[#1A56DB]/5"
              style={{
                width: `${110 + i * 30}px`,
                height: `${110 + i * 30}px`,
                animationDelay: `${(i - 1) * 0.5}s`,
              }}
            />
          ))}

          {/* Main button */}
          <button
            type="button"
            onClick={toggleListening}
            className={cn(
              'relative w-28 h-28 rounded-full flex items-center justify-center transition-all z-10 shadow-xl',
              isActive
                ? 'bg-gradient-to-br from-[#1A56DB] to-blue-400 shadow-[0_8px_32px_rgba(26,86,219,0.4)]'
                : 'bg-gray-300 shadow-[0_8px_32px_rgba(0,0,0,0.15)]'
            )}
            aria-label={state === 'listening' ? 'Tap to pause' : 'Tap to listen'}
          >
            <span className="text-white font-bold text-4xl">J</span>
          </button>
        </div>

        {/* Waveform */}
        {isActive && (
          <div className="flex items-end gap-0.5 h-12">
            {Array.from({ length: WAVEFORM_BARS }).map((_, i) => (
              <div
                key={i}
                className="wave-bar w-1.5 bg-gradient-to-t from-[#1A56DB] to-blue-300 rounded-full"
                style={{
                  height: `${Math.random() * 30 + 8}px`,
                  animationDelay: `${(i * 0.04).toFixed(2)}s`,
                  animationDuration: `${0.6 + Math.random() * 0.4}s`,
                }}
              />
            ))}
          </div>
        )}

        {/* Status */}
        <div className="text-center">
          <p className="text-gray-700 font-medium">
            {state === 'listening' && 'Listening…'}
            {state === 'processing' && 'Processing…'}
            {state === 'speaking' && 'Speaking…'}
            {state === 'idle' && 'Tap to speak'}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {state === 'listening' ? 'Tap to pause' : 'Tap circle to start'}
          </p>
        </div>

        {/* Transcript card */}
        {(transcript || response) && (
          <div className="w-full max-w-sm bg-white border border-[#1A56DB]/20 rounded-2xl p-4 shadow-sm">
            {transcript && (
              <div className="mb-3">
                <p className="text-2xs text-gray-400 font-medium mb-1">YOU</p>
                <p className="text-sm text-gray-700 italic">&ldquo;{transcript}&rdquo;</p>
              </div>
            )}
            {response && (
              <div>
                <p className="text-2xs text-[#1A56DB] font-medium mb-1">JARVIS</p>
                <p className="text-sm text-gray-700 line-clamp-4">{response}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
