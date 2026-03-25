
export interface GasStationRaw {
  "Provincia": string;
  "Municipio": string;
  "Localidad": string;
  "Código postal": string;
  "Dirección": string;
  "Margen": string;
  "Longitud (WGS84)": string;
  "Latitud": string;
  "Precio Gasoleo A": string;
  "Rótulo": string;
  "IDEstacion": string;
  "Horario": string;
}

export interface GasStation {
  id: string;
  brand: string;
  address: string;
  municipality: string;
  price: number;
  latitude: number;
  longitude: number;
  distance?: number;
  distanceToRoute?: number;
  score?: number;
}

export interface UserLocation {
  latitude: number;
  longitude: number;
  name?: string;
}

export type AppMode = 'nearby' | 'route';
