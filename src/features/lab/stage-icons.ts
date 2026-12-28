import { Bike, ClipboardCheck, ClipboardList, FileCheck2, FlaskConical, Hospital, TestTube, UserCheck, type LucideIcon } from 'lucide-react';
import type { LabStage } from '@/types/care';

export const STAGE_ICONS: Record<LabStage, LucideIcon> = {
  booked: ClipboardList,
  assigned: UserCheck,
  on_the_way: Bike,
  collected: TestTube,
  at_lab: Hospital,
  processing: FlaskConical,
  report_ready: ClipboardCheck,
  delivered: FileCheck2,
};
