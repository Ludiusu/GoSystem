export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value.replace(" ", "T") + "Z");
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("zh-CN");
}
