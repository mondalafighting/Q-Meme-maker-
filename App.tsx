import React, { useState, useRef, useEffect } from 'react';
import { Upload, Zap, Image as ImageIcon, AlertCircle, Loader2, Sparkles, Wand2, Type, Shirt, Smile } from 'lucide-react';
import { generateStickerPack, checkApiKeyAvailability, promptApiKeySelection } from './services/geminiService';
import StickerGrid from './components/StickerGrid';
import { StickerGenerationState, GenerationOptions } from './types';

const HEADWEAR_OPTIONS = [
  { id: 'Original', label: 'Original', icon: '👤' },
  { id: 'Cat Ears', label: 'Cat Ears', icon: '🐱' },
  { id: 'Baseball Cap', label: 'Cap', icon: '🧢' },
  { id: 'Flower Crown', label: 'Flowers', icon: '🌸' },
  { id: 'Party Hat', label: 'Party', icon: '🎉' },
  { id: 'Bunny Ears', label: 'Bunny', icon: '🐰' },
];

const CLOTHING_OPTIONS = [
  { id: 'Original', label: 'Original', icon: '👔' },
  { id: 'Casual Hoodie', label: 'Hoodie', icon: '🧥' },
  { id: 'Business Suit', label: 'Suit', icon: '💼' },
  { id: 'Cute Pajamas', label: 'Pajamas', icon: '😴' },
  { id: 'Superhero', label: 'Hero', icon: '🦸' },
  { id: 'Hanfu', label: 'Hanfu', icon: '👘' },
];

const App: React.FC = () => {
  const [state, setState] = useState<StickerGenerationState>({ status: 'idle' });
  const [apiKeyReady, setApiKeyReady] = useState(false);
  const [options, setOptions] = useState<GenerationOptions>({
    customText: '',
    headwear: 'Original',
    clothing: 'Original',
  });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initial Check for API Key
  useEffect(() => {
    const verifyKey = async () => {
      try {
        const hasKey = await checkApiKeyAvailability();
        setApiKeyReady(hasKey);
      } catch (e) {
        console.error("Failed to check API key status", e);
      }
    };
    verifyKey();
  }, []);

  const handleConnectWallet = async () => {
    try {
      await promptApiKeySelection();
      // Assume success as per instructions to avoid race conditions
      setApiKeyReady(true);
      // If we previously failed due to missing key, reset status
      if (state.status === 'error' && state.errorMessage === 'API_KEY_NOT_FOUND') {
         setState(prev => ({ ...prev, status: 'idle', errorMessage: undefined }));
      }
    } catch (e) {
      console.error("Key selection failed", e);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setState({
          status: 'idle',
          sourceImage: base64,
          generatedImageUrl: undefined
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
    if (!state.sourceImage) return;
    if (!apiKeyReady) {
       await handleConnectWallet();
       return; 
    }

    setState(prev => ({ ...prev, status: 'generating', errorMessage: undefined }));

    try {
      const resultImageUrl = await generateStickerPack(state.sourceImage, options);
      setState(prev => ({
        ...prev,
        status: 'success',
        generatedImageUrl: resultImageUrl
      }));
    } catch (error: any) {
      if (error.message === 'API_KEY_NOT_FOUND') {
        setApiKeyReady(false);
        setState(prev => ({
          ...prev,
          status: 'error',
          errorMessage: "API Key session expired or invalid. Please select your key again."
        }));
      } else if (error.message === 'BILLING_REQUIRED') {
        setState(prev => ({
          ...prev,
          status: 'error',
          errorMessage: "Quota Limit Reached: This high-end model (Gemini 3 Pro) requires a paid API key with billing enabled. The free tier quota is 0."
        }));
      } else {
        setState(prev => ({
          ...prev,
          status: 'error',
          errorMessage: error.message || "Failed to generate stickers. Please try again."
        }));
      }
    }
  };

  const handleDownload = () => {
    if (state.generatedImageUrl) {
      const link = document.createElement('a');
      link.href = state.generatedImageUrl;
      link.download = 'q-meme-stickers.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-950/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
              <Sparkles size={18} className="text-white" />
            </div>
            <h1 className="text-xl font-bold font-handwritten tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
              Q-Meme Studio
            </h1>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-400">
            {apiKeyReady ? (
              <span className="flex items-center gap-1.5 text-emerald-400 bg-emerald-400/10 px-3 py-1 rounded-full border border-emerald-400/20">
                <Zap size={14} fill="currentColor" /> Pro Mode Active
              </span>
            ) : (
               <button 
                onClick={handleConnectWallet}
                className="flex items-center gap-2 px-4 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-full transition-all text-slate-300 hover:text-white"
               >
                 Activate Pro Key
               </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full flex flex-col items-center gap-8">
        
        {/* Intro */}
        <div className="text-center max-w-2xl space-y-4">
          <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-white">
            Turn photos into <br/>
            <span className="text-indigo-400 font-handwritten">WeChat Stickers</span>
          </h2>
          <p className="text-slate-400 text-lg">
            Upload a photo to generate a 4x6 grid of hand-drawn, expressive Q-version stickers. 
            Customize text, outfits, and generate memes instantly.
          </p>
        </div>

        {/* API Key Blocker */}
        {!apiKeyReady && (
           <div className="w-full max-w-md bg-indigo-900/20 border border-indigo-500/30 rounded-xl p-6 text-center space-y-4">
             <div className="mx-auto w-12 h-12 bg-indigo-500/20 rounded-full flex items-center justify-center text-indigo-400">
               <Zap size={24} />
             </div>
             <div>
               <h3 className="text-lg font-semibold text-white">Gemini 3 Pro Access Required</h3>
               <p className="text-slate-400 text-sm mt-1">
                 To generate 4K sticker grids, this app uses the advanced Gemini 3 Pro model which requires a billing-enabled project key.
               </p>
             </div>
             <button 
              onClick={handleConnectWallet}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-lg transition-colors flex items-center justify-center gap-2"
             >
               Select API Key
             </button>
             <p className="text-xs text-slate-500">
               <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="underline hover:text-indigo-400">
                 Read about billing & usage
               </a>
             </p>
           </div>
        )}

        {/* Action Area */}
        {apiKeyReady && (
          <div className="w-full flex flex-col items-center gap-8">
            
            {/* 1. Upload Section */}
            {!state.sourceImage ? (
              <div 
                onClick={() => fileInputRef.current?.click()}
                className="w-full max-w-xl h-64 border-2 border-dashed border-slate-700 hover:border-indigo-500 hover:bg-slate-900/50 rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all group"
              >
                <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Upload className="text-slate-400 group-hover:text-indigo-400" size={32} />
                </div>
                <p className="text-lg font-medium text-slate-300 group-hover:text-white">Click to upload a photo</p>
                <p className="text-sm text-slate-500 mt-1">Supports PNG, JPG, WEBP</p>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileSelect} 
                  accept="image/*" 
                  className="hidden" 
                />
              </div>
            ) : (
              <div className="w-full flex flex-col items-center gap-6">
                
                {/* Result or Config Panel */}
                {state.status === 'success' && state.generatedImageUrl ? (
                   <StickerGrid 
                     imageUrl={state.generatedImageUrl} 
                     isGenerated={true} 
                     onDownload={handleDownload}
                     onReset={() => {
                       setState(prev => ({
                         ...prev,
                         status: 'idle',
                         generatedImageUrl: undefined
                       }));
                     }}
                   />
                ) : (
                  <div className="flex flex-col md:flex-row gap-8 w-full max-w-6xl justify-center items-start">
                     {/* Source Preview */}
                     <div className="w-full md:w-1/3 flex flex-col gap-4">
                        <div className="aspect-[3/4] rounded-xl overflow-hidden border border-slate-700 bg-slate-900 relative group">
                           <img src={state.sourceImage} alt="Source" className="w-full h-full object-cover" />
                           <div className="absolute inset-0 bg-black/20 group-hover:bg-transparent transition-colors" />
                           <button 
                              onClick={() => setState({ status: 'idle' })} 
                              className="absolute top-2 right-2 p-1.5 bg-black/50 hover:bg-black/70 rounded-full text-white backdrop-blur-sm"
                              title="Remove image"
                            >
                              <Upload size={14} />
                            </button>
                        </div>
                     </div>

                     {/* Configuration & Generating */}
                     <div className="w-full md:w-2/3 flex flex-col gap-6">
                        {state.status === 'generating' ? (
                          <div className="flex-1 flex flex-col items-center justify-center min-h-[400px] bg-slate-900/30 rounded-2xl border border-slate-800 p-8 text-center">
                             <div className="relative mx-auto w-20 h-20 mb-6">
                               <div className="absolute inset-0 border-4 border-indigo-500/30 rounded-full"></div>
                               <div className="absolute inset-0 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                               <Wand2 className="absolute inset-0 m-auto text-indigo-400 animate-pulse" size={32} />
                             </div>
                             <h3 className="text-xl font-medium text-white mb-2">Creating your Sticker Pack...</h3>
                             <p className="text-slate-400 text-sm max-w-xs mx-auto animate-pulse">
                               Adding {options.headwear !== 'Original' ? options.headwear : 'style'}... 
                               {options.clothing !== 'Original' ? ` Changing into ${options.clothing}...` : ''} 
                               Writing Chinese text...
                             </p>
                          </div>
                        ) : (
                          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 md:p-8 space-y-8">
                            
                            {/* Theme Settings */}
                            <div className="space-y-6">
                              <div className="flex items-center gap-2 text-indigo-400 font-semibold border-b border-slate-800 pb-2">
                                <Shirt size={18} />
                                <h3>Theme Library</h3>
                              </div>
                              
                              <div className="space-y-4">
                                <div>
                                  <label className="text-xs uppercase tracking-wider text-slate-500 font-bold mb-3 block">Headwear</label>
                                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                    {HEADWEAR_OPTIONS.map((opt) => (
                                      <button
                                        key={opt.id}
                                        onClick={() => setOptions(prev => ({ ...prev, headwear: opt.id }))}
                                        className={`flex flex-col items-center gap-1 p-2 rounded-lg border transition-all ${
                                          options.headwear === opt.id 
                                            ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.3)]' 
                                            : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800 hover:border-slate-600'
                                        }`}
                                      >
                                        <span className="text-xl">{opt.icon}</span>
                                        <span className="text-[10px] font-medium">{opt.label}</span>
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <div>
                                  <label className="text-xs uppercase tracking-wider text-slate-500 font-bold mb-3 block">Outfit</label>
                                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                                    {CLOTHING_OPTIONS.map((opt) => (
                                      <button
                                        key={opt.id}
                                        onClick={() => setOptions(prev => ({ ...prev, clothing: opt.id }))}
                                        className={`flex flex-col items-center gap-1 p-2 rounded-lg border transition-all ${
                                          options.clothing === opt.id 
                                            ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-[0_0_15px_rgba(99,102,241,0.3)]' 
                                            : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800 hover:border-slate-600'
                                        }`}
                                      >
                                        <span className="text-xl">{opt.icon}</span>
                                        <span className="text-[10px] font-medium">{opt.label}</span>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Custom Text */}
                            <div className="space-y-4">
                              <div className="flex items-center gap-2 text-indigo-400 font-semibold border-b border-slate-800 pb-2">
                                <Type size={18} />
                                <h3>Custom Text (Optional)</h3>
                              </div>
                              <div>
                                <input 
                                  type="text" 
                                  placeholder="e.g., 收到, 谢谢老板, 加油 (Comma separated)"
                                  value={options.customText}
                                  onChange={(e) => setOptions(prev => ({ ...prev, customText: e.target.value }))}
                                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                                />
                                <p className="text-xs text-slate-500 mt-2">
                                  Enter specific phrases you want handwritten on the stickers. We will overlay them naturally.
                                </p>
                              </div>
                            </div>

                             {/* Generate Button */}
                             <div className="pt-2">
                                <button 
                                  onClick={handleGenerate}
                                  className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-lg font-bold rounded-xl shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 transform hover:-translate-y-0.5 hover:animate-pulse transition-all flex items-center justify-center gap-3"
                                >
                                  <Wand2 size={24} />
                                  Generate Sticker Pack
                                </button>
                                {state.status === 'error' && (
                                  <div className="mt-4 p-3 bg-red-900/20 border border-red-500/30 rounded-lg flex flex-col gap-2 text-left">
                                    <div className="flex items-center gap-3">
                                      <AlertCircle className="text-red-400 shrink-0" size={16} />
                                      <p className="text-red-200 text-sm font-medium">{state.errorMessage}</p>
                                    </div>
                                    {(state.errorMessage?.includes("Billing") || state.errorMessage?.includes("paid")) && (
                                      <a 
                                        href="https://ai.google.dev/gemini-api/docs/billing" 
                                        target="_blank" 
                                        rel="noreferrer" 
                                        className="ml-7 text-xs text-red-300 underline hover:text-red-200"
                                      >
                                        Learn more about API quotas and billing
                                      </a>
                                    )}
                                  </div>
                                )}
                             </div>
                          </div>
                        )}
                     </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-6 mt-12 bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-600 text-sm">
          <p>Powered by Google Gemini 3 Pro</p>
          <p className="text-xs mt-2 opacity-50">Images are generated for entertainment purposes.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;