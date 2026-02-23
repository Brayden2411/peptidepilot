import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

const colorMap = {
  sleep: "bg-indigo-500",
  energy: "bg-amber-500",
  mood: "bg-rose-500",
  recovery: "bg-emerald-500",
  focus: "bg-violet-500"
};

const iconMap = {
  sleep: "🌙",
  energy: "⚡",
  mood: "😊",
  recovery: "💪",
  focus: "🎯"
};

export default function WellnessSlider({ 
  type, 
  value, 
  onChange, 
  label 
}) {
  const color = colorMap[type] || "bg-slate-500";
  const icon = iconMap[type] || "📊";
  
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">{icon}</span>
          <span className="text-sm font-medium text-slate-700">{label}</span>
        </div>
        <span className={cn(
          "text-sm font-semibold px-2 py-0.5 rounded-full",
          value >= 7 ? "bg-emerald-50 text-emerald-600" :
          value >= 4 ? "bg-amber-50 text-amber-600" :
          "bg-rose-50 text-rose-600"
        )}>
          {value}/10
        </span>
      </div>
      <Slider
        value={[value]}
        onValueChange={(v) => onChange(v[0])}
        max={10}
        min={1}
        step={1}
        className="py-2"
      />
    </div>
  );
}