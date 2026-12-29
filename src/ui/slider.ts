// Continuous day/night slider. Day phase: 0 sunrise, 0.5 noon,
// 0.75 sunset, 1 midnight.
export function dayLabel(day: number) {
  if (day < 0.12) return "sunrise";
  if (day < 0.42) return "morning";
  if (day < 0.62) return "midday";
  if (day < 0.72) return "afternoon";
  if (day < 0.82) return "sunset";
  if (day < 0.92) return "dusk";
  return "night";
}
export function wireSlider(initial: number, onChange: (day: number) => void) {
  const input = document.getElementById("time-slider") as HTMLInputElement;
  const label = document.getElementById("time-label")!;
  input.value = String(Math.round(initial * 1000));
  label.textContent = dayLabel(initial);
  input.addEventListener("input", () => {
    const day = Number(input.value) / 1000;
    label.textContent = dayLabel(day);
    onChange(day);
  });
  return (day: number) => {
    input.value = String(Math.round(day * 1000));
    label.textContent = dayLabel(day);
  };
}
