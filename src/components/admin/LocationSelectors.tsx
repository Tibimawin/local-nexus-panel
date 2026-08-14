import { useState, useEffect } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BR_STATES, getCitiesByState } from "@/lib/br-locations";

interface LocationSelectorsProps {
  uf: string;
  city: string;
  onChange: (data: { uf: string; city: string; stateName?: string }) => void;
}

export function LocationSelectors({ uf, city, onChange }: LocationSelectorsProps) {
  const [cities, setCities] = useState<string[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);

  useEffect(() => {
    if (uf) {
      setLoadingCities(true);
      getCitiesByState(uf).then((data) => {
        setCities(data);
        setLoadingCities(false);
      });
    } else {
      setCities([]);
    }
  }, [uf]);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="space-y-2">
        <Label>Estado (UF)</Label>
        <Select
          value={uf || ""}
          onValueChange={(val) => {
            const state = BR_STATES.find(s => s.uf === val);
            onChange({ uf: val, city: "", stateName: state?.name || "" });
          }}
        >
          <SelectTrigger>
            <SelectValue placeholder="Selecione o estado..." />
          </SelectTrigger>
          <SelectContent>
            {BR_STATES.map((s) => (
              <SelectItem key={s.uf} value={s.uf}>
                {s.uf} - {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>Cidade</Label>
        <Select
          value={city || ""}
          onValueChange={(val) => {
            const state = BR_STATES.find(s => s.uf === uf);
            onChange({ uf, city: val, stateName: state?.name || "" });
          }}
          disabled={!uf || loadingCities}
        >
          <SelectTrigger>
            <SelectValue placeholder={loadingCities ? "Carregando..." : "Selecione a cidade..."} />
          </SelectTrigger>
          <SelectContent>
            {cities.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
