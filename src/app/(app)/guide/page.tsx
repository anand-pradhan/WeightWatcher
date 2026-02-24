"use client";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSettings, useUpdateSettings } from "@/hooks/useSettings";
import { ColorDot } from "@/components/ColorDot";

const GUIDE_ITEMS = [
  {
    color: "green" as const,
    label: "Green Foods",
    description:
      "These foods are nutritious and low in calories. Eat as much as you like! Focus on filling up with these.",
    examples: "Non-starchy vegetables, most fruits, whole grains, legumes, tofu, egg whites, non-fat dairy",
  },
  {
    color: "yellow" as const,
    label: "Yellow Foods",
    description:
      "Healthy but higher in calories. Eat moderate amounts and be mindful of portions.",
    examples: "Lean meats, fish, low-fat dairy, avocado, nuts, seeds, whole eggs, olive oil",
  },
  {
    color: "orange" as const,
    label: "Red / Orange Foods",
    description:
      "Higher in calories and lower in nutrients. Limit these and enjoy them mindfully.",
    examples: "Processed foods, red meat, full-fat dairy, fried foods, sweets, refined carbs, alcohol",
  },
];

const COLORS_HEX = {
  green: "#2ECC71",
  yellow: "#F1C40F",
  orange: "#E67E22",
};

export default function GuidePage() {
  const { data: settings } = useSettings();
  const updateSettings = useUpdateSettings();
  const displayOrangeAsRed = settings?.display_orange_as_red ?? true;

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Food Color Guide</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Understand how foods are categorized by their nutritional value.
        </p>
      </div>

      <div className="space-y-4 animate-fade-in">
        {/* Reference image — Noom branding at top is cropped via overflow+margin */}
        <Card className="overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Reference Chart</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            {/*
              Image is 736×952 px. The Noom sun + logo + title occupies the top
              ~120 px (≈ 12.6 % of height). Rendered height = 1.293 × container-width,
              so shifting the image up by 17 % of container-width hides ≈ 13 % of the
              image height — enough to remove the branding. overflow-hidden clips it.
            */}
            <div className="w-full rounded-xl overflow-hidden bg-muted">
              <Image
                src="/image.png"
                alt="Food color guide — Green, Yellow and Red food categories"
                width={736}
                height={952}
                className="w-full h-auto block"
                style={{ marginTop: "-17%" }}
                priority
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Reference chart — for educational purposes
            </p>
          </CardContent>
        </Card>

        {/* Color categories */}
        {GUIDE_ITEMS.map(({ color, label, description, examples }) => (
          <Card key={color} className="overflow-hidden">
            <div
              className="h-1.5 w-full"
              style={{ backgroundColor: COLORS_HEX[color] }}
            />
            <CardHeader className="pb-2 pt-4">
              <div className="flex items-center gap-2">
                <ColorDot color={color} size="lg" />
                <CardTitle className="text-base">
                  {color === "orange" && displayOrangeAsRed
                    ? "Red / Orange Foods"
                    : label}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-2">
              <p className="text-sm text-foreground">{description}</p>
              <div className="bg-muted rounded-lg p-3">
                <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wide">
                  Examples
                </p>
                <p className="text-sm text-muted-foreground">{examples}</p>
              </div>
            </CardContent>
          </Card>
        ))}

        {/* Settings card */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Display Settings</CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <p className="text-sm font-medium">Show Orange as &quot;Red&quot;</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Matches the original Noom-style labeling
                </p>
              </div>
              <button
                role="switch"
                aria-checked={displayOrangeAsRed}
                onClick={() =>
                  updateSettings.mutate({
                    display_orange_as_red: !displayOrangeAsRed,
                  })
                }
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
                  displayOrangeAsRed ? "bg-primary" : "bg-muted-foreground/30"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                    displayOrangeAsRed ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </label>
          </CardContent>
        </Card>

        {/* Tips */}
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="pt-4 pb-4">
            <h3 className="text-sm font-semibold mb-2 text-primary">
              Quick Tips
            </h3>
            <ul className="space-y-1.5 text-sm text-muted-foreground">
              <li className="flex gap-2">
                <span className="text-primary">•</span>
                Fill at least half your plate with Green foods
              </li>
              <li className="flex gap-2">
                <span className="text-primary">•</span>
                Yellow foods are healthy — just watch portion sizes
              </li>
              <li className="flex gap-2">
                <span className="text-primary">•</span>
                Limit Red/Orange foods — enjoy them as occasional treats
              </li>
              <li className="flex gap-2">
                <span className="text-primary">•</span>
                Focus on the overall pattern, not individual meals
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
