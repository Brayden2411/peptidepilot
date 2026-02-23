import { Slider } from "@/components/ui/slider";

const colorMap = {
  sleep:    '#818CF8',
  energy:   '#F5C16C',
  mood:     '#FB7185',
  recovery: '#4DE2C1',
  focus:    '#A78BFA',
};

const iconMap = {
  sleep:    '🌙',
  energy:   '⚡',
  mood:     '😊',
  recovery: '💪',
  focus:    '🎯',
};

export default function WellnessSlider({ type, value, onChange, label }) {
  const color = colorMap[type] || '#00C2A8';
  const icon  = iconMap[type]  || '📊';
  const valueColor = value >= 7 ? '#4DE2C1' : value >= 4 ? '#F5C16C' : '#FF6B6B';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-base">{icon}</span>
          <span className="text-sm font-medium" style={{ color: '#A7B0C0' }}>{label}</span>
        </div>
        <span className="text-sm font-bold px-2.5 py-0.5 rounded-full"
          style={{ background: `${valueColor}15`, color: valueColor }}>
          {value}/10
        </span>
      </div>
      <Slider
        value={[value]}
        onValueChange={(v) => onChange(v[0])}
        max={10}
        min={1}
        step={1}
        className="py-1"
      />
    </div>
  );
}