'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { X, Mic } from 'lucide-react'

export function VoiceView() {
  const router = useRouter()
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [lastTranscript, setLastTranscript] = useState('')
  const [waveHeights, setWaveHeights] = useState<number[]>(Array(20).fill(6))
  const recognitionRef = useRef<any>(null)
  const animFrameRef = useRef<number>()

  const animateWave = useCallback(() => {
    if (!isListening) return
    setWaveHeights(prev => prev.map(() => Math.random() * 24 + 4))
    animFrameRef.current = requestAnimationFrame(() => setTimeout(animateWave, 80))
  }, [isListening])

  useEffect(() => {
    if (isListening) animateWave()
    else { setWaveHeights(Array(20).fill(6)); cancelAnimationFrame(animFrameRef.current!) }
    return () => cancelAnimationFrame(animFrameRef.current!)
  }, [isListening, animateWave])

  const toggleListening = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      alert('Speech recognition not supported in this browser')
      return
    }

    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
    } else {
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      const recognition = new SR()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = 'en-US'

      recognition.onresult = (e: any) => {
        let interim = '', final = ''
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) final += e.results[i][0].transcript
          else interim += e.results[i][0].transcript
        }
        setTranscript(interim)
        if (final) { setLastTranscript(final); setTranscript('') }
      }
      recognition.onend = () => setIsListening(false)
      recognition.start()
      recognitionRef.current = recognition
      setIsListening(true)
    }
  }

  const sendToChat = () => {
    const text = lastTranscript || transcript
    if (text) {
      sessionStorage.setItem('jarvis_voice_input', text)
      router.push('/chat')
    }
  }

  return (
    <div className="flex flex-col h-full bg-white items-center justify-center relative overflow-hidden">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb]">
        <h1 className="font-semibold text-[#111827]">Voice Mode</h1>
        <button onClick={() => router.push('/chat')} className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 text-red-500 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors">
          <X size={14} />End
        </button>
      </div>

      {/* Pulse rings */}
      <div className="relative flex items-center justify-center mb-8">
        {isListening && [1, 2, 3].map(i => (
          <div key={i} className="absolute rounded-full border-2 border-[#1a56db]/20 animate-pulse-ring"
            style={{ width: 110 + i * 40, height: 110 + i * 40, animationDelay: `${i * 0.4}s` }} />
        ))}
        <button onClick={toggleListening}
          className={`w-28 h-28 rounded-full flex items-center justify-center shadow-lg transition-all active:scale-95 ${isListening ? 'bg-gradient-to-br from-[#1a56db] to-[#60a5fa]' : 'bg-[#f2f4f7] hover:bg-[#e5e7eb]'}`}>
          <span className={`font-bold text-3xl ${isListening ? 'text-white' : 'text-[#6b7280]'}`}>
            {isListening ? 'J' : <Mic size={32} className="text-[#6b7280]" />}
          </span>
        </button>
      </div>

      {/* Waveform */}
      <div className="flex items-center gap-0.5 h-8 mb-6">
        {waveHeights.map((h, i) => (
          <div key={i} className="w-1.5 rounded-full bg-gradient-to-t from-[#1a56db] to-[#60a5fa] transition-all duration-75"
            style={{ height: h, opacity: isListening ? 1 : 0.3 }} />
        ))}
      </div>

      {/* Status */}
      <p className="text-sm font-medium text-[#374151] mb-1">
        {isListening ? 'Listening…' : 'Tap to speak'}
      </p>
      <p className="text-xs text-[#9ca3af]">{isListening ? 'Tap to pause' : 'Touch the orb to activate voice'}</p>

      {/* Live transcript */}
      {(transcript || lastTranscript) && (
        <div className="mx-6 mt-8 p-4 bg-[#f8f9fa] border border-[#e5e7eb] rounded-2xl max-w-sm w-full">
          <p className="text-xs text-[#9ca3af] mb-1.5">Transcript</p>
          <p className="text-sm text-[#374151] italic">{transcript || lastTranscript}</p>
          {!isListening && lastTranscript && (
            <button onClick={sendToChat} className="mt-3 w-full py-2 bg-[#1a56db] text-white text-sm font-medium rounded-xl hover:bg-[#1647c0] transition-colors">
              Send to JARVIS
            </button>
          )}
        </div>
      )}
    </div>
  )
}
