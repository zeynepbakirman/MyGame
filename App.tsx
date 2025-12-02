import React, { useState, useEffect } from 'react';
import { GameStage, Character } from './types';
import { CHARACTERS, PUZZLE_ROWS, ANIMALS_FOR_MEMORY } from './constants';
import { generateSpeech } from './services/geminiService';
import { Volume2, RotateCcw, Palette, Check, Brush, Star } from 'lucide-react';
import { LiveConversation } from './components/LiveConversation';
import confetti from 'canvas-confetti';

// --- TİPLER VE SABİTLER ---

const NEW_CHARACTER_NAMES = ['Pamuk', 'Boncuk', 'Fındık', 'Zeytin', 'Limon', 'Şeker', 'Benekli', 'Gofret', 'Sütlaç', 'Tarçın'];
const COLORS = ['#FFFFFF', '#FF6B6B', '#4ECDC4', '#FFE66D', '#FF9F43', '#A8E6CF', '#D4A5A5', '#96CEB4'];

// YENİ TİP: Hayvanın farklı bölgelerinin renklerini tutan obje
interface AnimalColors {
  face: string;
  earLeft: string;
  earRight: string;
}

// YENİ: SVG Bileşenleri artık renk objesini ve bölge boyama fonksiyonunu alıyor
const CuteCat = ({ colors, onPaintRegion }: { colors: AnimalColors, onPaintRegion: (region: keyof AnimalColors) => void }) => (
  <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-lg">
     {/* Sol Kulak */}
     <path d="M40 60 L60 10 L90 50" fill={colors.earLeft} stroke="black" strokeWidth="4" onClick={() => onPaintRegion('earLeft')} className="cursor-pointer hover:opacity-80"/>
     {/* Sağ Kulak */}
     <path d="M160 60 L140 10 L110 50" fill={colors.earRight} stroke="black" strokeWidth="4" onClick={() => onPaintRegion('earRight')} className="cursor-pointer hover:opacity-80"/>
     {/* Yüz */}
     <circle cx="100" cy="100" r="70" fill={colors.face} stroke="black" strokeWidth="4" onClick={() => onPaintRegion('face')} className="cursor-pointer hover:opacity-80"/>
     
     {/* Sabit Detaylar */}
     <circle cx="75" cy="90" r="8" fill="black" className="pointer-events-none"/>
     <circle cx="125" cy="90" r="8" fill="black" className="pointer-events-none"/>
     <path d="M95 110 L105 110 L100 120 Z" fill="pink" className="pointer-events-none"/>
     <path d="M100 120 Q80 140 70 125 M100 120 Q120 140 130 125" fill="none" stroke="black" strokeWidth="3" className="pointer-events-none"/>
  </svg>
);

const CuteBear = ({ colors, onPaintRegion }: { colors: AnimalColors, onPaintRegion: (region: keyof AnimalColors) => void }) => (
    <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-lg">
       {/* Sol Kulak */}
       <circle cx="40" cy="50" r="25" fill={colors.earLeft} stroke="black" strokeWidth="4" onClick={() => onPaintRegion('earLeft')} className="cursor-pointer hover:opacity-80"/>
       {/* Sağ Kulak */}
       <circle cx="160" cy="50" r="25" fill={colors.earRight} stroke="black" strokeWidth="4" onClick={() => onPaintRegion('earRight')} className="cursor-pointer hover:opacity-80"/>
       {/* Yüz */}
       <circle cx="100" cy="100" r="75" fill={colors.face} stroke="black" strokeWidth="4" onClick={() => onPaintRegion('face')} className="cursor-pointer hover:opacity-80"/>

       {/* Sabit Detaylar */}
       <circle cx="70" cy="85" r="8" fill="black" className="pointer-events-none"/>
       <circle cx="130" cy="85" r="8" fill="black" className="pointer-events-none"/>
       <ellipse cx="100" cy="120" rx="30" ry="20" fill="white" opacity="0.6" className="pointer-events-none"/>
       <circle cx="100" cy="115" r="10" fill="black" className="pointer-events-none"/>
    </svg>
);

const CuteRabbit = ({ colors, onPaintRegion }: { colors: AnimalColors, onPaintRegion: (region: keyof AnimalColors) => void }) => (
    <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-lg">
       {/* Sol Kulak */}
       <ellipse cx="65" cy="50" rx="15" ry="45" fill={colors.earLeft} stroke="black" strokeWidth="4" onClick={() => onPaintRegion('earLeft')} className="cursor-pointer hover:opacity-80"/>
       {/* Sağ Kulak */}
       <ellipse cx="135" cy="50" rx="15" ry="45" fill={colors.earRight} stroke="black" strokeWidth="4" onClick={() => onPaintRegion('earRight')} className="cursor-pointer hover:opacity-80"/>
       {/* Yüz */}
       <circle cx="100" cy="110" r="65" fill={colors.face} stroke="black" strokeWidth="4" onClick={() => onPaintRegion('face')} className="cursor-pointer hover:opacity-80"/>

       {/* Sabit Detaylar */}
       <circle cx="75" cy="100" r="8" fill="black" className="pointer-events-none"/>
       <circle cx="125" cy="100" r="8" fill="black" className="pointer-events-none"/>
       <circle cx="100" cy="120" r="5" fill="pink" className="pointer-events-none"/>
       <path d="M50 120 L20 115 M50 125 L20 130 M150 120 L180 115 M150 125 L180 130" stroke="black" strokeWidth="2" className="pointer-events-none"/>
    </svg>
);

interface MemoryCard {
  id: number;
  animalId: string;
  isFlipped: boolean;
  isMatched: boolean;
}

export default function App() {
  const [stage, setStage] = useState<GameStage>(GameStage.CHARACTER_SELECT);
  const [characters, setCharacters] = useState<Character[]>(CHARACTERS);
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // --- PUZZLE STATE ---
  const [currentPuzzleData, setCurrentPuzzleData] = useState<{
    hints: typeof PUZZLE_ROWS;
    questionAnimals: string[];
    options: { val: number; correct: boolean }[];
  } | null>(null);
  const [wrongOptionId, setWrongOptionId] = useState<number | null>(null);

  // --- MEMORY GAME STATE ---
  const [memoryCards, setMemoryCards] = useState<MemoryCard[]>([]);
  const [flippedCards, setFlippedCards] = useState<number[]>([]);
  const [memoryLevel, setMemoryLevel] = useState<number>(1); 
  const [completedLevels, setCompletedLevels] = useState<number>(0);

  // --- CELEBRATION (BOYAMA) STATE ---
  const [celebrationMode, setCelebrationMode] = useState<'SELECT' | 'PAINT' | 'DANCE'>('SELECT');
  const [selectedPaintAnimalId, setSelectedPaintAnimalId] = useState<string | null>(null);
  const [currentPaintColor, setCurrentPaintColor] = useState<string>('#FFFFFF'); 
  const [animalColors, setAnimalColors] = useState<AnimalColors>({ face: '#FFFFFF', earLeft: '#FFFFFF', earRight: '#FFFFFF' });
  const [newCharacterName, setNewCharacterName] = useState<string | null>(null);

  // --- SES YARDIMCISI (DÜZELTİLDİ) ---
  const playInstruction = async (text: string) => {
    if (!selectedCharacter) return;
    setIsPlayingAudio(true);
    try {
      // Artık generateSpeech doğrudan konuşuyor, veri döndürmüyor. decodeAudioData GEREKMEZ.
      await generateSpeech(text, selectedCharacter.voiceName);
    } catch (e) {
      console.error("Ses hatası:", e);
    } finally {
      setIsPlayingAudio(false);
    }
  };

  // --- OYUN MANTIĞI YARDIMCILARI ---

  const generateRandomPuzzle = () => {
    const shuffledRows = [...PUZZLE_ROWS].sort(() => 0.5 - Math.random());
    const selectedHints = shuffledRows.slice(0, 3);
    const questionRow = selectedHints[Math.floor(Math.random() * selectedHints.length)];
    const questionAnimals = questionRow.items.map(item => item.emoji);
    const correctValue = parseInt(questionRow.result.replace(/\s/g, ''), 10);

    const options = [{ val: correctValue, correct: true }];
    while (options.length < 3) {
        const randomVal = Math.floor(Math.random() * 900) + 100;
        if (!options.some(o => o.val === randomVal)) {
            options.push({ val: randomVal, correct: false });
        }
    }
    const shuffledOptions = options.sort(() => 0.5 - Math.random());
    setCurrentPuzzleData({ hints: selectedHints, questionAnimals, options: shuffledOptions });
  };

  const initializeMemoryGame = () => {
    const pairCount = memoryLevel === 1 ? 2 : 3; 
    const shuffledAnimals = [...ANIMALS_FOR_MEMORY].sort(() => 0.5 - Math.random());
    const selectedAnimals = shuffledAnimals.slice(0, pairCount);

    let cards: MemoryCard[] = [];
    selectedAnimals.forEach(animal => {
        cards.push({ id: cards.length, animalId: animal.id, isFlipped: false, isMatched: false });
        cards.push({ id: cards.length, animalId: animal.id, isFlipped: false, isMatched: false });
    });
    
    setMemoryCards(cards.sort(() => 0.5 - Math.random()));
    setFlippedCards([]);
  };

  // --- EVENT HANDLERS ---

  const handleCharacterSelect = (char: Character) => {
    setSelectedCharacter(char);
    setTimeout(() => {
        setStage(GameStage.PUZZLE);
    }, 400);
  };

  const handleOptionClick = (value: number, isCorrect: boolean) => {
    if (isCorrect) {
        playInstruction("Tebrikler! Doğru cevap. Şimdi hafıza oyunu zamanı!");
        setTimeout(() => {
            setStage(GameStage.MEMORY_GAME);
        }, 1000);
    } else {
        setWrongOptionId(value);
        playInstruction("Yanlış yaptın, tekrar dene!");
        setTimeout(() => setWrongOptionId(null), 500);
    }
  };

  const handleCardClick = (id: number) => {
    if (flippedCards.length === 2 || memoryCards.find(c => c.id === id)?.isFlipped || memoryCards.find(c => c.id === id)?.isMatched) {
        return;
    }

    const newCards = memoryCards.map(card => 
        card.id === id ? { ...card, isFlipped: true } : card
    );
    setMemoryCards(newCards);
    
    const newFlipped = [...flippedCards, id];
    setFlippedCards(newFlipped);

    if (newFlipped.length === 2) {
        const card1 = newCards.find(c => c.id === newFlipped[0]);
        const card2 = newCards.find(c => c.id === newFlipped[1]);

        if (card1 && card2 && card1.animalId === card2.animalId) {
            playInstruction("Süper! Eşleştiler.");
            setTimeout(() => {
                setMemoryCards(prev => prev.map(card => 
                    card.id === newFlipped[0] || card.id === newFlipped[1] 
                    ? { ...card, isMatched: true } : card
                ));
                setFlippedCards([]);
            }, 800);
        } else {
            setTimeout(() => {
                setMemoryCards(prev => prev.map(card => 
                    card.id === newFlipped[0] || card.id === newFlipped[1] 
                    ? { ...card, isFlipped: false } : card
                ));
                setFlippedCards([]);
            }, 1000);
        }
    }
  };

  const handleReset = () => {
    setStage(GameStage.CHARACTER_SELECT);
    setSelectedCharacter(null);
    setWrongOptionId(null);
    setCurrentPuzzleData(null);
    setCelebrationMode('SELECT');
    setSelectedPaintAnimalId(null);
    setAnimalColors({ face: '#FFFFFF', earLeft: '#FFFFFF', earRight: '#FFFFFF' });
    setNewCharacterName(null);
    setMemoryLevel(1);
    setCompletedLevels(0);
    setMemoryCards([]); 
  };

  const handleResetWithNewCharacter = () => {
    if (selectedPaintAnimalId && newCharacterName) {
        const newCharId = `char_${characters.length + 1}`;
        const emojiMap: {[key: string]: string} = { 'cat': '🐱', 'bear': '🐻', 'rabbit': '🐰' };
        
        const newCharacter: Character = {
            id: newCharId,
            name: newCharacterName,
            emoji: emojiMap[selectedPaintAnimalId] || '🐾',
            color: ['bg-blue-100', 'bg-green-100', 'bg-yellow-100'][Math.floor(Math.random() * 3)],
            shadowColor: ['shadow-blue-200', 'shadow-green-200', 'shadow-yellow-200'][Math.floor(Math.random() * 3)],
            voiceName: selectedCharacter?.voiceName || 'tr-TR-Wavenet-A'
        };
        setCharacters([...characters, newCharacter]);
    }
    handleReset();
  };

  // --- CELEBRATION EVENTS ---
  const handleSelectDancePartner = (animalId: string) => {
    setSelectedPaintAnimalId(animalId);
    setAnimalColors({ face: '#FFFFFF', earLeft: '#FFFFFF', earRight: '#FFFFFF' }); 
    setCelebrationMode('PAINT');
    playInstruction("Hadi onu istediğin renge boyayalım!");
  };

  const handlePaintRegion = (region: keyof AnimalColors) => {
      setAnimalColors(prev => ({ ...prev, [region]: currentPaintColor }));
  };

  const startParty = () => {
    setCelebrationMode('DANCE');
    if (!newCharacterName) {
        const availableNames = NEW_CHARACTER_NAMES.filter(n => !characters.some(c => c.name === n));
        const randomName = availableNames.length > 0 
            ? availableNames[Math.floor(Math.random() * availableNames.length)] 
            : NEW_CHARACTER_NAMES[Math.floor(Math.random() * NEW_CHARACTER_NAMES.length)];
        setNewCharacterName(randomName);
        playInstruction(`Yaşasın! Parti zamanı! Yeni arkadaşının adı ${randomName} olsun mu?`);
    } else {
        playInstruction(`Parti başlasın!`);
    }

    const duration = 3000;
    const end = Date.now() + duration;
    const dominantColor = animalColors.face === '#FFFFFF' ? '#FFD700' : animalColors.face;

    (function frame() {
      confetti({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 }, colors: [dominantColor, '#FFC0CB', '#87CEEB'] });
      confetti({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 }, colors: [dominantColor, '#FFC0CB', '#87CEEB'] });
      if (Date.now() < end) requestAnimationFrame(frame);
    }());
  };

  // --- EFFECTS ---

  useEffect(() => {
    if (stage === GameStage.PUZZLE) {
        generateRandomPuzzle();
        if (selectedCharacter) setTimeout(() => playInstruction(`Merhaba ben ${selectedCharacter.name}! Resimlere bak, sayıları bul ve şifreyi çöz!`), 500);
    }
  }, [stage]);

  useEffect(() => {
    if (stage === GameStage.MEMORY_GAME) {
        initializeMemoryGame();
        if (memoryLevel === 1 && selectedCharacter) {
             setTimeout(() => playInstruction("Kartları eşleştirelim! Bakalım ne kadar hızlısın?"), 500);
        } else if (memoryLevel === 2) {
             setTimeout(() => playInstruction("Harikasın! Şimdi biraz daha zorlaşacak."), 500);
        }
    }
  }, [stage, memoryLevel]);

  useEffect(() => {
      if (stage === GameStage.MEMORY_GAME && memoryCards.length > 0) {
          const allMatched = memoryCards.every(card => card.isMatched);
          if (allMatched) {
              if (memoryLevel === 1) {
                  setCompletedLevels(1); 
                  setMemoryCards([]); 
                  setTimeout(() => {
                      setMemoryLevel(2); 
                  }, 1500);
              } else {
                  setCompletedLevels(2);
                  playInstruction("İnanılmazsın! Tüm oyunları kazandın!");
                  setTimeout(() => {
                      setStage(GameStage.CELEBRATION);
                  }, 2000);
              }
          }
      }
  }, [memoryCards, stage, memoryLevel]);

  useEffect(() => {
    if (stage === GameStage.CELEBRATION && celebrationMode === 'SELECT' && selectedCharacter) {
         playInstruction(`Harikasın! Şimdi bana bir dans arkadaşı seç!`);
    }
  }, [stage, celebrationMode]);

  const renderSelectedAnimalSVG = (id: string, colors: AnimalColors, onPaintRegion: (region: keyof AnimalColors) => void) => {
      switch(id) {
          case 'cat': return <CuteCat colors={colors} onPaintRegion={onPaintRegion} />;
          case 'bear': return <CuteBear colors={colors} onPaintRegion={onPaintRegion} />;
          case 'rabbit': return <CuteRabbit colors={colors} onPaintRegion={onPaintRegion} />;
          default: return null;
      }
  };
  
  const getAnimalSVGForMemory = (animalId: string) => {
    const animal = ANIMALS_FOR_MEMORY.find(a => a.id === animalId);
    return animal ? <span className="text-5xl">{animal.emoji}</span> : null;
  };

  const renderCharacterSelect = () => (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 space-y-8 animate-float">
      <h1 className="text-4xl md:text-5xl font-bold text-purple-600 text-center mb-8 drop-shadow-sm">
        Karakterini Seç
      </h1>
      <div className="flex flex-wrap justify-center gap-6">
        {characters.map((char) => (
          <button
            key={char.id}
            onClick={() => handleCharacterSelect(char)}
            className={`${char.color} ${char.shadowColor} w-32 h-44 md:w-40 md:h-52 rounded-3xl shadow-xl border-4 border-white flex flex-col items-center justify-center space-y-4 transform transition-all duration-300 hover:scale-110 active:scale-95 group`}
          >
            <span className="text-6xl group-hover:animate-bounce">{char.emoji}</span>
            <span className="text-xl font-bold text-gray-700">{char.name}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const renderPuzzle = () => {
    if (!currentPuzzleData) return <div className="flex justify-center items-center min-h-screen">Yükleniyor...</div>;
    return (
    <div className="flex flex-col items-center min-h-screen p-2 md:p-6 max-w-lg mx-auto w-full animate-fadeIn">
      <div className="w-full flex justify-between items-center mb-4 mt-2">
        <button onClick={handleReset} className="p-2 bg-white rounded-full shadow text-gray-400 hover:text-red-500"><RotateCcw size={24} /></button>
        <div className="flex items-center space-x-2 bg-white px-4 py-2 rounded-full shadow-md"><span className="text-2xl">{selectedCharacter?.emoji}</span><span className="font-bold text-purple-600">{selectedCharacter?.name}</span></div>
        <button onClick={() => playInstruction("Resimlere bak, sayıları bul ve şifreyi çöz!")} className={`p-2 bg-white rounded-full shadow ${isPlayingAudio ? 'text-purple-600 animate-pulse' : 'text-gray-400'}`}><Volume2 size={24} /></button>
      </div>

      <h2 className="text-3xl font-bold text-gray-700 mb-4">Şifreyi Çöz</h2>
      <div className="bg-white rounded-3xl shadow-lg border-4 border-yellow-100 p-4 w-full mb-6">
          <p className="text-center text-yellow-600 font-bold mb-2">İpuçları</p>
          {currentPuzzleData.hints.map((row, idx) => (
              <div key={idx} className="flex items-center justify-between bg-gray-50 rounded-xl p-2 mb-2">
                  <div className="flex space-x-2 text-3xl">{row.items.map((item, i) => <span key={i}>{item.emoji}</span>)}</div>
                  <div className="text-gray-400">➜</div>
                  <div className="flex space-x-3 text-3xl font-bold text-pink-500">{row.result.split('  ').map((num, i) => <span key={i}>{num}</span>)}</div>
              </div>
          ))}
      </div>
      <div className="bg-gray-200 rounded-3xl p-4 w-full flex items-center justify-center space-x-4 mb-8 shadow-inner">
          {currentPuzzleData.questionAnimals.map((emoji, idx) => (<div key={idx} className="flex flex-col items-center"><span className="text-5xl drop-shadow-md">{emoji}</span></div>))}
          <span className="text-5xl font-bold text-gray-600">=</span>
          <span className="text-6xl font-bold text-gray-700">?</span>
      </div>
      <div className="flex justify-center gap-4 w-full">
          {currentPuzzleData.options.map((opt) => (
              <button key={opt.val} onClick={() => handleOptionClick(opt.val, opt.correct)} className={`w-24 h-16 md:w-32 md:h-20 bg-green-500 hover:bg-green-600 text-white text-2xl md:text-3xl font-bold rounded-2xl shadow-lg border-b-4 border-green-700 active:translate-y-1 transition-all ${wrongOptionId === opt.val ? 'animate-shake bg-red-500 border-red-700' : ''}`}>{opt.val}</button>
          ))}
      </div>
    </div>
  );
  };

  const renderMemoryGame = () => (
    <div className="flex flex-col items-center min-h-screen p-4 bg-blue-50 animate-fadeIn">
        <div className="flex items-center justify-between w-full max-w-md mb-6">
            <h2 className="text-4xl font-bold text-blue-600">Hafıza Oyunu</h2>
            <div className="flex gap-2 bg-white px-4 py-2 rounded-full shadow-md">
                <Star size={32} className={`${completedLevels >= 1 ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} transition-all duration-500`} />
                <Star size={32} className={`${completedLevels >= 2 ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'} transition-all duration-500`} />
            </div>
        </div>

        <div className={`grid ${memoryLevel === 1 ? 'grid-cols-2' : 'grid-cols-3'} gap-4 max-w-md w-full transition-all duration-500`}>
            {memoryCards.map((card) => (
                <div 
                    key={card.id} 
                    onClick={() => handleCardClick(card.id)}
                    className={`
                        h-24 md:h-32 rounded-2xl shadow-lg cursor-pointer 
                        transition-all duration-300 transform
                        flex items-center justify-center
                        ${card.isFlipped || card.isMatched ? 'bg-white rotate-y-180' : 'bg-blue-400 hover:bg-blue-500'}
                    `}
                    style={{ perspective: '1000px' }}
                >
                    <div className={`w-full h-full flex items-center justify-center transition-opacity duration-300 ${card.isFlipped || card.isMatched ? 'opacity-100' : 'opacity-0'}`}>
                         {getAnimalSVGForMemory(card.animalId)}
                    </div>
                    <div className={`absolute w-full h-full flex items-center justify-center text-white text-4xl font-bold transition-opacity duration-300 ${card.isFlipped || card.isMatched ? 'opacity-0' : 'opacity-100'}`}>
                        ?
                    </div>
                </div>
            ))}
        </div>
        <p className="mt-8 text-blue-400 font-bold opacity-70">
            {memoryLevel === 1 ? "Seviye 1: 4 Kart" : "Seviye 2: 6 Kart"}
        </p>
    </div>
  );

  const renderCelebration = () => {
    let conversationCharacter = selectedCharacter;
    if (celebrationMode === 'DANCE' && newCharacterName && selectedPaintAnimalId && selectedCharacter) {
        const animalTypeMap: {[key: string]: string} = { 'cat': 'Kedi', 'bear': 'Ayıcık', 'rabbit': 'Tavşan' };
        conversationCharacter = {
            ...selectedCharacter, 
            id: animalTypeMap[selectedPaintAnimalId] || 'Arkadaş', 
            name: newCharacterName, 
            emoji: '🎨'
        };
    }

    return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-pink-50 relative overflow-hidden animate-fadeIn">
        <h2 className="text-5xl font-bold text-purple-600 pop-in mb-8 drop-shadow-sm">TEBRİKLER!</h2>

        {celebrationMode === 'SELECT' && (
            <div className="text-center space-y-8 animate-float">
                <p className="text-2xl text-gray-600 font-bold bg-white/50 px-6 py-2 rounded-full inline-block">Dans Arkadaşını Seç!</p>
                <div className="flex gap-6 justify-center">
                    <div onClick={() => handleSelectDancePartner('cat')} className="w-32 h-32 bg-white rounded-3xl p-2 shadow-xl border-4 border-transparent hover:border-purple-400 cursor-pointer transform hover:scale-110 transition-all">
                        <CuteCat colors={{face:'#FFF', earLeft:'#FFF', earRight:'#FFF'}} onPaintRegion={()=>{}} />
                    </div>
                    <div onClick={() => handleSelectDancePartner('bear')} className="w-32 h-32 bg-white rounded-3xl p-2 shadow-xl border-4 border-transparent hover:border-purple-400 cursor-pointer transform hover:scale-110 transition-all">
                        <CuteBear colors={{face:'#FFF', earLeft:'#FFF', earRight:'#FFF'}} onPaintRegion={()=>{}} />
                    </div>
                    <div onClick={() => handleSelectDancePartner('rabbit')} className="w-32 h-32 bg-white rounded-3xl p-2 shadow-xl border-4 border-transparent hover:border-purple-400 cursor-pointer transform hover:scale-110 transition-all">
                        <CuteRabbit colors={{face:'#FFF', earLeft:'#FFF', earRight:'#FFF'}} onPaintRegion={()=>{}} />
                    </div>
                </div>
            </div>
        )}

        {celebrationMode === 'PAINT' && selectedPaintAnimalId && (
            <div className="flex flex-col items-center space-y-6 w-full max-w-md">
                 <div className="bg-white px-6 py-2 rounded-full shadow-sm"><p className="text-xl text-purple-600 font-bold flex items-center gap-2"><Palette className="w-5 h-5"/> Rengini seç ve hayvana dokun!</p></div>
                 <div className="relative w-64 h-64 bg-white rounded-full shadow-2xl p-6 border-8 border-purple-100">
                    {renderSelectedAnimalSVG(selectedPaintAnimalId, animalColors, handlePaintRegion)}
                    <div className="absolute bottom-4 right-4 pointer-events-none transition-all duration-300" style={{ color: currentPaintColor, filter: 'drop-shadow(2px 2px 0px rgba(0,0,0,0.2))' }}><Brush size={48} className="transform -rotate-12" fill={currentPaintColor} /></div>
                 </div>
                 <div className="flex flex-wrap justify-center gap-3 bg-white p-4 rounded-2xl shadow-lg">
                    {COLORS.map(color => (
                        <button key={color} onClick={() => setCurrentPaintColor(color)} className={`w-12 h-12 rounded-full border-4 transition-transform hover:scale-110 ${currentPaintColor === color ? 'border-gray-800 scale-110' : 'border-gray-100'}`} style={{ backgroundColor: color }} />
                    ))}
                 </div>
                 <button onClick={startParty} className="mt-4 px-8 py-4 bg-green-500 text-white rounded-full font-bold text-xl shadow-lg flex items-center gap-2 hover:bg-green-600 transform hover:scale-105 transition-all"><Check size={28} /> Partiye Başla!</button>
            </div>
        )}

        {celebrationMode === 'DANCE' && selectedPaintAnimalId && (
            <div className="flex flex-col items-center w-full">
                <div className="flex items-end justify-center gap-8 h-64 mb-8">
                    <div className="flex flex-col items-center animate-bounce" style={{ animationDuration: '0.8s' }}>
                        <span className="text-8xl filter drop-shadow-xl">{selectedCharacter?.emoji}</span>
                        <span className="font-bold text-purple-600 bg-white/80 px-3 rounded-full mt-2">{selectedCharacter?.name}</span>
                    </div>
                    <div className="flex flex-col items-center animate-bounce" style={{ animationDuration: '0.9s', animationDelay: '0.1s' }}>
                         <div className="w-32 h-32">
                            {renderSelectedAnimalSVG(selectedPaintAnimalId, animalColors, ()=>{})}
                         </div>
                         {newCharacterName && <span className="font-bold text-pink-600 bg-white/80 px-3 rounded-full mt-2">{newCharacterName}</span>}
                    </div>
                </div>
                
                <div className="mb-8 w-full max-w-sm flex flex-col items-center">
                     {conversationCharacter && <LiveConversation character={conversationCharacter} />}
                </div>

                <button onClick={handleResetWithNewCharacter} className="px-10 py-4 bg-purple-500 rounded-3xl text-white text-2xl font-bold shadow-lg border-b-4 border-purple-700 hover:bg-purple-600 active:translate-y-1 transition-all">TEKRAR OYNA (Yeni Arkadaşla!)</button>
            </div>
        )}
    </div>
  );
  };

  return (
    <div className="min-h-screen bg-pink-50 selection:bg-purple-200 font-fredoka">
      {stage === GameStage.CHARACTER_SELECT && renderCharacterSelect()}
      {stage === GameStage.PUZZLE && renderPuzzle()}
      {stage === GameStage.MEMORY_GAME && renderMemoryGame()}
      {stage === GameStage.CELEBRATION && renderCelebration()}
    </div>
  );
}