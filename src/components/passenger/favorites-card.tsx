"use client";

import { useActionState, useTransition } from "react";
import { MapPin, Plus, X } from "lucide-react";
import { addFavoriteAction, removeFavoriteAction } from "@/actions/passenger";
import { SubmitButton } from "@/components/forms/submit-button";
import { useActionToast } from "@/components/forms/use-action-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";

type Stop = { id: string; name: string };

export function FavoritesCard({ stops, favorites }: { stops: Stop[]; favorites: Stop[] }) {
  const [state, action] = useActionState(addFavoriteAction, null);
  const [pending, start] = useTransition();
  useActionToast(state);

  const favIds = new Set(favorites.map((f) => f.id));
  const available = stops.filter((s) => !favIds.has(s.id));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Favorite stops</CardTitle>
        <CardDescription>Get an alert when a bus gets there.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form action={action} className="space-y-2">
          <Label htmlFor="stopId">Add a stop</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="min-w-0 flex-1">
              <NativeSelect id="stopId" name="stopId" disabled={available.length === 0} defaultValue="">
                <option value="" disabled>
                  {available.length ? "Choose a stop…" : "All stops saved"}
                </option>
                {available.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </NativeSelect>
            </div>
            <SubmitButton size="lg" className="w-full shrink-0 sm:w-auto" disabled={available.length === 0} aria-label="Save stop">
              <Plus className="size-4" /> Save
            </SubmitButton>
          </div>
        </form>

        <ul className="flex flex-wrap gap-2">
          {favorites.length === 0 && <li className="text-sm text-muted-foreground">No saved stops yet.</li>}
          {favorites.map((f) => (
            <li key={f.id} className="flex items-center gap-1 rounded-full border bg-card py-1 pr-1 pl-3 text-sm">
              <MapPin className="size-3.5 text-primary" />
              {f.name}
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove ${f.name}`}
                disabled={pending}
                onClick={() => start(() => removeFavoriteAction(f.id))}
              >
                <X className="size-3.5" />
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
