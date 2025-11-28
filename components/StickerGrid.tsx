import React, { useState } from 'react';
import { Download, Maximize2, Scissors, Loader2, RotateCcw } from 'lucide-react';
import { downloadStickersAsZip } from '../utils/stickerUtils';

interface StickerGridProps {
  imageUrl: string;
  isGenerated: boolean;
  onDownload?: () => void;
  onReset?: () => void;
}

const StickerGrid: React.FC<StickerGridProps> = ({ imageUrl, isGenerated, onDownload, onReset }) => {
  const [isProcessingZip, setIsProcessingZip] = useState(false);

  const handleZipDownload = async () => {
    try {
      setIsProcessingZip(true);
      await downloadStickersAsZip(imageUrl);
    } catch (error) {
      console.error("Failed to zip stickers:", error);
      alert("Failed to create sticker pack. Please try downloading the full image instead.");
    } finally {
      setIsProcessingZip(false);
    }
  };

  return (
    <div className="relative group w-full max-w-5xl mx-auto overflow-hidden rounded-2xl shadow-2xl border border-slate-700 bg-slate-900">
      {/* Label Badge */}
      <div className={`absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold tracking-wider z-10 ${isGenerated ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-slate-300'}`}>
        {isGenerated ? 'GENERATED RESULT (4K)' : 'SOURCE IMAGE'}
      </div>

      {/* Image Container */}
      <div className="aspect-video w-full bg-slate-950 flex items-center justify-center relative">
        <img 
          src={imageUrl} 
          alt="Sticker Grid" 
          className="w-full h-full object-contain"
        />
        {/* Grid Overlay Hint (Optional, just to show structure if needed, currently transparent) */}
        {isGenerated && (
          <div className="absolute inset-0 pointer-events-none grid grid-cols-6 grid-rows-4 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
             {[...Array(24)].map((_, i) => (
                <div key={i} className="border border-white/10" />
             ))}
          </div>
        )}
      </div>

      {/* Actions (Only for generated) */}
      {isGenerated && (
        <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/95 via-black/80 to-transparent flex flex-wrap items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 translate-y-2 group-hover:translate-y-0">
           
           {/* Reset / Start Over Button */}
           <button 
            onClick={onReset}
            className="flex items-center gap-2 px-3 py-2 bg-slate-800/80 hover:bg-slate-700 text-slate-200 rounded-lg backdrop-blur-sm transition-colors text-xs font-medium border border-slate-700 mr-auto"
          >
            <RotateCcw size={14} />
            Start Over
          </button>

           <button 
            onClick={() => window.open(imageUrl, '_blank')}
            className="flex items-center gap-2 px-3 py-2 bg-slate-800/80 hover:bg-slate-700 text-white rounded-lg backdrop-blur-sm transition-colors text-xs font-medium border border-slate-700"
          >
            <Maximize2 size={14} />
            Full Screen
          </button>
          
          {/* Download Full Sheet */}
          <button 
            onClick={onDownload}
            className="flex items-center gap-2 px-3 py-2 bg-indigo-900/80 hover:bg-indigo-800 text-indigo-100 border border-indigo-700/50 rounded-lg backdrop-blur-sm transition-colors text-xs font-medium"
          >
            <Download size={14} />
            Save Sheet
          </button>

          {/* Download Individual Stickers */}
          <button 
            onClick={handleZipDownload}
            disabled={isProcessingZip}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white rounded-lg shadow-lg shadow-indigo-500/20 transition-all text-xs font-bold animate-pulse hover:animate-none"
          >
            {isProcessingZip ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Scissors size={14} />
                Download 24x Pack (ZIP)
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

export default StickerGrid;