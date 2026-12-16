// Obtiene la ubicación del dispositivo con la API de geolocalización del navegador.
import { useCallback, useState } from "react";

export interface Ubicacion {
  lat: number;
  lng: number;
}

export function useGeolocalizacion() {
  const [ubicacion, setUbicacion] = useState<Ubicacion | null>(null);
  const [estado, setEstado] = useState<"inactivo" | "buscando" | "listo" | "error">("inactivo");

  const obtener = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setEstado("error");
      return;
    }
    setEstado("buscando");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUbicacion({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setEstado("listo");
      },
      () => setEstado("error"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }, []);

  return { ubicacion, estado, obtener };
}
