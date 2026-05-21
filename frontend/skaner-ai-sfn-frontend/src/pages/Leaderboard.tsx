import { useState, useEffect } from "react";

export default function Ranking() {
  const [artifacts, setArtifacts] = useState<any[]>([]);
  const [selectedArtifact, setSelectedArtifact] = useState<any | null>(null);

  useEffect(() => {
    const fetchRanking = async () => {
      try {
        const response = await fetch("http://localhost:8000/api/leaderboard");
        if (response.ok) {
          const data = await response.json();
          setArtifacts(data.recent_artifacts);
        }
      } catch (error) {
        console.error("Błąd pobierania rankingu:", error);
      }
    };

    fetchRanking();
    const intervalId = setInterval(fetchRanking, 5000);
    return () => clearInterval(intervalId);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedArtifact(null);
    };

    if (selectedArtifact) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "auto";
    }

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedArtifact]);

  const getRarityBadge = (rarity: string) => {
    const r = rarity.toLowerCase();
    if (r.includes("pospolity")) return "bg-slate-100 text-slate-700 border-slate-300";
    if (r.includes("rzadki")) return "bg-blue-50 text-blue-700 border-blue-300";
    if (r.includes("epicki")) return "bg-purple-50 text-purple-700 border-purple-300";
    if (r.includes("legendarny")) return "bg-yellow-50 text-yellow-700 border-yellow-400 shadow-sm";
    return "bg-cyan-50 text-cyan-700 border-cyan-300";
  };

  return (
<div className="min-h-screen bg-slate-50 text-slate-900 p-8 font-sans">
      
      <div className="max-w-5xl mx-auto text-center mb-10 border-b pb-6">
        <h1 className="text-4xl font-black text-slate-800 tracking-tight uppercase">
          Ranking Odkrywców
        </h1>
      </div>
      
      {artifacts.length === 0 ? (
        <div className="text-center text-slate-500 text-xl mt-20">
          <p>Brak wpisów w bazie.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6 max-w-5xl mx-auto pb-10">
          {artifacts.map((item, index) => {
            const badgeStyle = getRarityBadge(item.rarity);
            
            return (
              <div 
                key={item.id} 
                onClick={() => setSelectedArtifact(item)}
                className="bg-white border border-slate-200 rounded-2xl p-6 flex items-center cursor-pointer shadow-sm hover:shadow-lg transition-all duration-200"
              >
                <div className="w-12 flex flex-col items-center justify-center mr-6 shrink-0">
                  <span className="text-xs font-bold text-slate-300">#{item.id}</span>
                  {index === 0 && (
                    <span className="text-[9px] bg-red-500 text-white font-bold px-1.5 py-0.5 rounded mt-1 animate-pulse uppercase">
                      Nowe
                    </span>
                  )}
                </div>

                <div className="w-32 h-32 shrink-0 bg-slate-100 rounded-xl overflow-hidden border border-slate-200">
                  <img 
                    src={item.image_url} 
                    alt={item.artifact_name} 
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex grow px-8 min-w-0 flex-col justify-center">
                  <h3 className="text-2xl font-black text-slate-800 uppercase leading-tight mb-2">
                    {item.artifact_name}
                  </h3>
                  <div className="flex flex-col gap-1">
                    <p className="text-sm text-slate-500">
                      Odkrywca: <span className="font-semibold text-slate-700">{item.author}</span>
                    </p>
                    <p className="text-xs text-slate-400">
                      Zeskanowano: {new Date(item.timestamp).toLocaleString('pl-PL')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-6 shrink-0">
                  <span className={`px-5 py-2 rounded-full border text-sm font-bold uppercase tracking-wider ${badgeStyle}`}>
                    {item.rarity}
                  </span>
                  <div className="w-28 text-right">
                    <span className="text-2xl font-black text-green-600">+{item.xp} XP</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {selectedArtifact && (
        <div 
          className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm"
          onClick={() => setSelectedArtifact(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-4xl w-full flex flex-col md:flex-row overflow-hidden shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              onClick={() => setSelectedArtifact(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full font-bold transition-colors z-10"
            >
              X
            </button>
            
            <div className="md:w-1/2 bg-slate-100 flex items-center justify-center">
              <img 
                src={selectedArtifact.image_url}
                alt={selectedArtifact.artifact_name} 
                className="w-full h-full object-cover aspect-square md:aspect-auto"
              />
            </div>

            <div className="md:w-1/2 p-8 flex flex-col justify-center bg-white h-full overflow-y-auto">
              
              <div className="mb-6">
                <span className={`inline-block px-3 py-1 rounded-full border text-xs font-bold uppercase tracking-wider mb-3 ${getRarityBadge(selectedArtifact.rarity)}`}>
                  {selectedArtifact.rarity}
                </span>
                <h2 className="text-3xl font-black text-slate-800 uppercase leading-tight">
                  {selectedArtifact.artifact_name}
                </h2>
              </div>
              
              <div className="space-y-6">
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Odkrywca</h4>
                  <p className="text-lg font-medium text-slate-700">{selectedArtifact.author}</p>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Moc Specjalna</h4>
                  <p className="text-lg font-medium text-slate-700">{selectedArtifact.power}</p>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Wpis z dziennika badawczego</h4>
                  <p className="text-base text-slate-600 italic bg-slate-50 p-4 rounded-lg border border-slate-100">
                    "{selectedArtifact.description}"
                  </p>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100 flex justify-between items-end">
                <div className="text-xs text-slate-400">
                  ID: #{selectedArtifact.id} <br/>
                  {new Date(selectedArtifact.timestamp).toLocaleString('pl-PL')}
                </div>
                <div className="bg-green-100 text-green-700 px-6 py-2 rounded-lg border border-green-200">
                  <span className="text-3xl font-black">+{selectedArtifact.xp}</span>
                  <span className="text-sm font-bold ml-1">XP</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}