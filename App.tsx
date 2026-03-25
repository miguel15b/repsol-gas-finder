
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GoogleGenAI } from "@google/genai";
import { GasStation, UserLocation, AppMode } from './types';
import { fetchRepsolStations, calculateDistance, distanceToSegment, geocodeCity } from './services/gasService';
import GasStationCard from './components/GasStationCard';
import AutocompleteInput from './components/AutocompleteInput';

const App: React.FC = () => {
  const [stations, setStations] = useState<GasStation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [aiAdvice, setAiAdvice] = useState<string>("");
  
  // App state
  const [mode, setMode] = useState<AppMode>('nearby');
  const [radius, setRadius] = useState<number>(20);
  
  // Route inputs
  const [originInput, setOriginInput] = useState<string>("");
  const [destInput, setDestInput] = useState<string>("");
  const [selectedOrigin, setSelectedOrigin] = useState<UserLocation | null>(null);
  const [selectedDest, setSelectedDest] = useState<UserLocation | null>(null);
  const [routeCoords, setRouteCoords] = useState<{origin: UserLocation, dest: UserLocation} | null>(null);
  const [isGeocoding, setIsGeocoding] = useState<boolean>(false);

  // Get current position (initial load)
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        () => setError("Activa el GPS para el modo 'Cerca de mí'")
      );
    }
  }, []);

  // Fetch gas data once
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const data = await fetchRepsolStations();
        setStations(data);
      } catch (err) {
        setError("Error al cargar datos de gasolineras.");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleRouteSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originInput || !destInput) return;

    setIsGeocoding(true);
    setError(null);
    setAiAdvice("");
    
    try {
      // Si el input coincide con la selección del autocompletado, usamos los datos ya guardados
      let origin = selectedOrigin && selectedOrigin.name === originInput ? selectedOrigin : await geocodeCity(originInput);
      let dest = selectedDest && selectedDest.name === destInput ? selectedDest : await geocodeCity(destInput);

      if (origin && dest) {
        setRouteCoords({ origin, dest });
      } else {
        setError("No se pudieron encontrar las ubicaciones. Intenta seleccionar una opción de la lista.");
        setRouteCoords(null);
      }
    } catch (err) {
      setError("Error al buscar las ubicaciones.");
    } finally {
      setIsGeocoding(false);
    }
  };

  // Filter and sort stations
  const displayStations = useMemo(() => {
    if (mode === 'nearby') {
      if (!location) return [];
      return stations
        .map(s => ({
          ...s,
          distance: calculateDistance(location.latitude, location.longitude, s.latitude, s.longitude)
        }))
        .filter(s => (s.distance || 0) <= radius)
        .sort((a, b) => (a.price || 0) - (b.price || 0));
    } else {
      if (!routeCoords) return [];
      const { origin, dest } = routeCoords;
      
      return stations
        .map(s => ({
          ...s,
          distanceToRoute: distanceToSegment(
            {lat: s.latitude, lon: s.longitude},
            {lat: origin.latitude, lon: origin.longitude},
            {lat: dest.latitude, lon: dest.longitude}
          ),
          distance: calculateDistance(origin.latitude, origin.longitude, s.latitude, s.longitude)
        }))
        .filter(s => (s.distanceToRoute || 0) <= 8)
        .sort((a, b) => (a.price || 0) - (b.price || 0));
    }
  }, [stations, location, radius, mode, routeCoords]);

  const getAiAdvice = useCallback(async () => {
    if (displayStations.length === 0) return;
    
    setAiAdvice("Consultando al experto...");
    const topOptions = displayStations.slice(0, 3).map(s => 
      `${s.address} a ${s.price}€/L`
    ).join(', ');

    const context = mode === 'route' 
      ? `Viaje de ${originInput} a ${destInput}.` 
      : "Buscando cerca de mi ubicación.";

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `${context} Recomienda la mejor de estas 3 Repsol por precio y lógica. Sé muy breve. Opciones: ${topOptions}`,
      });
      setAiAdvice(response.text || "No hay consejo disponible.");
    } catch (err) {
      setAiAdvice("");
    }
  }, [displayStations, mode, originInput, destInput]);

  useEffect(() => {
    if (displayStations.length > 0 && !aiAdvice && !loading && !isGeocoding) {
       getAiAdvice();
    }
  }, [displayStations, aiAdvice, loading, isGeocoding, getAiAdvice]);

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <header className="bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-xl sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-white p-2 rounded-xl shadow-md">
                 <svg className="w-7 h-7 text-orange-600" fill="currentColor" viewBox="0 0 24 24">
                   <path d="M19,20H18V18H19V20M17,20H16V18H17V20M15,20H14V18H15V20M13,20H12V18H13V20M11,20H10V18H11V20M9,20H8V18H9V20M7,20H6V18H7V20M19,16V14H5V16H19M19,12V10H5V12H19M19,8V6H5V8H19M19,4H5V4H19M5,2H19A2,2 0 0,1 21,4V20A2,2 0 0,1 19,22H5A2,2 0 0,1 3,20V4A2,2 0 0,1 5,2Z" />
                 </svg>
              </div>
              <h1 className="text-xl font-black tracking-tighter uppercase italic">Repsol Go</h1>
            </div>

            <nav className="flex bg-black/10 rounded-lg p-1">
              <button 
                onClick={() => {setMode('nearby'); setAiAdvice(""); setRouteCoords(null);}}
                className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${mode === 'nearby' ? 'bg-white text-orange-600 shadow-sm' : 'text-white/70 hover:text-white'}`}
              >
                CERCA DE MÍ
              </button>
              <button 
                onClick={() => {setMode('route'); setAiAdvice("");}}
                className={`px-4 py-1.5 rounded-md text-sm font-bold transition-all ${mode === 'route' ? 'bg-white text-orange-600 shadow-sm' : 'text-white/70 hover:text-white'}`}
              >
                EN RUTA
              </button>
            </nav>
          </div>

          {mode === 'nearby' ? (
            <div className="mt-4 flex items-center justify-center gap-4 bg-white/10 rounded-xl p-3 border border-white/10">
              <span className="text-xs font-bold uppercase opacity-80">Radio: {radius}km</span>
              <input 
                type="range" min="5" max="100" step="5" value={radius} 
                onChange={(e) => {setRadius(parseInt(e.target.value)); setAiAdvice("");}}
                className="flex-1 max-w-xs accent-orange-300"
              />
            </div>
          ) : (
            <form onSubmit={handleRouteSearch} className="mt-4 flex flex-col md:flex-row gap-2">
              <AutocompleteInput 
                placeholder="Origen (Ej: Madrid)" 
                className="w-full bg-white/20 border border-white/30 rounded-lg px-4 py-2 placeholder:text-white/60 focus:bg-white focus:text-slate-900 outline-none transition-all text-sm"
                value={originInput} 
                onChange={setOriginInput}
                onSelect={(loc) => {
                  setOriginInput(loc.name || "");
                  setSelectedOrigin(loc);
                }}
              />
              <AutocompleteInput 
                placeholder="Destino (Ej: Valencia)" 
                className="w-full bg-white/20 border border-white/30 rounded-lg px-4 py-2 placeholder:text-white/60 focus:bg-white focus:text-slate-900 outline-none transition-all text-sm"
                value={destInput} 
                onChange={setDestInput}
                onSelect={(loc) => {
                  setDestInput(loc.name || "");
                  setSelectedDest(loc);
                }}
              />
              <button 
                type="submit" disabled={isGeocoding}
                className="bg-slate-900 text-white px-6 py-2 rounded-lg font-bold hover:bg-slate-800 transition-colors text-sm disabled:opacity-50"
              >
                {isGeocoding ? 'Buscando...' : 'Calcular'}
              </button>
            </form>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 mt-6">
        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-100 mb-6 flex items-center gap-3">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
            <span className="text-sm font-medium">{error}</span>
          </div>
        )}

        {aiAdvice && !loading && !isGeocoding && (
          <div className="bg-white rounded-2xl shadow-sm border border-orange-100 p-5 mb-6 flex gap-4 items-start animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="bg-orange-500 p-2.5 rounded-lg shrink-0 shadow-lg shadow-orange-200">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h3 className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-1">IA Repsol Go</h3>
              <p className="text-slate-700 text-sm leading-relaxed font-medium">{aiAdvice}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="animate-pulse bg-white h-48 rounded-2xl border border-slate-100"></div>
            ))
          ) : displayStations.length > 0 ? (
            displayStations.map((station, index) => (
              <GasStationCard 
                key={station.id} 
                station={station} 
                isCheapest={index === 0}
              />
            ))
          ) : (
            <div className="col-span-full py-16 text-center text-slate-400">
              <svg className="w-16 h-16 mx-auto mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 20l-5.447-2.724A2 2 0 013 15.382V6.618a2 2 0 011.106-1.789L9 2l5.447 2.724A2 2 0 0115 6.618v8.764a2 2 0 01-1.106 1.789L9 20z" />
              </svg>
              <p className="text-lg font-bold text-slate-500">
                {mode === 'route' ? 'Introduce origen y destino para ver precios' : 'No hay Repsols cerca de ti'}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default App;
