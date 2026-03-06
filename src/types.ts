
import { LatLngExpression } from 'leaflet';

export type ConflictType = 'war' | 'terrorism' | 'gang' | 'cartel' | 'insurgency' | 'piracy';
export type Intensity = 'low' | 'medium' | 'high';
export type ShapeType = 'point' | 'polygon' | 'polyline';

export interface Conflict {
  id: string;
  name: string;
  country: string;
  region: string;
  type: ConflictType;
  intensity: Intensity;
  actors: string[];
  fighters: string;
  casualties: string;
  recentEvents: string;
  newsLink: string;
  shape: ShapeType;
  coordinates: LatLngExpression | LatLngExpression[] | LatLngExpression[][];
}
