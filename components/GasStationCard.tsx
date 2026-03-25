
import React from 'react';
import { GasStation } from '../types';

interface Props {
  station: GasStation;
  isCheapest: boolean;
}

const GasStationCard: React.FC<Props> = ({ station, isCheapest }) => {
  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${station.latitude},${station.longitude}`;

  return (
    <div className={`group relative bg-white rounded-2xl shadow-sm border p-5 transition-all hover:shadow-xl hover:-translate-y-1 ${isCheapest ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-slate-100'}`}>
      {isCheapest && (
        <span className="absolute -top-3 left-6 bg-orange-600 text-white text-[10px] font-black px-3 py-1 rounded-full shadow-lg uppercase tracking-widest z-10">
          Mejor Opción
        </span>
      )}
      
      <div className="flex justify-between items-start mb-4">
        <div className="flex-1 pr-2">
          <h3 className="font-black text-slate-900 text-base leading-tight uppercase truncate">
            {station.brand}
          </h3>
          <p className="text-slate-400 text-xs mt-0.5 font-bold uppercase tracking-tighter">{station.municipality}</p>
        </div>
        <div className="text-right shrink-0">
          <div className="bg-slate-50 px-2 py-1 rounded-lg border border-slate-100">
            <p className="text-xl font-black text-slate-900 leading-none">
              {station.price.toFixed(3)}<span className="text-[10px] font-bold ml-0.5 uppercase">€/l</span>
            </p>
          </div>
          <p className="text-[9px] text-slate-400 mt-1 uppercase font-black tracking-widest">Gasóleo A</p>
        </div>
      </div>

      <div className="space-y-2 mb-6">
        <div className="flex items-center text-slate-500 text-xs font-medium">
          <svg className="w-3.5 h-3.5 mr-2 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
          </svg>
          <span className="truncate">{station.address}</span>
        </div>
        
        <div className="flex items-center">
           <div className="flex items-center bg-orange-50 text-orange-700 px-2 py-1 rounded text-[10px] font-black">
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
              A {station.distance?.toFixed(0)} KM
           </div>
           {station.distanceToRoute !== undefined && station.distanceToRoute > 0.5 && (
             <span className="ml-2 text-[10px] text-slate-400 font-bold uppercase">
               (+{station.distanceToRoute.toFixed(1)}km desvío)
             </span>
           )}
        </div>
      </div>

      <a 
        href={googleMapsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="w-full flex items-center justify-center gap-2 py-2.5 bg-slate-900 hover:bg-orange-600 text-white rounded-xl font-bold transition-all text-xs uppercase tracking-widest"
      >
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12,2C8.13,2,5,5.13,5,9c0,5.25,7,13,7,13s7-7.75,7-13C19,5.13,15.87,2,12,2z M12,11.5c-1.38,0-2.5-1.12-2.5-2.5 s1.12-2.5,2.5-2.5s2.5,1.12,2.5,2.5S13.38,11.5,12,11.5z" />
        </svg>
        Ir ahora
      </a>
    </div>
  );
};

export default GasStationCard;
