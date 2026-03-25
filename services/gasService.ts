
import { GasStation, GasStationRaw, UserLocation } from '../types';

const API_URL = "https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/";

export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

// Returns distance from point P to segment AB in km
export const distanceToSegment = (p: {lat: number, lon: number}, a: {lat: number, lon: number}, b: {lat: number, lon: number}): number => {
  const x = p.lon, y = p.lat;
  const x1 = a.lon, y1 = a.lat;
  const x2 = b.lon, y2 = b.lat;

  const A = x - x1;
  const B = y - y1;
  const C = x2 - x1;
  const D = y2 - y1;

  const dot = A * C + B * D;
  const len_sq = C * C + D * D;
  let param = -1;
  if (len_sq !== 0) param = dot / len_sq;

  let xx, yy;

  if (param < 0) {
    xx = x1;
    yy = y1;
  } else if (param > 1) {
    xx = x2;
    yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }

  return calculateDistance(y, x, yy, xx);
};

export const geocodeCity = async (city: string): Promise<UserLocation | null> => {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(city + ", España")}&limit=1`);
    const data = await response.json();
    if (data && data.length > 0) {
      return {
        latitude: parseFloat(data[0].lat),
        longitude: parseFloat(data[0].lon),
        name: data[0].display_name
      };
    }
    return null;
  } catch (e) {
    return null;
  }
};

// Fix: Added missing fetchSuggestions function for AutocompleteInput support
export const fetchSuggestions = async (query: string): Promise<UserLocation[]> => {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query + ", España")}&limit=5`);
    const data = await response.json();
    if (!Array.isArray(data)) return [];
    return data.map((item: any) => ({
      latitude: parseFloat(item.lat),
      longitude: parseFloat(item.lon),
      name: item.display_name
    }));
  } catch (e) {
    return [];
  }
};

export const fetchRepsolStations = async (): Promise<GasStation[]> => {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error("Error fetching gas data");
    
    const data = await response.json();
    const list: GasStationRaw[] = data.ListaEESSPrecio;

    return list
      .filter(station => 
        station["Rótulo"].toUpperCase().includes("REPSOL") && 
        station["Precio Gasoleo A"] !== ""
      )
      .map(station => ({
        id: station.IDEstacion,
        brand: station.Rótulo,
        address: station.Dirección,
        municipality: station.Municipio,
        price: parseFloat(station["Precio Gasoleo A"].replace(',', '.')),
        latitude: parseFloat(station.Latitud.replace(',', '.')),
        longitude: parseFloat(station["Longitud (WGS84)"].replace(',', '.'))
      }));
  } catch (error) {
    console.error("Failed to fetch data:", error);
    return [];
  }
};
