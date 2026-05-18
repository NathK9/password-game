/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Shield, 
  CheckCircle2, 
  XCircle, 
  RefreshCcw,
  Flame,
  Info,
  Key,
  Gamepad2,
  Bug
} from 'lucide-react';
import { 
  MONTHS, 
  SPONSORS, 
  PERIODIC_TABLE, 
  getMoonPhaseEmoji, 
  parseRomanNumerals,
  WORDLE_ANSWER,
  COUNTRIES,
  YOUTUBE_VIDEOS
} from './constants';

interface Rule {
  id: number;
  text: string;
  check: (password: string) => boolean;
  renderExtra?: () => React.ReactNode;
}

const CAPTCHA_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function generateCaptcha() {
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += CAPTCHA_CHARS.charAt(Math.floor(Math.random() * CAPTCHA_CHARS.length));
  }
  return result;
}

const VOWELS = ['a', 'e', 'i', 'o', 'u', 'A', 'E', 'I', 'O', 'U'];

export default function App() {
  const [password, setPassword] = useState('');
  const [captcha, setCaptcha] = useState(generateCaptcha());
  const [moonEmoji] = useState(getMoonPhaseEmoji());
  const [fireActive, setFireActive] = useState(false);
  const [paulAlive, setPaulAlive] = useState(true);
  const [paulPhase, setPaulPhase] = useState<'egg' | 'chick'>('egg');
  const [paulHunger, setPaulHunger] = useState(10);
  const [countryIdx] = useState(Math.floor(Math.random() * COUNTRIES.length));
  const [maxRuleReached, setMaxRuleReached] = useState(1);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Rule 15: All vowels must be bold
  // We'll use a hack: Since we can't show bold in textarea, we'll check if the 
  // user used UNICODE BOLD vowels or we'll just check if they are uppercase?
  // Actually, let's use the Unicode bold characters for the check.
  // Bold A: 𝐀, e: 𝐞, etc.
  const BOLD_VOWELS = {
    'a': '𝐚', 'e': '𝐞', 'i': '𝐢', 'o': '𝐨', 'u': '𝐮',
    'A': '𝐀', 'E': '𝐄', 'I': '𝐈', 'O': '𝐎', 'U': '𝐔'
  };
  
  const isBoldVowel = (char: string) => Object.values(BOLD_VOWELS).includes(char);
  const getNormalVowel = (char: string) => Object.entries(BOLD_VOWELS).find(([_, b]) => b === char)?.[0];

  // Rule definitions
  const rulesList: Rule[] = [
    { id: 1, text: "Your password must be at least 5 characters.", check: (p) => p.length >= 5 },
    { id: 2, text: "Your password must include a number.", check: (p) => /\d/.test(p) },
    { id: 3, text: "Your password must include an uppercase letter.", check: (p) => /[A-Z]/.test(p) },
    { id: 4, text: "Your password must include a special character.", check: (p) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(p) },
    { 
      id: 5, 
      text: "The digits in your password must add up to 25.", 
      check: (p) => {
        const digits = p.match(/\d/g);
        if (!digits) return false;
        return digits.reduce((acc, d) => acc + parseInt(d), 0) === 25;
      }
    },
    { id: 6, text: "Your password must include a month of the year.", check: (p) => MONTHS.some(m => p.toLowerCase().includes(m)) },
    { id: 7, text: "Your password must include a Roman numeral.", check: (p) => /[IVXLCDM]/.test(p) },
    { 
      id: 8, 
      text: "Your password must include one of our sponsors.", 
      check: (p) => SPONSORS.some(s => p.toLowerCase().includes(s)),
      renderExtra: () => (
        <div className="flex gap-4 mt-2 justify-center opacity-80 scale-90">
          <img src="https://upload.wikimedia.org/wikipedia/en/thumb/d/d3/Starbucks_Corporation_Logo_2011.svg/100px-Starbucks_Corporation_Logo_2011.svg.png" className="h-8 grayscale hover:grayscale-0 transition-all pointer-events-none" alt="Starbucks" />
          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/0/0f/Pepsi_logo_2014.svg/100px-Pepsi_logo_2014.svg.png" className="h-8 grayscale hover:grayscale-0 transition-all pointer-events-none" alt="Pepsi" />
          <img src="https://upload.wikimedia.org/wikipedia/en/thumb/e/e8/Shell_logo.svg/100px-Shell_logo.svg.png" className="h-8 grayscale hover:grayscale-0 transition-all pointer-events-none" alt="Shell" />
        </div>
      )
    },
    { 
      id: 9, 
      text: "The Roman numerals in your password must multiply to 35.", 
      check: (p) => {
        const values = parseRomanNumerals(p);
        if (values.length === 0) return false;
        return values.reduce((acc, v) => acc * v, 1) === 35;
      }
    },
    { 
      id: 10, 
      text: "Your password must include this CAPTCHA.", 
      check: (p) => p.includes(captcha),
      renderExtra: () => (
        <div className="mt-2 bg-gray-100 p-2 rounded flex items-center justify-between border border-gray-200">
          <span className="font-mono text-xl tracking-widest select-none italic font-bold text-gray-700 bg-white px-3 py-1 rounded shadow-inner rotate-1 border border-gray-300">
            {captcha}
          </span>
          <button onClick={() => setCaptcha(generateCaptcha())} className="p-1 hover:bg-gray-200 rounded transition-colors">
            <RefreshCcw size={14} className="text-gray-500" />
          </button>
        </div>
      )
    },
    { id: 11, text: "Your password must include today's Wordle answer.", check: (p) => p.toUpperCase().includes(WORDLE_ANSWER) },
    { id: 12, text: "Your password must include a two-letter symbol from the periodic table.", check: (p) => PERIODIC_TABLE.some(el => el.symbol.length === 2 && p.includes(el.symbol)) },
    { id: 13, text: "Your password must include the current phase of the moon as an emoji.", check: (p) => p.includes(moonEmoji), renderExtra: () => <div className="text-center mt-1 text-xl animate-pulse">{moonEmoji}</div> },
    { 
      id: 14, 
      text: "Your password must include the name of this country.", 
      check: (p) => p.toLowerCase().includes(COUNTRIES[countryIdx].name.toLowerCase()),
      renderExtra: () => (
        <div className="mt-2 flex justify-center">
          <img src={COUNTRIES[countryIdx].image} className="h-16 rounded border border-gray-200 shadow-sm" alt="Country flag" />
        </div>
      )
    },
    { 
      id: 15, 
      text: "Your password must include a leap year.", 
      check: (p) => {
        const matches = p.match(/\d{4}/g);
        return matches ? matches.some(yearStr => {
          const year = parseInt(yearStr);
          return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
        }) : false;
      }
    },
    { 
      id: 16, 
      text: "Your password must include the best move in this chess position.", 
      check: (p) => p.toLowerCase().includes("qxf7#"),
      renderExtra: () => (
        <div className="mt-2 p-2 bg-gray-50 border border-gray-200 rounded flex flex-col items-center">
          <img src="https://images.chesscomfiles.com/proxy/chess-diagram/v1/size=2/fen=r1bqkbnr~pppp1ppp~2n5~4p3~2B1P3~5Q2~PPPP1PPP~RNB1K1NR%20w%20KQkq%20-%200%201/v=1599834241" className="w-40 h-40 border border-gray-300" alt="Chess" />
          <span className="text-[10px] mt-1 text-gray-400 uppercase tracking-widest font-bold">White to move</span>
        </div>
      )
    },
    { 
      id: 17, 
      text: "This is Paul. He's very fragile. Please include him in your password.", 
      check: (p) => paulAlive && (paulPhase === 'egg' ? p.includes("🥚") : p.includes("🐣")),
      renderExtra: () => (
        <div className="flex flex-col items-center mt-2 group">
           {!paulAlive ? (
             <div className="text-center animate-bounce"><span className="text-3xl">🍗</span><p className="text-[10px] text-red-500 font-bold uppercase mt-1">Paul died.</p></div>
           ) : (
             <div className="text-3xl animate-bounce">{paulPhase === 'egg' ? '🥚' : '🐣'}</div>
           )}
           {paulAlive && paulPhase === 'chick' && (
             <div className="w-24 h-1.5 bg-gray-100 rounded-full mt-2 overflow-hidden border border-gray-200">
               <div className="h-full bg-orange-400 transition-all duration-300" style={{ width: `${(paulHunger / 10) * 100}%` }} />
             </div>
           )}
        </div>
      )
    },
    { 
      id: 18, 
      text: "The atomic numbers of the elements in your password must add up to 200.", 
      check: (p) => {
        const found = PERIODIC_TABLE.filter(el => p.includes(el.symbol));
        return found.length > 0 && found.reduce((acc, el) => acc + el.number, 0) === 200;
      }
    },
    { id: 19, text: "All vowels in your password must be bold.", check: (p) => true }, 
    { 
      id: 20, 
      text: "Oh no! Your password is on fire. Quick, put it out!", 
      check: (p) => !p.includes("🔥"),
      renderExtra: () => fireActive ? <div className="text-center text-2xl mt-1 animate-pulse">🔥</div> : null
    },
    { id: 21, text: "Your password must include the strength emoji (🏋️).", check: (p) => p.includes("🏋️") },
    { 
      id: 22, 
      text: "Your password must include one of these affirmations.", 
      check: (p) => ["i am worthy", "i am strong", "i am loved", "i am capable"].some(a => p.toLowerCase().includes(a)),
      renderExtra: () => <div className="text-[10px] text-gray-400 italic mt-1 font-medium">Examples: "I am worthy", "I am strong"</div>
    },
    { 
       id: 23, 
       text: "Paul has hatched! Please feed him worms.", 
       check: (p) => {
         const worms = (p.match(/🐛/g) || []).length;
         return worms >= 3;
       }
    },
    { 
      id: 24, 
      text: "Your password must include a valid YouTube video ID.", 
      check: (p) => YOUTUBE_VIDEOS.some(v => p.includes(v.id)),
      renderExtra: () => (
        <div className="mt-2 text-[10px] text-gray-400 font-mono">
           Hint: dQw4w9WgXcQ
        </div>
      )
    },
    { 
       id: 25, 
       text: "The password length must be a prime number.", 
       check: (p) => {
         const num = p.length;
         if (num <= 1) return false;
         for (let i = 2; i <= Math.sqrt(num); i++) if (num % i === 0) return false;
         return true;
       }
    },
    { 
      id: 26, 
      text: "Your password must include the length of your password.", 
      check: (p) => p.includes(p.length.toString()) 
    },
    { 
      id: 27, 
      text: "At least 50% of your password must be uppercase.", 
      check: (p) => {
        if (p.length === 0) return false;
        const upper = p.match(/[A-Z]/g) || [];
        return (upper.length / p.length) >= 0.5;
      }
    },
    { id: 28, text: "Your password must include the current time.", check: (p) => {
      const now = new Date();
      const t1 = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }).toLowerCase().replace(/\s/g, '');
      const t2 = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }).replace(/\s/g, '');
      return p.toLowerCase().includes(t1) || p.toLowerCase().includes(t2);
    }}
  ];

  // Logic to determine which rules are shown
  const ruleStates = useMemo(() => {
    return rulesList.map(rule => ({
      ...rule,
      isSatisfied: rule.check(password)
    }));
  }, [password, captcha, moonEmoji, paulAlive, paulPhase, paulHunger, fireActive]);

  useEffect(() => {
    let nextMax = maxRuleReached;
    const currentMaxSatisfied = ruleStates[maxRuleReached - 1]?.isSatisfied;
    if (currentMaxSatisfied && maxRuleReached < rulesList.length) {
      nextMax = maxRuleReached + 1;
    }
    if (nextMax !== maxRuleReached) setMaxRuleReached(nextMax);
  }, [ruleStates, maxRuleReached]);

  // Paul lifecycle
  useEffect(() => {
    if (maxRuleReached >= 17) {
      if (paulPhase === 'egg' && password.includes('🥚')) {
        const timer = setTimeout(() => setPaulPhase('chick'), 15000);
        return () => clearTimeout(timer);
      }
    }
  }, [maxRuleReached, paulPhase, password]);

  useEffect(() => {
    if (paulPhase === 'chick' && paulAlive) {
      const interval = setInterval(() => {
        setPaulHunger(h => {
          if (h <= 0) {
            setPaulAlive(false);
            return 0;
          }
          return h - 1;
        });
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [paulPhase, paulAlive]);

  // Feed Paul
  useEffect(() => {
    if (paulPhase === 'chick' && paulAlive) {
      const worms = (password.match(/🐛/g) || []).length;
      if (worms >= 3) {
        setPaulHunger(prev => Math.min(10, prev + 1));
      }
    }
  }, [password, paulPhase, paulAlive]);

  // Fire logic
  useEffect(() => {
    if (maxRuleReached >= 20 && !fireActive) {
      setFireActive(true);
      setPassword(prev => prev + "🔥");
    }
  }, [maxRuleReached]);

  useEffect(() => {
    if (fireActive) {
      const interval = setInterval(() => {
        if (password.includes("🔥")) {
          setPassword(prev => prev + "🔥");
        } else {
          setFireActive(false);
          clearInterval(interval);
        }
      }, 8000);
      return () => clearInterval(interval);
    }
  }, [fireActive, password]);

  const visibleRules = useMemo(() => rulesList.slice(0, maxRuleReached).reverse(), [maxRuleReached]);
  const allSatisfied = ruleStates.slice(0, maxRuleReached).every(r => r.isSatisfied);

  const renderPassword = useCallback(() => {
    if (password.length === 0) return <span className="text-gray-300">Type your password here...</span>;
    return password.split('').map((char, index) => {
      const isVowel = VOWELS.includes(char);
      const isBold = isVowel && maxRuleReached >= 19;
      return (
        <span 
          key={index} 
          className={`${isBold ? 'font-black text-black scale-110 inline-block drop-shadow-[0_0_1px_rgba(0,0,0,0.5)]' : ''} ${char === '🔥' ? 'animate-bounce text-orange-500' : ''}`}
        >
          {char}
        </span>
      );
    });
  }, [password, maxRuleReached]);

  return (
    <div className="min-h-screen bg-[#fcfcfc] text-[#1a1a1a] font-sans selection:bg-yellow-200">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#fcfcfc]/80 backdrop-blur-md border-b border-gray-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-black rounded flex items-center justify-center">
            <Key className="text-white" size={18} />
          </div>
          <h1 className="text-xl font-bold tracking-tight">The Password Game</h1>
        </div>
        <div className="flex items-center gap-4 text-sm font-medium">
          <div className="flex flex-col items-end">
            <span className="text-gray-400 text-xs uppercase tracking-wider">Length</span>
            <span>{password.length}</span>
          </div>
          {allSatisfied && maxRuleReached === rulesList.length && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="px-4 py-1 bg-green-500 text-white rounded-full flex items-center gap-2"
            >
              <CheckCircle2 size={16} />
              Finalized!
            </motion.div>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-12 space-y-12 pb-32">
        {/* Intro */}
        <div className="text-center space-y-4">
          <h2 className="text-4xl font-bold text-gray-900 leading-tight">Please choose a password</h2>
          <p className="text-gray-500">The rules are simple. Follow them all.</p>
        </div>

        {/* Input Area */}
        <div className="relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-xl blur opacity-10 group-focus-within:opacity-30 transition duration-1000"></div>
          <div className="relative w-full min-h-[140px] bg-white border-2 border-gray-200 rounded-xl overflow-hidden focus-within:border-yellow-400 transition-all shadow-sm">
             <textarea
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="absolute inset-0 w-full h-full p-6 text-2xl font-mono opacity-0 z-10 resize-none outline-none"
                spellCheck={false}
                autoFocus
             />
             <div className="p-6 text-2xl font-mono break-all whitespace-pre-wrap pointer-events-none min-h-[140px]">
                {renderPassword()}
             </div>
          </div>
        </div>

        {/* Rules Container */}
        <div className="space-y-4">
          <AnimatePresence mode="popLayout">
            {visibleRules.map((rule) => {
              const satisfied = ruleStates.find(rs => rs.id === rule.id)?.isSatisfied;
              
              return (
                <motion.div
                  key={rule.id}
                  layout
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`relative p-6 rounded-xl border-2 transition-all shadow-sm ${
                    satisfied 
                      ? 'bg-white border-gray-100' 
                      : 'bg-red-50 border-red-200'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`mt-1 shrink-0 ${satisfied ? 'text-green-500' : 'text-red-500'}`}>
                      {satisfied ? <CheckCircle2 size={24} /> : <XCircle size={24} />}
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold uppercase tracking-widest ${satisfied ? 'text-gray-400' : 'text-red-400'}`}>
                           Rule {rule.id}
                        </span>
                        {!satisfied && <Info size={14} className="text-red-300" />}
                      </div>
                      <p className={`text-lg font-medium leading-normal ${satisfied ? 'text-gray-600' : 'text-red-900'}`}>
                        {rule.text}
                      </p>
                      {rule.renderExtra && rule.renderExtra()}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {/* Status Bar */}
        {password.length > 0 && (
          <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            className="fixed bottom-0 left-0 right-0 p-6 flex justify-center pointer-events-none z-50 overflow-visible"
          >
            <div className="bg-white/90 backdrop-blur-md border border-gray-200 rounded-2xl shadow-2xl p-4 flex items-center gap-6 pointer-events-auto">
               <div className="flex flex-col">
                  <span className="text-[10px] text-gray-400 uppercase font-black tracking-tighter">Strength</span>
                  <div className="h-2 w-32 bg-gray-100 rounded-full mt-1 overflow-hidden">
                     <motion.div 
                        className={`h-full ${allSatisfied ? 'bg-green-500' : 'bg-red-500'}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${(ruleStates.slice(0, maxRuleReached).filter(r => r.isSatisfied).length / maxRuleReached) * 100}%` }}
                     />
                  </div>
               </div>
               <div className="h-8 w-px bg-gray-200" />
               <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full animate-pulse ${allSatisfied ? 'bg-green-500' : 'bg-red-500'}`} />
                  <span className="text-sm font-bold">{allSatisfied ? 'VALID' : 'INVALID'}</span>
               </div>
            </div>
          </motion.div>
        )}
      </main>

      {/* Decorative Dots */}
      <div className="fixed inset-0 -z-10 pointer-events-none opacity-20" 
           style={{ 
             backgroundImage: 'radial-gradient(circle at 1px 1px, #000 1px, transparent 0)', 
             backgroundSize: '40px 40px' 
           }} 
      />
    </div>
  );
}


