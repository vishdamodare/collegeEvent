import { PreviewDevice } from "@/types/admin/preview";

export const PREVIEW_DEVICES: { id: PreviewDevice; name: string; width: string; icon: string }[] = [
  { id: "DESKTOP", name: "Desktop Preview", width: "100%", icon: "monitor" },
  { id: "TABLET", name: "Tablet Preview", width: "768px", icon: "tablet" },
  { id: "MOBILE", name: "Mobile Preview", width: "375px", icon: "smartphone" }
];

export function getPreviewDevices() {
  return PREVIEW_DEVICES;
}
