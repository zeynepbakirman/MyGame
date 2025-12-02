import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { Character } from '../types';
import { Mic, MicOff, Volume2 } from 'lucide-react';

interface LiveConversationProps {
  character: Character;
}

export const LiveConversation: React.FC<LiveConversationProps> = ({ character }) => {
  const [isActive, setIsActive] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Audio Contexts
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sessionRef = useRef<any>(null); // To hold the active session

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopSession();
    };
  }, []);

  const startSession = async () => {
    try {
      setIsConnecting(true);
      setError(null);

      // Initialize Audio Contexts
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      inputContextRef.current = new AudioContextClass({ sampleRate: 16000 });
      audioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
      nextStartTimeRef.current = 0;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: character.voiceName as any } },
          },
          systemInstruction: `You are ${character.name}, a friendly and excited ${character.id}. You are talking to a 6-year-old child who just won a logic game. Keep sentences short, simple, and very encouraging. Speak in Turkish.`,
        },
        callbacks: {
          onopen: () => {
            console.log('Session opened');
            setIsActive(true);
            setIsConnecting(false);

            // Setup input stream
            if (inputContextRef.current) {
                const source = inputContextRef.current.createMediaStreamSource(stream);
                const scriptProcessor = inputContextRef.current.createScriptProcessor(4096, 1, 1);
                
                scriptProcessor.onaudioprocess = (e) => {
                    if (!sessionRef.current) return;
                    const inputData = e.inputBuffer.getChannelData(0);
                    const pcmBlob = createBlob(inputData);
                    sessionRef.current.sendRealtimeInput({ media: pcmBlob });
                };
                
                source.connect(scriptProcessor);
                scriptProcessor.connect(inputContextRef.current.destination);
            }
          },
          onmessage: async (msg: LiveServerMessage) => {
            const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (base64Audio && audioContextRef.current) {
              const ctx = audioContextRef.current;
              // Decode custom function
              const audioData = decode(base64Audio);
              const audioBuffer = await decodeAudioData(audioData, ctx, 24000, 1);
              
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(ctx.destination);
              
              // Schedule playback
              const now = ctx.currentTime;
              const start = Math.max(nextStartTimeRef.current, now);
              source.start(start);
              nextStartTimeRef.current = start + audioBuffer.duration;
            }
          },
          onclose: () => {
            console.log('Session closed');
            setIsActive(false);
          },
          onerror: (e) => {
            console.error('Session error', e);
            setError("Bağlantı hatası");
            setIsActive(false);
            setIsConnecting(false);
          }
        }
      });

      // Save session reference when promise resolves
      sessionPromise.then(sess => {
          sessionRef.current = sess;
      });

    } catch (err) {
      console.error(err);
      setError("Mikrofon izni gerekli");
      setIsConnecting(false);
    }
  };

  const stopSession = () => {
    if (sessionRef.current) {
        sessionRef.current = null;
    }
    if (inputContextRef.current) inputContextRef.current.close();
    if (audioContextRef.current) audioContextRef.current.close();
    setIsActive(false);
  };

  // Helper functions for Audio
  function createBlob(data: Float32Array) {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
        int16[i] = data[i] * 32768;
    }
    const bytes = new Uint8Array(int16.buffer);
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    const b64 = btoa(binary);
    return {
        data: b64,
        mimeType: 'audio/pcm;rate=16000'
    };
  }

  function decode(base64: string) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }

  async function decodeAudioData(data: Uint8Array, ctx: AudioContext, sampleRate: number, numChannels: number) {
     // DÜZELTME: byteOffset eklendi, böylece ArrayBuffer doğru yerden okunur
     const dataInt16 = new Int16Array(data.buffer, data.byteOffset, data.byteLength / 2);
     const frameCount = dataInt16.length / numChannels;
     const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
     for (let c = 0; c < numChannels; c++) {
         const channelData = buffer.getChannelData(c);
         for (let i = 0; i < frameCount; i++) {
             channelData[i] = dataInt16[i * numChannels + c] / 32768.0;
         }
     }
     return buffer;
  }

  return (
    <div className="mt-6 flex flex-col items-center">
      <p className="text-purple-600 mb-2 font-bold text-lg">
        {isActive ? `${character.name} seni dinliyor!` : `${character.name} ile konuşmak ister misin?`}
      </p>
      <button
        onClick={isActive ? stopSession : startSession}
        className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all transform hover:scale-105 active:scale-95 ${
          isActive ? 'bg-red-500 animate-pulse' : 'bg-purple-500'
        } ${isConnecting ? 'opacity-75 cursor-wait' : ''}`}
        disabled={isConnecting}
      >
        {isConnecting ? (
            <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
        ) : isActive ? (
          <MicOff className="w-10 h-10 text-white" />
        ) : (
          <Mic className="w-10 h-10 text-white" />
        )}
      </button>
      {error && <p className="text-red-500 mt-2 text-sm">{error}</p>}
    </div>
  );
};